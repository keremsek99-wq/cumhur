const mockDisk = new Map<string, string>();
let mockArchiveFailed = false;
let mockWriteFailed = false;
jest.mock('@react-native-async-storage/async-storage', () => ({
    getItem: async (key: string) => mockDisk.get(key) ?? null,
    setItem: async (key: string, value: string) => {
        if (mockWriteFailed) throw new Error('storage full');
        mockDisk.set(key, value);
    },
    multiSet: async (entries: [string, string][]) => {
        if (mockArchiveFailed) throw new Error('archive unavailable');
        for (const [key, value] of entries) mockDisk.set(key, value);
    },
    multiRemove: async (keys: string[]) => { for (const key of keys) mockDisk.delete(key); },
}));
jest.mock('../../services/soundManager', () => ({ playSfx() {} }));
jest.mock('../../services/hapticManager', () => ({ hapticDecision() {}, hapticWarning() {}, hapticDanger() {} }));
jest.mock('../../store/premiumStore', () => ({ usePremiumStore: { getState: () => ({ hasArchive: false }) } }));

import {
    archiveGame, getGameHistory, getReplayStart, getSaveMeta, isPlayable, loadFromSlot, loadGame,
    saveGame, saveToSlot, type ResumeContext,
} from '../../services/saveManager';
import { useGameStore } from '../../store/gameStore';
import { initializeCampaign } from '../campaign';
import { createInitialState } from '../initialState';
import { Difficulty, EndingType } from '../types';

const get = useGameStore.getState;
const random = Math.random;

beforeEach(async () => {
    get().resetGame();
    await loadGame();
    mockDisk.clear();
    mockArchiveFailed = false;
    mockWriteFailed = false;
    Math.random = () => 0.999;
});
afterEach(() => { Math.random = random; });

function secondTerm() {
    const state = initializeCampaign(createInitialState(), 'mandate');
    state.campaign!.outcome = 'kept';
    state.meta.currentYear += 5;
    state.meta.nextElectionYear += 5;
    state.meta.yearsInPower = 5;
    state.meta.termNumber = 2;
    return state;
}

it('keeps the open decision, spends one point per term and restores the same meeting from either slot', async () => {
    get().startNewGame(Difficulty.Easy, 'Ada', 'populist');
    get().meetBackstage('Ece');
    expect(get().gameState?.actionPoints.current).toBe(3);
    for (let year = 1; year <= 5; year++) {
        get().makeDecision(0);
        if (year === 5) {
            expect(get().phase).toBe('election');
            get().runPlayerElection(false);
        }
        expect(get().phase).toBe('result');
        const paper = get().gameState;
        get().meetBackstage('Orhan');
        expect(get().gameState).toBe(paper);
        get().continueTurn();
    }
    const { currentEvent, gameState: before, meetBackstage } = get();
    expect(get().phase).toBe('event');
    expect(!!currentEvent).toBe(true);
    const point = before!.actionPoints.current;
    meetBackstage('Ece');
    const after = get().gameState!;
    meetBackstage('Orhan');
    expect(get().gameState).toBe(after);
    expect(get().currentEvent).toBe(currentEvent);
    expect(after.backstage).toEqual([{ person: 'Ece', year: before!.meta.currentYear, term: 2 }]);
    expect(after.actionPoints.current).toBe(point - 1);
    expect(before!.actionPoints.current).toBe(point);
    expect(await saveToSlot(2, after)).toBe(true);
    expect(get().saveError).toBe(null);
    for (const slot of [0, 2]) {
        get().resetGame();
        const saved = await loadFromSlot(slot);
        get().loadSavedGame(saved!);
        expect(get().currentEvent).toEqual(currentEvent);
        expect(get().gameState?.backstage).toEqual(after.backstage);
        meetBackstage('Nehir');
        expect(get().gameState?.actionPoints.current).toBe(point - 1);
    }
    get().makeDecision(0);
    const result = (await loadGame())!;
    expect(result.resume?.phase).toBe('result');
    expect(result.resume?.previousState?.backstage).toEqual(after.backstage);
    get().continueTurn();
    const nextYear = get().gameState;
    get().meetBackstage('Orhan');
    expect(get().gameState).toBe(nextYear);
    for (let year = 7; year <= 10; year++) {
        let index = year === 8 ? 1 : 0;
        if (year === 10) {
            const debate = (await loadGame())!;
            index = debate.resume!.currentEvent!.choices.findIndex(c => c.id === 'backstage_Ece');
            expect(index).toBeGreaterThanOrEqual(2);
            expect(await saveToSlot(1, { ...debate, backstage: [] })).toBe(false);
            get().resetGame();
            get().loadSavedGame(debate);
        }
        get().makeDecision(index);
        if (year === 10) get().runPlayerElection(false);
        expect(get().phase).toBe('result');
        get().continueTurn();
    }
    expect(get().gameState?.meta.termNumber).toBe(3);
    get().meetBackstage('Nehir');
    get().meetBackstage('Orhan');
    const thirdTerm = (await loadGame())!;
    expect(thirdTerm.actionPoints.current).toBe(2);
    expect(thirdTerm.backstage?.map(m => m.person)).toEqual(['Ece', 'Nehir']);
    expect(thirdTerm.campaign?.journal.slice(-1)[0]?.choiceId).toBe('backstage_Ece');
    expect(thirdTerm.termStart?.state.meta.termNumber).toBe(3);
    expect(thirdTerm.termStart?.state.backstage?.map(m => m.person)).toEqual(['Ece']);
    expect(JSON.stringify(thirdTerm).split('"termStart"')).toHaveLength(2);
    get().executeEscape();
    expect(await loadGame()).toBe(null);
    expect((await getGameHistory()).length).toBe(1);
    expect((await loadFromSlot(2))?.backstage).toEqual(after.backstage);
    await get().replayTerm();
    expect(get().gameState?.meta.termNumber).toBe(3);
    expect(get().gameState?.actionPoints.current).toBe(3);
    get().meetBackstage('Orhan');
    expect(get().gameState?.backstage?.map(m => m.person)).toEqual(['Ece', 'Orhan']);
});

it('allows a quiet live year but never charges for a blocked phase or a depleted budget', async () => {
    const state = secondTerm();
    const resume: ResumeContext = {
        phase: 'playing', currentEvent: null, previousState: null, message: null,
        result: null, warnings: [], crisis: null,
    };
    get().loadSavedGame({ ...state, resume: { ...resume, phase: 'crisis', crisis: 'coup' } });
    const crisis = get().gameState;
    get().meetBackstage('Nehir');
    expect(get().gameState).toBe(crisis);
    get().loadSavedGame({ ...state, actionPoints: { ...state.actionPoints, current: 0 }, resume });
    const depleted = get().gameState;
    get().meetBackstage('Ece');
    expect(get().gameState).toBe(depleted);
    get().loadSavedGame({ ...state, resume });
    get().meetBackstage('Orhan');
    const saved = (await loadGame())!;
    expect(saved.actionPoints.current).toBe(2);
    expect(saved.backstage?.[0].person).toBe('Orhan');
    expect(saved.resume?.phase).toBe('playing');
});

it('rejects malformed meetings in active, previous and archived states and recovers an older save', async () => {
    const state = secondTerm();
    expect(isPlayable(state)).toBe(true);
    get().loadSavedGame(state);
    const live = get().gameState!;
    const saved = (await loadGame())!;
    const invalid = structuredClone(state);
    const record = { year: state.meta.currentYear, term: 2 as const, person: 'Ece' as const };
    invalid.backstage = [record, record];
    expect(isPlayable(invalid)).toBe(false);
    expect(await saveGame(invalid)).toBe(false);
    expect(await saveToSlot(1, invalid)).toBe(false);
    const resume = { ...saved.resume!, previousState: invalid };
    expect(await saveGame(live, resume)).toBe(false);
    get().loadSavedGame({ ...saved, resume });
    expect(get().gameState).toBe(live);
    expect(await saveToSlot(1, live)).toBe(true);
    expect((await loadFromSlot(1))?.resume?.currentEvent).toEqual(saved.resume?.currentEvent);
    const terminal = structuredClone(invalid);
    terminal.meta.gameOver = true;
    terminal.meta.endingType = EndingType.PeacefulTransfer;
    expect(await archiveGame(terminal, 10)).toBe(false);
    expect((await getGameHistory()).length).toBe(0);
    mockDisk.set('@cumhur_autosave_backup', JSON.stringify(state));
    mockDisk.set('@cumhur_autosave', JSON.stringify({ ...state, backstage: [null] }));
    expect((await getSaveMeta())?.recovered).toBe(true);
    expect((await loadGame())?.meta.saveId).toBe(state.meta.saveId);
});

function reachNewTerm() {
    get().startNewGame(Difficulty.Easy, 'Ada', 'populist');
    for (let year = 1; year <= 5; year++) {
        get().makeDecision(0);
        if (year === 5) get().runPlayerElection(false);
        expect(get().termStart).toBe(null);
        get().continueTurn();
    }
    expect(get().termStart?.state.meta.yearsInPower).toBe(5);
}

it('replays the original live card after restart without rerolling the year or replacing the prior ending', async () => {
    reachNewTerm();
    const original = (await loadGame())!;
    const initial = original.termStart!;
    expect(initial.state.elections[0].won).toBe(true);
    expect(initial.resume.currentEvent).toEqual(original.resume?.currentEvent);
    get().meetBackstage('Ece');
    get().makeDecision(0);
    const result = (await loadGame())!;
    expect(result.termStart).toEqual(initial);
    get().resetGame();
    get().loadSavedGame(result);
    get().continueTurn();
    await get().replayTerm();
    expect(get().gameState?.meta.yearsInPower).toBe(6);
    get().executeEscape();
    const replay = get().replayTerm;
    await Promise.all([replay(), replay()]);
    expect(mockDisk.has('@cumhur_autosave')).toBe(true);
    expect(mockDisk.has('@cumhur_autosave_backup')).toBe(false);
    const fork = (await loadGame())!;
    expect(fork.meta.saveId === original.meta.saveId).toBe(false);
    expect(fork.termStart?.state.meta.saveId).toBe(fork.meta.saveId);
    expect(fork.resume).toEqual(initial.resume);
    expect(fork.economy).toEqual(initial.state.economy);
    expect(fork.actionPoints).toEqual(initial.state.actionPoints);
    expect(fork.campaign).toEqual(initial.state.campaign);
    expect(fork.elections).toEqual(initial.state.elections);
    expect(fork.backstage).toBe(undefined);
    get().meetBackstage('Orhan');
    expect(get().gameState?.backstage?.[0].person).toBe('Orhan');
    get().executeEscape();
    await replay();
    get().executeEscape();
    const history = await getGameHistory();
    expect(history).toHaveLength(3);
    expect(new Set(history.map(row => row.id)).size).toBe(3);
    expect(await loadGame()).toBe(null);
});

it.each(['loss', 'retire'])('reopens the last playable term from history after a restart (%s)', async route => {
    reachNewTerm();
    for (let year = 6; year <= 12; year++) {
        if (year === 6) get().meetBackstage('Ece');
        if (year === 11) get().meetBackstage('Nehir');
        get().makeDecision(year === 10 ? 2 : year === 8 ? 1 : 0);
        if (year === 10) {
            if (route === 'loss') {
                const election = (await loadGame())!;
                Object.assign(election.political, { publicSupport: 0, stability: 10, mediaControl: 0, corruption: 100 });
                get().loadSavedGame(election);
            }
            get().runPlayerElection(false);
            if (route === 'loss') {
                if (get().phase === 'election') get().acceptElectionLoss();
                break;
            }
        }
        if (year === 12) get().retire();
        else get().continueTurn();
    }
    expect(get().phase).toBe('gameOver');
    const opening = get().termStart!;
    const row = (await getGameHistory())[0];
    const calendar = route === 'loss' ? 2029 : 2034;
    expect(row.year).toBe(route === 'loss' ? 2033 : 2035);
    expect(await get().replayHistory(row.id)).toBe(false);
    get().resetGame();
    expect(await getReplayStart(row.id)).toBe(calendar);
    expect(await getReplayStart('stale')).toBe(null);
    expect(await get().replayHistory('stale')).toBe(false);
    const again = get().replayHistory;
    expect(await Promise.all([again(row.id), again(row.id)])).toEqual([true, false]);
    expect(mockDisk.has('@cumhur_autosave')).toBe(true);
    expect(mockDisk.has('@cumhur_autosave_backup')).toBe(false);
    const saved = (await loadGame())!;
    expect(saved.meta.currentYear).toBe(calendar);
    expect(saved.meta.yearsInPower).toBe(calendar - 2024);
    expect(saved.meta.saveId === opening.state.meta.saveId).toBe(false);
    expect(saved.eventHistory.slice(-1)[0].year).toBe(calendar - 1);
    expect(saved.economy).toEqual(opening.state.economy);
    expect(saved.elections).toEqual(opening.state.elections);
    expect(saved.actionPoints.current).toBe(3);
    expect(saved.resume?.currentEvent?.id).toBe(opening.resume.currentEvent?.id);
    expect(saved.backstage?.map(m => m.person) ?? []).toEqual(route === 'loss' ? [] : ['Ece']);
    expect(await getReplayStart(row.id)).toBe(null);
    expect(await saveToSlot(2, get().gameState!)).toBe(true);
    expect((await loadFromSlot(2))?.resume).toEqual(saved.resume);
    get().executeEscape();
    const history = await getGameHistory();
    expect(history).toHaveLength(2);
    expect(await getReplayStart(row.id)).toBe(null);
    expect(await getReplayStart(history[0].id)).toBe(calendar);
});

it('never displaces existing, damaged, legacy or backup progress and can retry after a write failure', async () => {
    reachNewTerm();
    get().executeEscape();
    const { id } = (await getGameHistory())[0];
    mockWriteFailed = true;
    await get().replayTerm();
    expect(get().phase).toBe('gameOver');
    get().resetGame();
    expect(await get().replayHistory(id)).toBe(false);
    expect(mockDisk.has('@cumhur_autosave')).toBe(false);
    expect(get().phase).toBe('menu');
    mockWriteFailed = false;
    expect(await getReplayStart(id)).toBe(2029);
    for (const key of ['@cumhur_autosave_backup', '@cumhur_autosave_damaged', '@cumhur_save_slot_0', '@cumhur_autosave']) {
        mockDisk.set(key, '{broken');
        expect(await getReplayStart(id)).toBe(null);
        expect(await get().replayHistory(id)).toBe(false);
        expect(mockDisk.get(key)).toBe('{broken');
        mockDisk.delete(key);
    }
    const attempt = get().replayHistory(id);
    get().resetGame();
    expect(await attempt).toBe(false);
    expect(await get().replayHistory(id)).toBe(true);
    expect(mockDisk.has('@cumhur_autosave')).toBe(true);
});

it('isolates malformed or superseded history snapshots from the archive and ordinary saves', async () => {
    reachNewTerm();
    get().executeEscape();
    const history = await getGameHistory();
    const { id } = history[0];
    get().resetGame();
    const key = '@cumhur_last_term';
    const raw = mockDisk.get(key)!;
    const foreign = JSON.parse(raw);
    foreign.termStart.state.meta.saveId = 'another';
    for (const value of ['{}', '{broken', JSON.stringify(foreign), 'null']) {
        mockDisk.set(key, value);
        expect(await getReplayStart(id)).toBe(null);
        expect(await get().replayHistory(id)).toBe(false);
        expect(await getGameHistory()).toEqual(history);
    }
    mockDisk.set(key, raw);
    get().startNewGame(Difficulty.Easy, 'Lale');
    get().executeEscape();
    const newest = (await getGameHistory())[0];
    expect(await getReplayStart(newest.id)).toBe(null);
    expect(await getReplayStart(id)).toBe(null);
    mockDisk.set(key, raw);
    expect(await getReplayStart(id)).toBe(null);
    expect(await loadGame()).toBe(null);
});

it('commits the replay in queue order without a second automatic write over a later save', async () => {
    reachNewTerm();
    get().executeEscape();
    expect(await loadGame()).toBe(null);
    const replaying = get().replayTerm();
    const saving = saveGame(createInitialState(Difficulty.Easy, 'Deniz'));
    await replaying;
    expect(await saving).toBe(true);
    expect((await loadGame())?.meta.playerName).toBe('Deniz');
});

it('drops a mismatched or malformed optional starting card while preserving the core save', async () => {
    reachNewTerm();
    const key = '@cumhur_autosave';
    const valid = (await loadGame())!;
    const raw = mockDisk.get(key)!;
    for (const damage of ['missing', 'invalid', 'foreign', 'nested', 'spent', 'result']) {
        const entry = JSON.parse(raw);
        const start = entry.termStart;
        if (damage === 'missing') delete entry.termStart;
        if (damage === 'invalid') entry.termStart = { state: null };
        if (damage === 'foreign') start.state.meta.saveId = 'another';
        if (damage === 'nested') start.state.termStart = valid.termStart;
        if (damage === 'spent') start.state.actionPoints.current--;
        if (damage === 'result') start.resume.phase = 'result';
        mockDisk.set(key, JSON.stringify(entry));
        const game = (await loadGame())!;
        expect(game.meta.saveId).toBe(valid.meta.saveId);
        expect(game.termStart).toBe(undefined);
        expect(game.resume).toEqual(valid.resume);
    }
    get().loadSavedGame(valid);
    expect(await saveToSlot(3, get().gameState!)).toBe(true);
    get().startNewGame(Difficulty.Easy, 'Aslı');
    expect(get().termStart).toBe(null);
    expect(await saveToSlot(4, get().gameState!)).toBe(true);
    get().loadSavedGame((await loadFromSlot(3))!);
    expect(get().termStart).toEqual(valid.termStart);
    get().loadSavedGame((await loadFromSlot(4))!);
    expect(get().termStart).toBe(null);
    get().executeEscape();
    await get().replayTerm();
    expect(get().phase).toBe('gameOver');
});

it('does not replay across an archive failure, another active career or intervening navigation', async () => {
    reachNewTerm();
    await loadGame();
    mockArchiveFailed = true;
    get().executeEscape();
    await get().replayTerm();
    expect(get().phase).toBe('gameOver');
    expect(!!get().saveError).toBe(true);
    mockArchiveFailed = false;
    get().retrySave();
    expect(await loadGame()).toBe(null);
    const other = createInitialState(Difficulty.Easy, 'Aslı');
    expect(await saveGame(other)).toBe(true);
    await get().replayTerm();
    expect(get().phase).toBe('gameOver');
    expect((await loadGame())?.meta.playerName).toBe('Aslı');
    mockDisk.clear();
    const pending = get().replayTerm();
    get().resetGame();
    await pending;
    expect(get().phase).toBe('menu');
    expect(await loadGame()).toBe(null);
});
