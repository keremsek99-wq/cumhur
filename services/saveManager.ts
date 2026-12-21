import AsyncStorage from '@react-native-async-storage/async-storage';
import { awards } from '../engine/legacy';
import { createInitialState } from '../engine/initialState';
import { Difficulty, type CrisisType, type GameEvent, type GameState, type TurnResult } from '../engine/types';
import { calcElectionScore } from '../engine/electionEngine';
import { privateHistory, privateMoment, privateSummary } from '../engine/privateLife';
import { validBackstage } from '../engine/backstage';
import { continuationEvent, secondTerm } from '../engine/secondTerm';
import { CAMPAIGNS, type CampaignId } from '../engine/campaign';
import { BALANCE } from '../engine/balanceConfig';

const AUTO = '@cumhur_autosave';
const HISTORY = '@cumhur_saved_games';
const LAST_TERM = '@cumhur_last_term';
const BOARD = '@cumhur_leaderboard';
const HONORS = '@cumhur_honors_1';
const SLOT_COUNT = 6;
const slotKey = (id: number) => id === 0 ? AUTO : `@cumhur_save_slot_${id}`;
const validSlot = (id: number) => Number.isInteger(id) && id >= 0 && id < SLOT_COUNT;

export interface SaveMeta {
    playerName: string;
    year: number;
    yearsInPower: number;
    support: number;
    timestamp: number;
    slotId: number;
    slotLabel: string;
    campaignId?: CampaignId;
    recovered?: boolean;
    resumeTitle?: string;
    resumeDetail?: string;
}

export interface ResumeContext {
    phase: 'playing' | 'event' | 'result' | 'election' | 'crisis';
    currentEvent: GameEvent | null;
    warnings: string[];
    previousState: GameState | null;
    result: Omit<TurnResult, 'state'> | null;
    crisis: CrisisType | null;
    message: string | null;
}

// Stored beside the active state, never inside it or in a prior-year result.
export interface TermStart { state: GameState; resume: ResumeContext }
export type SavedGame = GameState & { resume?: ResumeContext; termStart?: TermStart };

interface Checkpoint {
    version: 3;
    state: GameState;
    timestamp: number;
    label?: string;
    resume?: ResumeContext;
    termStart?: TermStart;
}

// Manual saves of a live state need the same unresolved event as its autosave.
// Keep UI progress out of the engine's GameState and avoid nested snapshots.
const contexts = new WeakMap<GameState, Pick<Checkpoint, 'resume' | 'termStart'>>();
// A replay commits its initial checkpoint before notifying the store. The
// ordinary subscription must still remember its context for manual saves.
const committedReplays = new WeakSet<GameState>();
let replayNumber = 0;

// All storage work is ordered. "Continue" can immediately follow a tap, and an
// older in-flight write must never resurrect a completed or replaced game.
let queue = Promise.resolve();
function ordered<T>(work: () => Promise<T>, fallback: T): Promise<T> {
    const result = queue.then(work).catch(() => fallback);
    queue = result.then(() => undefined);
    return result;
}

function parse(raw: string | null): unknown {
    if (raw === null) return null;
    try { return JSON.parse(raw); } catch { return null; }
}

const sample = createInitialState();
function matches(value: unknown, example: unknown): boolean {
    if (example === null) return value === null || Number.isFinite(value);
    if (typeof example === 'number') return Number.isFinite(value);
    if (Array.isArray(example)) {
        return Array.isArray(value) && value.every(item => example.length
            ? matches(item, example[0]) : item !== null);
    }
    if (typeof example !== 'object') return typeof value === typeof example;
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    return Object.entries(example).every(([key, field]) => {
        const child = (value as Record<string, unknown>)[key];
        if (key === 'effects' || key === 'cooldowns') {
            return !!child && typeof child === 'object' && !Array.isArray(child)
                && Object.values(child).every(Number.isFinite);
        }
        return matches(child, field);
    });
}

function validPrivateAnswers(s: GameState): boolean {
    const answers = s.privateAnswers;
    if (answers === undefined) return true;
    if (!answers || typeof answers !== 'object' || Array.isArray(answers)) return false;
    // The transcript resolves only reached years and choices actually offered
    // on this branch. Reject unknown or impossible replies without replaying them.
    return Object.values(answers).every(value => typeof value === 'string')
        && Object.keys(answers).length === privateHistory(s).length;
}

export function isPlayable(value: unknown): value is GameState {
    if (!matches(value, sample)) return false;
    const s = value as GameState;
    return !s.meta.gameOver && Object.values(Difficulty).includes(s.meta.difficulty)
        && Number.isInteger(s.meta.currentYear) && Number.isInteger(s.meta.yearsInPower)
        && Number.isInteger(s.meta.nextElectionYear) && s.meta.yearsInPower >= 0
        && s.actionPoints.max > 0 && s.actionPoints.current >= 0
        && ['low', 'medium', 'high'].includes(s.settings.intelligenceFunding)
        && s.meta.advisorIds.every(id => typeof id === 'string')
        && validPrivateAnswers(s)
        && s.eventHistory.every(entry => typeof entry.eventId === 'string' && typeof entry.title === 'string')
        && s.elections.every(e => Number.isFinite(e.score) && Number.isFinite(e.margin))
        && s.hiddenEffectQueue.every(e => Number.isFinite(e.activateAtYear) && Number.isFinite(e.delta))
        && (!s.campaign || (typeof s.campaign.id === 'string' && Object.prototype.hasOwnProperty.call(CAMPAIGNS, s.campaign.id)
            && Number.isFinite(s.campaign.progress) && ['active', 'kept', 'broken'].includes(s.campaign.outcome)
            && Array.isArray(s.campaign.journal) && s.campaign.journal.every(entry =>
                !!entry && Number.isInteger(entry.year) && typeof entry.choiceId === 'string'
                && typeof entry.title === 'string' && typeof entry.consequence === 'string')))
        && validBackstage(s);
}

export function validResume(r: ResumeContext, s: GameState): boolean {
    if (!Array.isArray(r.warnings) || !r.warnings.every(w => typeof w === 'string')) return false;
    if (r.message !== null && typeof r.message !== 'string') return false;
    if (r.previousState && !isPlayable(r.previousState)) return false;
    switch (r.phase) {
        case 'event': {
            const event = r.currentEvent;
            if (!event) return false;
            const valid = typeof event.id === 'string' && typeof event.title === 'string'
                && typeof event.description === 'string' && Array.isArray(event.choices)
                && event.choices.length > 0 && event.choices.every(c =>
                    !!c && typeof c.id === 'string' && typeof c.label === 'string'
                    && !!c.immediateEffects && Object.values(c.immediateEffects).every(Number.isFinite)
                    && Array.isArray(c.hiddenEffects) && c.hiddenEffects.every(h =>
                        !!h && Number.isFinite(h.delta) && Number.isFinite(h.delay)));
            if (!valid) return false;
            // A saved debate may offer a meeting reply before it reaches the
            // journal. Reject a forged option here, before it can be selected.
            const offers = event.choices.filter(c => c.id.startsWith('backstage_'));
            if (offers.length === 0) return true;
            const debate = continuationEvent(s);
            return offers.length === 1 && debate?.id === event.id &&
                debate.choices.some(c => c.id === offers[0].id);
        }
        case 'playing': return !r.currentEvent;
        case 'election': return s.meta.currentYear === s.meta.nextElectionYear
            && (!r.message || s.elections.some(e => !e.won && e.year === s.meta.currentYear));
        case 'crisis': return r.crisis === 'coup' || r.crisis === 'revolution' || r.crisis === 'assassination';
        case 'result': return !!r.result && !r.result.gameOver && !!r.previousState
            && Array.isArray(r.result.warnings) && r.result.warnings.every(w => typeof w === 'string');
        default: return false;
    }
}

// Only a term the player actually entered can be retried. A missing or damaged
// optional snapshot must never prevent the rest of a career from loading.
export function readTermStart(value: TermStart | undefined | null, live: GameState): TermStart | null {
    if (!value || !isPlayable(value.state)) return null;
    const { state, resume } = value;
    if (!resume || (resume.phase !== 'event' && resume.phase !== 'playing') ||
        resume.previousState !== null || resume.result !== null || resume.crisis !== null ||
        resume.message !== null || 'termStart' in state || 'resume' in state || 'termStart' in resume ||
        !validResume(resume, state)) return null;
    const m = state.meta;
    const active = live.meta;
    const length = BALANCE.constants.electionInterval;
    const vote = state.elections[state.elections.length - 1];
    if (!Number.isInteger(m.termNumber) || m.termNumber < 2 || m.yearsInPower !== (m.termNumber - 1) * length ||
        m.nextElectionYear !== m.currentYear + length - 1 || vote?.year !== m.currentYear - 1 ||
        state.actionPoints.current !== state.actionPoints.max ||
        state.backstage?.some(r => r.term === m.termNumber) ||
        state.eventHistory.some(r => r.year >= m.currentYear) ||
        state.campaign?.journal.some(r => r.year >= m.currentYear)) return null;
    const elapsed = active.currentYear - m.currentYear;
    if (m.saveId !== active.saveId || m.playerName !== active.playerName ||
        m.partyId !== active.partyId || m.difficulty !== active.difficulty ||
        state.campaign?.id !== live.campaign?.id || elapsed < 0 ||
        elapsed + Number(active.gameOver) > length ||
        active.yearsInPower !== m.yearsInPower + elapsed + Number(active.gameOver) ||
        !live.elections.some(e => e.year === vote.year && e.won === vote.won && e.score === vote.score)) return null;
    return { state, resume };
}

function decode(raw: string | null): Checkpoint | null {
    const data = parse(raw);
    if (!data || typeof data !== 'object') return null;
    // v2 stored bare GameState and metadata under separate keys.
    if (!('version' in data)) return isPlayable(data) ? { version: 3, state: data, timestamp: 0 } : null;
    const entry = data as Checkpoint;
    if (entry.version !== 3 || !Number.isFinite(entry.timestamp) || !isPlayable(entry.state)) return null;
    if (entry.resume && !validResume(entry.resume, entry.state)) return null;
    return entry;
}

const crisisCopy: Record<CrisisType, [string, string]> = {
    coup: ['Darbe girişimi', 'Tanklar sarayın önünde. Birlikler emrini bekliyor.'],
    revolution: ['Meydanlar doldu', 'Göstericiler meclis önünde. Heyetle görüşecek misin?'],
    assassination: ['Suikast ihbarı', 'Konvoy hâlâ bekliyor. Koruma müdürüne ne diyeceksin?'],
};

const percent = (value: number) => '%' + value.toFixed(1).replace('.', ',');

// Read the checkpoint as it is. A menu preview must never advance the calendar,
// choose a new event, draw a ballot or mark a personal message as answered.
function resumeInfo({ state, resume }: Checkpoint): Pick<SaveMeta, 'year' | 'resumeTitle' | 'resumeDetail'> {
    const { currentYear: year, nextElectionYear, termNumber } = state.meta;
    const electionToday = year === nextElectionYear;
    switch (resume?.phase) {
        case 'event': {
            const card = resume.currentEvent!;
            const p = state.campaign;
            const arc = card.id.startsWith('voice_') && secondTerm(p);
            let detail = `${card.choices.length} seçenek · Seçime ${nextElectionYear - year} yıl kaldı.`;
            if (electionToday) detail = 'Bu karardan sonra sandık kurulacak.';
            else if (p?.outcome === 'active') {
                const spec = CAMPAIGNS[p.id];
                const goal = { mandate: 'Kira güvencesi', blackout: 'Yedek hat', press: 'Yayımlanan belge' }[p.id];
                detail = `${goal} · ${p.progress.toLocaleString('tr-TR')} / ${spec.target.toLocaleString('tr-TR')} ${spec.unit}`;
            } else if (arc && !arc.debate) detail = `${arc.name} · Güven ${arc.trust}/3`;
            return { year, resumeTitle: card.title, resumeDetail: detail };
        }
        case 'election': {
            const vote = resume.message && state.elections.find(e => e.year === year && !e.won);
            return vote
                ? { year, resumeTitle: 'Sonuca itiraz edecek misin?', resumeDetail: `Oy oranın ${percent(vote.score)}. Görevi devredebilirsin.` }
                : { year, resumeTitle: 'Seçim gecesi', resumeDetail: `Son ankette oy oranın ${percent(calcElectionScore(state))}. Sandıklar açılacak.` };
        }
        case 'crisis': {
            const [resumeTitle, resumeDetail] = crisisCopy[resume.crisis!];
            return { year, resumeTitle, resumeDetail };
        }
        case 'result': {
            // The engine has already advanced. The player still sees last year's paper.
            const closed = resume.previousState!.meta.currentYear;
            const paper = `${closed} yıl sonu`;
            const message = privateMoment(state);
            if (message && !message.reply) {
                return { year: closed, resumeTitle: `${message.who} yanıtını bekliyor`, resumeDetail: `${paper} · Özel mesajın var.` };
            }
            const vote = state.elections.find(e => e.year === closed);
            if (vote) return {
                year: closed, resumeTitle: vote.won ? 'Seçimi kazandın' : 'İtirazın kabul edildi',
                resumeDetail: `${paper} · Sandıktan ${percent(vote.score)} oy çıktı.`,
            };
            const item = state.eventHistory.find(e => e.year === closed);
            return {
                year: closed, resumeTitle: item?.title || 'Yılın bilançosu',
                resumeDetail: item?.chosenLabel ? `${paper} · Kararın “${item.chosenLabel}”` : `${paper} · Yılın sonuçlarını incele.`,
            };
        }
        case 'playing':
            return { year, resumeTitle: 'Sakin bir yıl', resumeDetail: electionToday
                ? 'Yılı kapattığında seçim başlayacak.' : 'Kabineyi topla veya yılı kapat.' };
        default:
            // Legacy saves have no pending card. Do not invent a headline.
            return { year, resumeTitle: `${termNumber}. dönem`, resumeDetail: `Bir sonraki seçim ${nextElectionYear} yılında.` };
    }
}

function metadata(entry: Checkpoint, slotId: number, recovered: boolean): SaveMeta {
    const { state, timestamp, label } = entry;
    return {
        playerName: state.meta.playerName,
        ...resumeInfo(entry),
        yearsInPower: state.meta.yearsInPower,
        support: state.political.publicSupport,
        campaignId: state.campaign?.id,
        timestamp, slotId, recovered,
        slotLabel: label || (slotId === 0 ? 'Otomatik kayıt' : `Kayıt ${slotId}`),
    };
}

async function readSlot(id: number) {
    if (!validSlot(id)) return null;
    const key = slotKey(id);
    const raw = await AsyncStorage.getItem(key);
    const current = decode(raw);
    if (!current && raw) {
        const unknown = parse(raw);
        // A downgrade must not remove a future release's save on game over.
        if (unknown && typeof unknown === 'object' && 'version' in unknown && unknown.version !== 3) return null;
    }
    let entry = current ?? decode(await AsyncStorage.getItem(key + '_backup'));
    if (entry && !entry.timestamp) {
        const metaKey = id === 0 ? AUTO + '_meta' : `@cumhur_save_meta_${id}`;
        entry.timestamp = await legacyTime(metaKey);
    }
    // v2 wrote "save to slot 0" and automatic progress to different keys.
    // Compare their actual timestamps before migrating the most recent one.
    if (id === 0 && (!entry || !current?.resume)) {
        const manual = decode(await AsyncStorage.getItem('@cumhur_save_slot_0'));
        if (manual) {
            manual.timestamp = manual.timestamp || await legacyTime('@cumhur_save_meta_0');
            if (!entry || manual.timestamp > entry.timestamp) entry = manual;
        }
    }
    if (!entry) return null;
    const termStart = readTermStart(entry.termStart, entry.state) ?? undefined;
    return { game: { ...entry.state, resume: entry.resume, termStart }, meta: metadata(entry, id, current !== entry) };
}

async function legacyTime(key: string) {
    const legacy = parse(await AsyncStorage.getItem(key)) as SaveMeta | null;
    return legacy && Number.isFinite(legacy.timestamp) ? legacy.timestamp : 0;
}

export function saveToSlot(slotId: number, state: SavedGame, label?: string): Promise<boolean> {
    if (!validSlot(slotId)) return Promise.resolve(false);
    const context = contexts.get(state);
    const { resume = context?.resume, termStart = context?.termStart, ...game } = state;
    const entry: Checkpoint = { version: 3, state: game, resume, timestamp: Date.now(), label };
    return ordered(async () => {
        if (!isPlayable(game) || (resume && !validResume(resume, game))) return false;
        entry.termStart = readTermStart(termStart, game) ?? undefined;
        const key = slotKey(slotId);
        const previous = await AsyncStorage.getItem(key);
        if (previous !== null) {
            const parsed = parse(previous);
            if (parsed && typeof parsed === 'object' && 'version' in parsed && parsed.version !== 3) return false;
            // Never promote a corrupted primary over the last good backup.
            await AsyncStorage.setItem(key + (decode(previous) ? '_backup' : '_damaged'), previous);
        }
        await AsyncStorage.setItem(key, JSON.stringify(entry));
        return true;
    }, false);
}

export function saveGame(state: GameState, resume?: ResumeContext, termStart?: TermStart | null) {
    if (resume) {
        // A rejected autosave must not poison a later manual save of this state.
        if (!isPlayable(state) || !validResume(resume, state)) return Promise.resolve(false);
        contexts.set(state, { resume, termStart: termStart ?? undefined });
        if (committedReplays.delete(state)) return Promise.resolve(true);
    }
    return saveToSlot(0, state);
}

export function loadFromSlot(id: number): Promise<SavedGame | null> {
    return ordered(async () => (await readSlot(id))?.game ?? null, null);
}
export const loadGame = () => loadFromSlot(0);

// Missing, unreadable and damaged saves have different meanings. Preserve
// every existing slot-0 payload, including backups and v2 manual progress.
async function emptyReplaySlot() {
    const keys = [AUTO, AUTO + '_backup', AUTO + '_damaged', '@cumhur_save_slot_0'];
    const values = await Promise.all(keys.map(key => AsyncStorage.getItem(key)));
    return values.every(value => value === null);
}

type ArchivedStart = { historyId: string; timestamp: number; termStart: TermStart };

async function archivedStart(historyId: string): Promise<TermStart | null> {
    if (!historyId) return null;
    const record = parse(await AsyncStorage.getItem(LAST_TERM)) as ArchivedStart | null;
    if (record?.historyId !== historyId || !Number.isFinite(record.timestamp) || !record.termStart) return null;
    const history = parse(await AsyncStorage.getItem(HISTORY));
    const last: GameHistoryEntry | undefined = Array.isArray(history) ? history[0] : undefined;
    if (last?.isGameOver !== true || last.id !== historyId || last.timestamp !== record.timestamp ||
        !Number.isInteger(last.year) || !Number.isInteger(last.yearsInPower)) return null;
    const start = readTermStart(record.termStart, record.termStart.state);
    if (!start) return null;
    const { meta, campaign } = start.state;
    if (historyId !== [meta.saveId, last.year, last.endingType, last.finalScore].join('_') ||
        last.playerName !== meta.playerName || last.partyId !== meta.partyId ||
        last.campaignId !== campaign?.id || last.difficulty !== meta.difficulty ||
        last.year < meta.currentYear || last.year > meta.nextElectionYear ||
        last.yearsInPower !== meta.yearsInPower + last.year - meta.currentYear + 1) return null;
    return start;
}

export function getReplayStart(historyId: string): Promise<number | null> {
    return ordered(async () => (await emptyReplaySlot())
        ? (await archivedStart(historyId))?.state.meta.currentYear ?? null : null, null);
}

// Check the slot and durably create a new branch in one queue operation.
// No second autosave can slip between those operations.
export function forkReplay(source: string | TermStart, current: () => boolean): Promise<TermStart | null> {
    return ordered(async () => {
        if (!current() || !(await emptyReplaySlot())) return null;
        const start = typeof source === 'string' ? await archivedStart(source) : readTermStart(source, source.state);
        if (!start || !current()) return null;
        const fork = structuredClone(start);
        const timestamp = Date.now();
        fork.state.meta.saveId = `save_${timestamp}_replay_${++replayNumber}`;
        const checkpoint: Checkpoint = { version: 3, timestamp, ...fork, termStart: fork };
        const raw = JSON.stringify(checkpoint);
        await AsyncStorage.setItem(AUTO, raw);
        if (!current()) {
            if (await AsyncStorage.getItem(AUTO) === raw) await AsyncStorage.multiRemove([AUTO]);
            return null;
        }
        committedReplays.add(fork.state);
        return fork;
    }, null);
}
export function getSaveMeta(): Promise<SaveMeta | null> {
    return ordered(async () => (await readSlot(0))?.meta ?? null, null);
}
export const hasSaveGame = async () => !!(await getSaveMeta());
export const getMaxSlots = (extra: boolean) => extra ? SLOT_COUNT : 1;

export function getAllSlotMetas(extra: boolean): Promise<(SaveMeta | null)[]> {
    const slots = Array.from({ length: getMaxSlots(extra) }, (_, i) => i);
    return ordered(() => Promise.all(slots.map(async id => (await readSlot(id))?.meta ?? null)), slots.map(() => null));
}

async function removeSlot(slotId: number): Promise<boolean> {
    if (!validSlot(slotId)) return false;
    const key = slotKey(slotId);
    const keys = [key, key + '_backup', key + '_damaged', `@cumhur_save_meta_${slotId}`];
    if (slotId === 0) keys.push(AUTO + '_meta', '@cumhur_save_slot_0');
    await AsyncStorage.multiRemove(keys);
    return true;
}
export const deleteSlot = (id: number) => ordered(() => removeSlot(id), false);
export const deleteSave = () => deleteSlot(0);

export interface GameHistoryEntry {
    distinctions?: string[];
    promiseKept?: boolean;
    storyLegacy?: string;
    privateLegacy?: string;
    electionWins?: number;
    id: string;
    playerName: string;
    partyId: string;
    campaignId?: CampaignId;
    difficulty: string;
    year: number;
    yearsInPower: number;
    termNumber: number;
    economyScore: number;
    publicSupport: number;
    endingType: string;
    endingReason: string;
    finalScore: number;
    timestamp: number;
    isGameOver: boolean;
}

export interface LeaderboardEntry {
    id: string;
    playerName: string;
    score: number;
    grade: string;
    endingType: string;
    yearsInPower: number;
    difficulty: string;
    timestamp: number;
}

async function readList<T>(key: string, updating = false): Promise<T[]> {
    const raw = await AsyncStorage.getItem(key);
    const list = parse(raw);
    if (Array.isArray(list)) return list.filter(item => item && typeof item.id === 'string');
    if (raw && updating) await AsyncStorage.setItem(key + '_damaged', raw);
    return [];
}
// Legacy game_* entries used raw point totals. Convert on read only, so the
// original records remain intact and comparisons use the new 100-point scale.
function score100(id: string, raw: number) {
    if (!Number.isFinite(raw)) return 0;
    return Math.max(0, Math.min(100, id.startsWith('game_') ? Math.round(raw / 10) : raw));
}

const gradeFor = (score: number) => score >= 90 ? 'S' : score >= 75 ? 'A' :
    score >= 60 ? 'B' : score >= 45 ? 'C' : score >= 30 ? 'D' : 'F';

export const getGameHistory = () => ordered(async () =>
    (await readList<GameHistoryEntry>(HISTORY)).map(game => ({
        ...game, finalScore: score100(game.id, game.finalScore),
        privateLegacy: typeof game.privateLegacy === 'string' ? game.privateLegacy : undefined,
    })), []);
export const getLeaderboard = () => ordered(async () =>
    (await readList<LeaderboardEntry>(BOARD)).map(row => {
        const score = score100(row.id, row.score);
        return { ...row, score, grade: gradeFor(score) };
    }).sort((a, b) => b.score - a.score), []);

async function readHonors(): Promise<string[]> {
    const list = parse(await AsyncStorage.getItem(HONORS));
    return Array.isArray(list) ? list.filter((id): id is string => typeof id === 'string') : [];
}
export const getHonors = () => ordered(readHonors, []);

// Archive every ending, including escapes, election losses and crisis failures.
// A storage failure leaves the active checkpoint intact. Retrying is idempotent.
export function archiveGame(s: GameState, score: number, termStart?: TermStart | null): Promise<boolean> {
    return ordered(async () => {
        if (!s.meta.gameOver || !s.meta.endingType || !validBackstage(s)) return false;
        const { saveId, playerName, partyId, difficulty, currentYear: year,
            yearsInPower, termNumber, endingType, endingReason } = s.meta;
        // A replay from a manual slot may reach a different ending.
        const id = [saveId, year, endingType, score].join('_');
        const timestamp = Date.now();
        const common = { id, playerName, difficulty, yearsInPower, endingType, timestamp };
        const medals = awards(s).map(a => a.id);
        const collection = Array.from(new Set([...(await readHonors()), ...medals]));
        const game: GameHistoryEntry = {
            storyLegacy: secondTerm(s.campaign)?.legacy ?? undefined,
            privateLegacy: privateSummary(s) ?? undefined,
            distinctions: medals, electionWins: s.elections.filter(e => e.won).length,
            promiseKept: s.campaign?.outcome === 'active' || !s.campaign ? undefined : s.campaign.outcome === 'kept',
            ...common, partyId, year, termNumber, campaignId: s.campaign?.id,
            economyScore: s.economy.score, publicSupport: s.political.publicSupport,
            endingReason: endingReason ?? '', finalScore: score, isGameOver: true,
        };
        const games = (await readList<GameHistoryEntry>(HISTORY, true)).filter(row => row.id !== id);
        const board = (await readList<LeaderboardEntry>(BOARD, true)).filter(row => row.id !== id);
        board.push({ ...common, score, grade: gradeFor(score) });
        board.sort((a, b) => score100(b.id, b.score) - score100(a.id, a.score));
        const start = readTermStart(termStart, s);
        const replay: ArchivedStart | null = start ? { historyId: id, timestamp, termStart: start } : null;
        await AsyncStorage.multiSet([
            [LAST_TERM, JSON.stringify(replay)],
            [HONORS, JSON.stringify(collection)],
            [HISTORY, JSON.stringify([game, ...games].slice(0, 50))],
            [BOARD, JSON.stringify(board.slice(0, 100))],
        ]);
        const current = await readSlot(0);
        if (current?.game.meta.saveId === saveId) await removeSlot(0);
        return true;
    }, false);
}
