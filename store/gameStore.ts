import { create } from 'zustand';
import {
    archiveGame, forkReplay, isPlayable, readTermStart, saveGame, validResume,
    type ResumeContext, type SavedGame, type TermStart,
} from '../services/saveManager';
import { playSfx } from '../services/soundManager';
import { hapticDecision, hapticDanger, hapticWarning } from '../services/hapticManager';
import {
    GameState, GameEvent, Difficulty, EndingType, TurnResult, CentralBankType,
    CrisisData, PendingElection, ActionResult, AP_COSTS, COOLDOWNS, clamp,
} from '../engine/types';
import { createInitialState } from '../engine/initialState';
import {
    executeTurnStart, executeDecision, calcFinalScore, checkPendingElection, buildCrisisData,
    resolveCrisis, resolveElectionContest, finalizeTurnEnd, finishGame, retireAsReformer,
} from '../engine/gameLoop';
import { runElection } from '../engine/electionEngine';
import { applyLetterReplyEffects } from '../engine/letterEngine';
import { selectEvent } from '../engine/eventEngine';
import { attemptEscape } from '../engine/escapeEngine';
import { rollCoupAttempt, rollRevolutionAttempt, calcCoupRisk, calcRevolutionRisk } from '../engine/riskEngine';
import { processHiddenEffectQueue, rollAssassinationAttempt } from '../engine/hiddenEngine';
import { BALANCE } from '../engine/balanceConfig';
import { campaignEvent, initializeCampaign, recordDecision, type CampaignId } from '../engine/campaign';
import { applyPrivateAnswer } from '../engine/privateLife';
import { applyMeeting, type BackstagePerson } from '../engine/backstage';
import { EVENT_POOL } from '../events';
import { usePremiumStore } from './premiumStore';

type GamePhase = 'menu' | 'playing' | 'event' | 'result' | 'gameOver' | 'election' | 'crisis';

interface GameStore {
    // ── Core State ───────────────────────
    gameState: GameState | null;
    termStart: TermStart | null;
    replayTerm: () => Promise<void>;
    replayHistory: (historyId: string) => Promise<boolean>;
    preDecision: GameState | null;
    saveError: string | null;
    retrySave: () => void;
    phase: GamePhase;
    currentEvent: GameEvent | null;
    warnings: string[];
    turnResult: (TurnResult & { previousState?: GameState }) | null;
    finalScore: number | null;
    lastActionResult: ActionResult | null;

    // ── Interactive Election / Crisis ────
    pendingElection: PendingElection | null;
    pendingCrisis: CrisisData | null;
    crisisMessage: string | null;

    // ── AP Helpers ───────────────────────
    canDoAction: (actionId: string) => { ok: boolean; reason?: string };
    clearActionResult: () => void;

    // ── Actions: Game Flow ───────────────
    startNewGame: (
        difficulty: Difficulty,
        playerName?: string,
        partyId?: string,
        advisorIds?: string[],
        campaignId?: CampaignId,
    ) => void;
    advanceTurn: () => void;
    makeDecision: (choiceIndex: number) => void;
    answerPrivate: (momentId: string, choiceId: string) => void;
    meetBackstage: (person: BackstagePerson) => void;
    retire: () => void;
    continueTurn: () => void;
    resetGame: () => void;
    loadSavedGame: (state: SavedGame) => void;

    // ── Interactive Election / Crisis ────
    runPlayerElection: (useFraud: boolean) => void;
    contestElection: () => void;
    acceptElectionLoss: () => void;
    handleCrisis: (choiceId: string) => void;

    // ── Actions: Merkez Bankası ──────────
    changeInterestRate: (delta: number) => void;
    printMoney: (amount: number) => void;
    appointGovernor: (type: CentralBankType) => void;

    // ── Actions: Offshore ────────────────
    transferOffshore: (accountId: string, amount: number) => void;

    // ── Actions: Mafya ──────────────────
    meetMafiaBoss: (bossId: string) => void;
    makeMafiaDeal: (bossId: string) => void;
    rejectMafiaBoss: (bossId: string) => void;
    exposeMafiaBoss: (bossId: string) => void;

    // ── Actions: Diplomasi ──────────────
    improveRelation: (countryId: string) => void;
    imposeSanctions: (countryId: string) => void;
    signTradeAgreement: (countryId: string) => void;

    // ── Actions: Ordu ───────────────────
    changeMilitarySpending: (delta: number) => void;
    launchOperation: (type: 'border' | 'internal') => void;

    // ── Actions: Halk ───────────────────
    suppressProtest: (protestId: string) => void;
    negotiateProtest: (protestId: string) => void;
    togglePressFreedom: () => void;

    // ── Actions: Mektuplar ──────────────
    replyToLetter: (letterId: string, optionId: string) => void;
    markLetterRead: (letterId: string) => void;

    // ── Actions: Kaçış ──────────────────
    prepareEscape: () => void;
    executeEscape: () => void;

    // ── Actions: Sosyal & İstihbarat ────
    changeSocialSpending: (delta: number) => void;
    changeIntelligenceFunding: (level: 'low' | 'medium' | 'high') => void;

}

// ── Helper: State Mutator ────────────────────

function mutateState(
    current: GameState,
    fn: (draft: GameState) => void,
): GameState {
    // Deep clone → mutate → return
    const clone: GameState = JSON.parse(JSON.stringify(current));
    fn(clone);
    return syncMetrics(clone);
}

// ── Helper: Ending Reason Lookup ─────────────

function getEndingReason(ending: EndingType): string {
    const reasons: Record<string, string> = {
        [EndingType.EternalPresident]: 'Anayasayı değiştirip ömür boyu iktidarda kaldınız.',
        [EndingType.MilitaryCoup]: 'Ordu kontrolden çıktı ve darbe yaptı.',
        [EndingType.PeoplesRevolution]: 'Halk ayaklandı ve sizi devirdi.',
        [EndingType.EconomicCollapse]: 'Ekonomi tamamen çöktü.',
        [EndingType.MafiaState]: 'Mafya devleti ele geçirdi.',
        [EndingType.TheReformer]: 'Büyük reformlar gerçekleştirdiniz.',
        [EndingType.PeacefulTransfer]: 'Seçim sonucunu kabul edip görevi devrettiniz.',
        [EndingType.Exile]: 'Ülkeden kaçıp sürgüne gittiniz.',
        [EndingType.Prison]: 'Yargılandınız ve hapse atıldınız.',
        [EndingType.Assassinated]: 'Suikaste kurban gittiniz.',
        [EndingType.DeepStatePuppet]: 'Derin devlet sizi kuklaya çevirdi.',
        [EndingType.Escaped]: 'Başarıyla ülkeden kaçtınız.',
        [EndingType.WarDefeat]: 'Savaşta yenildiniz.',
    };
    return reasons[ending] || 'Bilinmeyen sebep.';
}

// ── Store Implementation ─────────────────────

// ── Helper: AP Check & Consume ──────────────

function canDoActionCheck(state: GameState, actionId: string): { ok: boolean; reason?: string } {
    const cost = AP_COSTS[actionId] ?? 1;
    if (state.actionPoints.current < cost) {
        return { ok: false, reason: `Aksiyon puanı yetersiz (${cost} AP gerekli, ${state.actionPoints.current} kaldı)` };
    }
    const cd = state.actionPoints.cooldowns[actionId];
    if (cd && cd > 0) {
        return { ok: false, reason: `Bu aksiyon ${cd} tur daha beklemeli` };
    }
    return { ok: true };
}

function consumeAP(state: GameState, actionId: string): void {
    const cost = AP_COSTS[actionId] ?? 1;
    state.actionPoints.current -= cost;
    const cd = COOLDOWNS[actionId];
    if (cd) {
        state.actionPoints.cooldowns[actionId] = cd;
    }
}


// Called only on a fresh engine result or clone. Keep legacy panel fields and
// the metrics used by elections, crises and diplomacy in agreement.
function syncMetrics(state: GameState): GameState {
    const p = state.political;
    for (const key of Object.keys(p) as (keyof typeof p)[]) p[key] = clamp(p[key], 0, 100);
    state.public.support = p.publicSupport;
    state.military.armyLoyalty = p.militaryLoyalty;
    p.pressFreedom = state.public.pressFreedom;
    state.settings.pressureFreedom = state.public.pressFreedom > 50;
    state.settings.militarySpending = state.economy.militarySpending;
    state.settings.socialSpending = state.economy.socialSpending;
    state.economy.score = clamp(state.economy.score, 0, 100);
    state.military.coupRisk = calcCoupRisk(state);
    state.public.revoltRisk = calcRevolutionRisk(state);
    return state;
}

function canAct(store: GameStore) {
    return (store.phase === 'event' || store.phase === 'playing') && !store.gameState?.meta.gameOver;
}

const emptyTurn = {
    lastActionResult: null, pendingElection: null, pendingCrisis: null, crisisMessage: null,
    preDecision: null, turnResult: null, finalScore: null,
};

async function replay(
    source: string | TermStart, current: () => boolean, set: (next: Partial<GameStore>) => void,
) {
    const fork = await forkReplay(source, current);
    if (!fork || !current()) return false;
    const { phase, currentEvent, warnings } = fork.resume;
    set({
        ...emptyTurn, gameState: fork.state, phase, currentEvent, warnings,
        termStart: structuredClone(fork), saveError: null,
    });
    return true;
}

function beginYear(input: GameState): Partial<GameStore> {
    const { state, event, warnings } = executeTurnStart(input, EVENT_POOL);
    syncMetrics(state);
    const currentEvent = campaignEvent(state) ?? event;
    const phase = currentEvent ? 'event' : 'playing';
    // Capture *after* this year's economy and card were drawn but before any
    // cabinet action. Replace the preceding term instead of chaining snapshots.
    if (state.meta.yearsInPower > 0 && state.meta.yearsInPower % BALANCE.constants.electionInterval === 0) {
        const resume: ResumeContext = {
            phase, currentEvent, warnings, previousState: null, result: null, crisis: null, message: null,
        };
        const termStart = readTermStart({ state, resume }, state);
        return { ...emptyTurn, gameState: state, currentEvent, warnings, phase, termStart: structuredClone(termStart) };
    }
    return {
        ...emptyTurn, gameState: state, currentEvent, warnings, phase,
    };
}

function endGame(
    state: GameState, ending: EndingType, message?: string, result?: TurnResult,
): Partial<GameStore> {
    const game = state.meta.gameOver ? state : finishGame(state, ending);
    game.meta.endingType = ending;
    game.meta.endingReason = message || getEndingReason(ending);
    syncMetrics(game);
    const score = calcFinalScore(game, ending);
    playSfx([EndingType.TheReformer, EndingType.EternalPresident].includes(ending)
        ? 'game_over_good' : 'game_over_bad');
    hapticDanger();
    return {
        ...emptyTurn, gameState: game, finalScore: score, phase: 'gameOver',
        currentEvent: null, warnings: result?.warnings ?? [], turnResult: result ?? null,
        crisisMessage: message ?? null,
    };
}

function completeYear(
    state: GameState, previousState: GameState, message: string | null = null,
    extra: Partial<TurnResult> = {},
): Partial<GameStore> {
    const result = { ...finalizeTurnEnd(state), ...extra, previousState };
    if (result.gameOver && result.ending) return endGame(result.state, result.ending, undefined, result);
    return {
        ...emptyTurn, gameState: syncMetrics(result.state), phase: 'result',
        currentEvent: null, turnResult: result, warnings: result.warnings, crisisMessage: message,
    };
}

// Resolve exactly one interaction. The old auto-simulation ran the year's
// election/crises, discarded its state and then rolled a second outcome.
function afterDecision(next: GameState, previous: GameState): Partial<GameStore> {
    const state = syncMetrics(processHiddenEffectQueue(next));
    const pendingElection = checkPendingElection(state);
    const base = { ...emptyTurn, gameState: state, preDecision: previous, currentEvent: null, warnings: [] };
    if (pendingElection) return { ...base, pendingElection, phase: 'election' };
    const crisis = rollCoupAttempt(state).attempted ? 'coup'
        : rollRevolutionAttempt(state).attempted ? 'revolution'
        : rollAssassinationAttempt(state).attempted ? 'assassination' : null;
    if (crisis) return { ...base, pendingCrisis: buildCrisisData(crisis, state), phase: 'crisis' };
    return completeYear(state, previous);
}

export const useGameStore = create<GameStore>((set, get) => ({
    ...emptyTurn,
    gameState: null, termStart: null, phase: 'menu', currentEvent: null, warnings: [],
    saveError: null,
    retrySave: () => { void persist(get()); },

    canDoAction: (actionId: string) => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return { ok: false, reason: 'Bu aşamada işlem yapılamaz.' };
        return canDoActionCheck(gameState, actionId);
    },
    clearActionResult: () => set({ lastActionResult: null }),

    startNewGame: (
        difficulty: Difficulty, playerName = 'Lider', partyId = 'pragmatist',
        advisorIds: string[] = [], campaignId: CampaignId = 'mandate',
    ) => {
        if (campaignId !== 'mandate' && !usePremiumStore.getState().hasArchive) return;
        const state = createInitialState(difficulty, playerName, partyId, advisorIds);
        set({ ...beginYear(initializeCampaign(state, campaignId)), termStart: null, saveError: null });
    },

    replayTerm: async () => {
        const origin = get();
        const { gameState, phase, termStart, saveError } = origin;
        if (phase !== 'gameOver' || !gameState?.meta.gameOver || !termStart || saveError ||
            !readTermStart(termStart, gameState)) return;
        await replay(termStart, () => get() === origin, set);
    },

    replayHistory: async historyId => {
        const origin = get();
        if (origin.phase !== 'menu' || origin.gameState || typeof historyId !== 'string' || !historyId) return false;
        return replay(historyId, () => get() === origin, set);
    },

    // A quiet year can end without a choice. A pending event cannot be rerolled.
    advanceTurn: () => {
        const { gameState, phase, currentEvent } = get();
        if (!gameState || phase !== 'playing' || currentEvent || gameState.meta.gameOver) return;
        set(afterDecision(gameState, gameState));
    },

    makeDecision: (choiceIndex: number) => {
        const { gameState, currentEvent, phase } = get();
        if (!gameState || !currentEvent || phase !== 'event' || gameState.meta.gameOver) return;
        const choice = currentEvent.choices[choiceIndex];
        if (!choice) return;
        const applied = executeDecision(gameState, currentEvent, choice.id);
        const next = recordDecision(applied, currentEvent, choice);
        hapticDecision();
        playSfx('decision_tap');
        set(afterDecision(next, gameState));
    },

    answerPrivate: (momentId, choiceId) => {
        const { phase, gameState, turnResult } = get();
        if (phase !== 'result' || !gameState || !turnResult) return;
        const next = applyPrivateAnswer(gameState, momentId, choiceId);
        if (next === gameState) return;
        syncMetrics(next);
        set({ gameState: next, turnResult: { ...turnResult, state: next } });
        hapticDecision();
    },

    meetBackstage: person => {
        // Read live state, even if two different buttons were tapped in one frame.
        // The engine owns both eligibility and the single AP debit.
        const store = get();
        if (!store.gameState || !canAct(store)) return;
        const next = applyMeeting(store.gameState, person);
        if (next === store.gameState) return;
        set({ gameState: next });
        hapticDecision();
    },

    runPlayerElection: (useFraud: boolean) => {
        const { pendingElection, phase, crisisMessage, preDecision } = get();
        if (!pendingElection || phase !== 'election' || crisisMessage) return;
        if (useFraud && !pendingElection.canUseFraud) return;
        const outcome = runElection(pendingElection.state, useFraud);
        const state = mutateState(pendingElection.state, s => {
            s.elections.push(outcome.result);
            if (outcome.result.won) {
                s.political.publicSupport += BALANCE.election.winSupportBoost;
                s.meta.termNumber++;
                s.meta.nextElectionYear += BALANCE.constants.electionInterval;
            }
            if (outcome.fraudDiscovered) {
                s.political.publicSupport -= 15;
                s.political.foreignRelations -= 15;
                s.political.corruption += 10;
            }
        });
        hapticDecision();
        if (outcome.result.won) {
            set(completeYear(state, preDecision ?? pendingElection.state,
                outcome.fraudDiscovered ? 'Seçimi kazandınız ancak hile ortaya çıktı.' : 'Seçimi kazandınız. Yeni dönem başlıyor.',
                { electionThisYear: true, electionResult: outcome.result }));
        } else if (outcome.canContest) {
            set({
                gameState: state, pendingElection: { ...pendingElection, state, electionScore: outcome.result.score },
                crisisMessage: `Seçimi ${Math.abs(outcome.result.margin).toFixed(1)} puanla kaybettiniz. İtiraz edebilirsiniz.`,
            });
        } else {
            set(endGame(state, outcome.ending ?? EndingType.PeacefulTransfer));
        }
    },

    acceptElectionLoss: () => {
        const { phase, pendingElection, crisisMessage } = get();
        if (phase !== 'election' || !pendingElection || !crisisMessage) return;
        const lastVote = pendingElection.state.elections[pendingElection.state.elections.length - 1];
        set(endGame(pendingElection.state, lastVote?.fraudUsed ? EndingType.Exile : EndingType.PeacefulTransfer));
    },

    contestElection: () => {
        const { phase, pendingElection, crisisMessage, preDecision } = get();
        if (phase !== 'election' || !pendingElection || !crisisMessage) return;
        const result = resolveElectionContest(pendingElection.state);
        if (!result.succeeded) {
            set(endGame(result.state, result.ending ?? EndingType.MilitaryCoup, result.message));
            return;
        }
        const electionResult = result.state.elections[result.state.elections.length - 1];
        set(completeYear(result.state, preDecision ?? pendingElection.state, result.message,
            { electionThisYear: true, electionResult }));
    },

    handleCrisis: (choiceId: string) => {
        const { pendingCrisis, phase, preDecision } = get();
        if (phase !== 'crisis' || !pendingCrisis || !pendingCrisis.options.some(o => o.id === choiceId)) return;
        const result = resolveCrisis(pendingCrisis, choiceId);
        if (result.ending) {
            set(endGame(result.state, result.ending, result.message));
            return;
        }
        hapticDanger();
        set(completeYear(result.state, preDecision ?? pendingCrisis.state, result.message, {
            coupAttempted: pendingCrisis.type === 'coup',
            revolutionAttempted: pendingCrisis.type === 'revolution',
            assassinationAttempted: pendingCrisis.type === 'assassination',
        }));
    },

    retire: () => {
        const { gameState, phase } = get();
        if (phase !== 'result' || !gameState) return;
        const ending = retireAsReformer(gameState);
        if (ending) set(endGame(ending, EndingType.TheReformer));
    },

    continueTurn: () => {
        const { gameState, phase } = get();
        if (!gameState || gameState.meta.gameOver || phase !== 'result') return;
        const next = mutateState(gameState, s => {
            s.actionPoints.current = s.actionPoints.max;
            const cooldowns = s.actionPoints.cooldowns;
            for (const key of Object.keys(cooldowns)) {
                if (--cooldowns[key] <= 0) delete cooldowns[key];
            }
        });
        const start = beginYear(next);
        set(start);
        playSfx('year_advance');
        if (start.warnings?.length) hapticWarning();
    },

    resetGame: () => {
        // Going to the menu must never erase the live checkpoint.
        set({
            ...emptyTurn, gameState: null, termStart: null, phase: 'menu', currentEvent: null,
            warnings: [], saveError: null,
        });
    },

    loadSavedGame: (saved: SavedGame) => {
        if (!isPlayable(saved) || (saved.resume && !validResume(saved.resume, saved))) return;
        const { resume, termStart, ...state } = saved;
        // A bare v2 checkpoint already ran this year's economy. Select one
        // pending decision without applying growth, inflation or AP a second time.
        const currentEvent = resume ? resume.currentEvent : campaignEvent(state) ?? selectEvent(state, EVENT_POOL);
        const phase = resume?.phase ?? (currentEvent ? 'event' : 'playing');
        const pendingElection = phase === 'election' ? checkPendingElection(state) : null;
        if (pendingElection && resume?.message) {
            pendingElection.electionScore = state.elections[state.elections.length - 1].score;
        }
        const pendingCrisis = phase === 'crisis' && resume?.crisis ? buildCrisisData(resume.crisis, state) : null;
        const turnResult = resume?.result
            ? { ...resume.result, state, previousState: resume.previousState ?? undefined } : null;
        set({
            ...emptyTurn, gameState: state, phase, currentEvent, pendingElection, pendingCrisis,
            termStart: readTermStart(termStart, state),
            preDecision: resume?.previousState ?? null, warnings: resume?.warnings ?? [],
            crisisMessage: resume?.message ?? null, turnResult, saveError: null,
        });
    },

    // ═── MERKEZ BANKASI ─────────────────
    // ═══════════════════════════════════════

    changeInterestRate: (delta: number) => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;
        const current = gameState.centralBank.interestRate;
        delta = clamp(current + delta, 1, 50) - current;
        if (!Number.isFinite(delta) || delta === 0) return;
        const check = canDoActionCheck(gameState, 'changeInterestRate');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Faiz Değiştirilemedi', effects: [], warning: check.reason } }); return; }

        const oldRate = gameState.centralBank.interestRate;
        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'changeInterestRate');
            s.centralBank.interestRate = clamp(s.centralBank.interestRate + delta, 1, 50);
            s.centralBank.lastRateChange = s.meta.currentYear;
        });

        set({
            gameState: newState, lastActionResult: {
                success: true,
                title: delta > 0 ? 'Faiz Artırıldı' : 'Faiz Düşürüldü',
                effects: [
                    { label: 'Faiz', value: `%${oldRate} → %${newState.centralBank.interestRate}`, positive: delta > 0 },
                    { label: 'Enflasyon', value: delta > 0 ? '↓ Düşer' : '↑ Artar', positive: delta > 0 },
                    { label: 'Büyüme', value: delta > 0 ? '↓ Yavaşlar' : '↑ Hızlanır', positive: delta < 0 },
                ],
            }
        });
    },

    printMoney: (amount: number) => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;
        if (!Number.isFinite(amount) || amount <= 0) return;
        const check = canDoActionCheck(gameState, 'printMoney');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Para Basılamadı', effects: [], warning: check.reason } }); return; }

        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'printMoney');
            s.centralBank.moneyPrinted += amount;
            s.economy.budgetBalance += amount * 0.5;
        });

        set({
            gameState: newState, lastActionResult: {
                success: true,
                title: '💸 Para Basıldı',
                effects: [
                    { label: 'Bütçe', value: `+${(amount * 0.5).toFixed(1)}%`, positive: true },
                    { label: 'Enflasyon', value: '↑ Artacak', positive: false },
                    { label: 'Döviz', value: '↓ Düşecek', positive: false },
                ],
                warning: 'Enflasyon etkisi gelecek turda hissedilecek',
            }
        });
    },

    appointGovernor: (type: CentralBankType) => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;
        const check = canDoActionCheck(gameState, 'appointGovernor');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Atama Yapılamadı', effects: [], warning: check.reason } }); return; }
        if (gameState.centralBank.governorType === type) return; // zaten aynı tip

        const isPuppet = type === CentralBankType.Puppet;
        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'appointGovernor');
            s.centralBank.governorType = type;
            if (isPuppet) {
                s.centralBank.governorName = 'Atanmış Başkan';
                s.political.publicSupport += 5;
                s.political.foreignRelations -= 5;
                s.political.stability -= 3;
            } else {
                s.centralBank.governorName = 'Bağımsız Başkan';
                s.political.foreignRelations += 3;
                s.political.stability += 2;
            }
        });

        set({
            gameState: newState, lastActionResult: {
                success: true,
                title: isPuppet ? '🎭 Kukla Başkan Atandı' : '🏛️ Bağımsız Başkan Atandı',
                effects: isPuppet
                    ? [{ label: 'Destek', value: '+5', positive: true }, { label: 'Dış İlişkiler', value: '-5', positive: false }, { label: 'Stabilite', value: '-3', positive: false }]
                    : [{ label: 'Dış İlişkiler', value: '+3', positive: true }, { label: 'Stabilite', value: '+2', positive: true }],
            }
        });
    },

    // ═══════════════════════════════════════
    // ═── OFFSHORE ───────────────────────
    // ═══════════════════════════════════════

    transferOffshore: (accountId: string, amount: number) => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;
        if (!Number.isFinite(amount) || amount <= 0 || !gameState.offshore.accounts.some(a => a.id === accountId)) return;
        const check = canDoActionCheck(gameState, 'transferOffshore');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Transfer Yapılamadı', effects: [], warning: check.reason } }); return; }

        let gotCaught = false;
        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'transferOffshore');
            const account = s.offshore.accounts.find(a => a.id === accountId);
            if (!account) return;

            account.balance += amount;
            s.offshore.totalTransferred += amount;
            account.discoveryRisk += amount * 0.5;
            account.discoveryRisk = clamp(account.discoveryRisk, 0, 100);

            if (Math.random() * 100 < account.discoveryRisk) {
                s.offshore.isUnderInvestigation = true;
                s.offshore.timesInvestigated++;
                gotCaught = true;
            }
        });

        const effects: ActionResult['effects'] = [
            { label: 'Transfer', value: `+$${amount}M`, positive: true },
            { label: 'Yakalanma Riski', value: '↑ Arttı', positive: false },
        ];
        if (gotCaught) effects.push({ label: '🔍 SORUŞTURMA', value: 'Başlatıldı!', positive: false });

        set({
            gameState: newState, lastActionResult: {
                success: true,
                title: '🕶️ Offshore Transfer',
                effects,
                warning: gotCaught ? 'Soruşturma başlatıldı!' : undefined,
            }
        });
    },

    // ═══════════════════════════════════════
    // ═── MAFYA ──────────────────────────
    // ═══════════════════════════════════════

    meetMafiaBoss: (bossId: string) => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;

        const newState = mutateState(gameState, (s) => {
            const boss = s.mafia.bosses.find(b => b.id === bossId);
            if (!boss || !boss.alive || boss.imprisoned) return;
            boss.lastMeeting = s.meta.currentYear;
        });

        set({ gameState: newState });
    },

    makeMafiaDeal: (bossId: string) => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;
        if (!gameState.mafia.bosses.some(b => b.id === bossId && b.alive && !b.imprisoned)) return;
        const check = canDoActionCheck(gameState, 'makeMafiaDeal');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Anlaşma Yapılamadı', effects: [], warning: check.reason } }); return; }

        const boss = gameState.mafia.bosses.find(b => b.id === bossId);
        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'makeMafiaDeal');
            const b = s.mafia.bosses.find(b => b.id === bossId);
            if (!b || !b.alive || b.imprisoned) return;
            b.dealsCount++;
            b.relationship += 15;
            b.relationship = clamp(b.relationship, -100, 100);
            s.hidden.totalMafiaDeals++;
            s.political.corruption += 4;    // BALANCE: 8→4
            s.political.stability += 3;
            s.economy.score += 3;
            s.mafia.lastDealYear = s.meta.currentYear;
            s.mafia.exposureRisk += 5;
        });

        set({
            gameState: newState, lastActionResult: {
                success: true,
                title: `🤝 ${boss?.name || 'Mafya'} ile Anlaşma`,
                effects: [
                    { label: 'İlişki', value: '+15', positive: true },
                    { label: 'Yolsuzluk', value: '+4', positive: false },
                    { label: 'Ekonomi', value: '+3', positive: true },
                    { label: 'İfşa Riski', value: '+5', positive: false },
                ],
                warning: 'Mafya ile her anlaşma ifşa riskinizi artırır',
            }
        });
    },

    rejectMafiaBoss: (bossId: string) => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;
        if (!gameState.mafia.bosses.some(b => b.id === bossId && b.alive && !b.imprisoned)) return;
        const check = canDoActionCheck(gameState, 'rejectMafiaBoss');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Ret Yapılamadı', effects: [], warning: check.reason } }); return; }

        const boss = gameState.mafia.bosses.find(b => b.id === bossId);
        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'rejectMafiaBoss');
            const b = s.mafia.bosses.find(b => b.id === bossId);
            if (!b || !b.alive || b.imprisoned) return;
            b.relationship = clamp(b.relationship - 20, -100, 100);
            b.threatsCount++;
            s.political.corruption -= 3;
            s.mafia.exposureRisk = clamp(s.mafia.exposureRisk - 5, 0, 100);
            s.hidden.assassinationRisk += 5;  // BALANCE: 10→5
            s.political.stability -= 1;       // BALANCE: 2→1
        });

        set({
            gameState: newState, lastActionResult: {
                success: true,
                title: `✋ ${boss?.name || 'Mafya'} Reddedildi`,
                effects: [
                    { label: 'İlişki', value: '-20', positive: false },
                    { label: 'Yolsuzluk', value: '-3', positive: true },
                    { label: 'İfşa riski', value: '-5', positive: true },
                    { label: 'Suikast Riski', value: '+5', positive: false },
                    { label: 'Stabilite', value: '-1', positive: false },
                ],
                warning: 'Mafya reddi suikast riskini artırır!',
            }
        });
    },

    exposeMafiaBoss: (bossId: string) => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;
        if (!gameState.mafia.bosses.some(b => b.id === bossId && b.alive && !b.imprisoned)) return;
        const check = canDoActionCheck(gameState, 'exposeMafiaBoss');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'İfşa Edilemedi', effects: [], warning: check.reason } }); return; }

        const boss = gameState.mafia.bosses.find(b => b.id === bossId);
        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'exposeMafiaBoss');
            const b = s.mafia.bosses.find(b => b.id === bossId);
            if (!b || !b.alive) return;
            b.imprisoned = true;
            b.relationship = -100;
            b.power = clamp(b.power - 30, 0, 100);
            s.political.publicSupport += 10;
            s.political.corruption -= 5;
            s.hidden.assassinationRisk += 12; // BALANCE: 20→12
            s.mafia.globalMafiaPower = clamp(s.mafia.globalMafiaPower - 10, 0, 100);
            s.mafia.exposureRisk += 8;        // BALANCE: 15→8
        });

        set({
            gameState: newState, lastActionResult: {
                success: true,
                title: `📢 ${boss?.name || 'Mafya'} İfşa Edildi!`,
                effects: [
                    { label: 'Halk Desteği', value: '+10', positive: true },
                    { label: 'Yolsuzluk', value: '-5', positive: true },
                    { label: 'Suikast Riski', value: '+12', positive: false },
                    { label: 'İfşa Riski', value: '+8', positive: false },
                ],
                warning: 'Dikkat! İntikam riski çok yüksek!',
            }
        });
    },

    // ═══════════════════════════════════════
    // ═── DİPLOMASİ ──────────────────────
    // ═══════════════════════════════════════

    improveRelation: (countryId: string) => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;
        if (!gameState.diplomacy.countries.some(c => c.countryId === countryId)) return;
        const check = canDoActionCheck(gameState, 'improveRelation');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Diplomasi Yapılamadı', effects: [], warning: check.reason } }); return; }

        const country = gameState.diplomacy.countries.find(c => c.countryId === countryId);
        // Guard: ilişki zaten maximumsa
        if (country && country.relation >= 90) {
            set({ lastActionResult: { success: false, title: 'İlişki Zaten Çok İyi', effects: [], warning: `${country.name} ile ilişki zaten en üst seviyede` } });
            return;
        }

        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'improveRelation');
            const c = s.diplomacy.countries.find(c => c.countryId === countryId);
            if (!c) return;
            c.relation = clamp(c.relation + 10, -100, 100);
            s.political.foreignRelations += 2;
        });

        set({
            gameState: newState, lastActionResult: {
                success: true,
                title: `🤝 ${country?.name || 'Ülke'} ile İlişki İyileştirildi`,
                effects: [
                    { label: 'İlişki', value: '+10', positive: true },
                    { label: 'Dış İlişkiler', value: '+2', positive: true },
                ],
            }
        });
    },

    imposeSanctions: (countryId: string) => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;
        if (!gameState.diplomacy.countries.some(c => c.countryId === countryId)) return;
        const check = canDoActionCheck(gameState, 'imposeSanctions');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Yaptırım Uygulanamadı', effects: [], warning: check.reason } }); return; }

        const country = gameState.diplomacy.countries.find(c => c.countryId === countryId);
        if (!country) return;
        const lifting = country.hasSanctions;
        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'imposeSanctions');
            const c = s.diplomacy.countries.find(c => c.countryId === countryId);
            if (!c) return;
            c.hasSanctions = !lifting;
            c.relation = clamp(c.relation + (lifting ? 10 : -20), -100, 100);
            c.tradeVolume *= lifting ? 2 : 0.5;
            s.political.publicSupport += lifting ? -4 : 4;
            s.diplomacy.activeSanctions = s.diplomacy.countries.filter(item => item.hasSanctions).length;
        });

        set({
            gameState: newState, lastActionResult: {
                success: true,
                title: `${country.name} · ${lifting ? 'Yaptırım kaldırıldı' : 'Yaptırım uygulandı'}`,
                effects: [
                    { label: 'İlişki', value: lifting ? '+10' : '-20', positive: lifting },
                    { label: 'Ticaret', value: lifting ? '×2' : '−%50', positive: lifting },
                    { label: 'Destek', value: lifting ? '−4' : '+4', positive: !lifting },
                ],
            }
        });
    },

    signTradeAgreement: (countryId: string) => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;
        if (!gameState.diplomacy.countries.some(c => c.countryId === countryId)) return;
        const check = canDoActionCheck(gameState, 'signTradeAgreement');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Anlaşma Yapılamadı', effects: [], warning: check.reason } }); return; }

        const country = gameState.diplomacy.countries.find(c => c.countryId === countryId);
        // Guard: zaten ticaret anlaşması varsa
        if (country?.hasSanctions) {
            set({ lastActionResult: { success: false, title: 'Yaptırım yürürlükte', effects: [], warning: 'Yaptırım altındaki ülkeyle ticaret anlaşması yapılamaz.' } });
            return;
        }
        if (country?.hasTradeAgreement) {
            set({ lastActionResult: { success: false, title: 'Zaten Anlaşma Var', effects: [], warning: `${country.name} ile zaten ticaret anlaşması mevcut` } });
            return;
        }

        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'signTradeAgreement');
            const c = s.diplomacy.countries.find(c => c.countryId === countryId);
            if (!c) return;
            c.hasTradeAgreement = true;
            c.relation += 10;
            c.tradeVolume *= 1.3;
            s.economy.tradeBalance += 2;
        });

        set({
            gameState: newState, lastActionResult: {
                success: true,
                title: `📦 ${country?.name || 'Ülke'} ile Ticaret Anlaşması`,
                effects: [
                    { label: 'İlişki', value: '+10', positive: true },
                    { label: 'Ticaret', value: '↑ %30 arttı', positive: true },
                    { label: 'Dış Ticaret', value: '+2', positive: true },
                ],
            }
        });
    },

    // ═══════════════════════════════════════
    // ═── ORDU ───────────────────────────
    // ═══════════════════════════════════════

    changeMilitarySpending: (delta: number) => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;
        const current = gameState.economy.militarySpending;
        delta = clamp(current + delta, 0, 30) - current;
        if (!Number.isFinite(delta) || delta === 0) return;
        const check = canDoActionCheck(gameState, 'changeMilitarySpending');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Harcama Değiştirilemedi', effects: [], warning: check.reason } }); return; }

        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'changeMilitarySpending');
            s.economy.militarySpending = clamp(s.economy.militarySpending + delta, 0, 30);
            s.military.armyStrength += delta * 2;
            s.political.militaryLoyalty += delta * 1.5;
            s.economy.budgetBalance -= delta * 0.5;
            s.military.armyStrength = clamp(s.military.armyStrength, 0, 100);
            s.political.militaryLoyalty = clamp(s.political.militaryLoyalty, 0, 100);
        });

        set({
            gameState: newState, lastActionResult: {
                success: true,
                title: delta > 0 ? '⚔️ Askeri Harcama Artırıldı' : '⚔️ Askeri Harcama Azaltıldı',
                effects: [
                    { label: 'Ordu Gücü', value: `${delta > 0 ? '+' : ''}${delta * 2}`, positive: delta > 0 },
                    { label: 'Ordu Sadakati', value: `${delta > 0 ? '+' : ''}${delta * 1.5}`, positive: delta > 0 },
                    { label: 'Bütçe', value: `${delta > 0 ? '' : '+'}${(-delta * 0.5).toFixed(1)}%`, positive: delta < 0 },
                ],
            }
        });
    },

    launchOperation: (type: 'border' | 'internal') => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;
        const check = canDoActionCheck(gameState, 'launchOperation');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Operasyon Başlatılamadı', effects: [], warning: check.reason } }); return; }

        const casualties = type === 'border' ? Math.floor(Math.random() * 50) : Math.floor(Math.random() * 20);
        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'launchOperation');
            s.military.completedOperations++;
            if (type === 'border') {
                s.political.publicSupport += 5;
                s.political.militaryLoyalty += 5;
                s.political.foreignRelations -= 5;  // BALANCE: 10→5
                s.military.totalCasualties += casualties;
            } else {
                s.political.stability += 5;
                s.political.publicSupport -= 3;
                s.military.totalCasualties += casualties;
            }
        });

        set({
            gameState: newState, lastActionResult: {
                success: true,
                title: type === 'border' ? '🎯 Sınır Operasyonu Başlatıldı' : '🛡️ İç Operasyon Başlatıldı',
                effects: type === 'border'
                    ? [
                        { label: 'Halk Desteği', value: '+5', positive: true },
                        { label: 'Ordu Sadakati', value: '+5', positive: true },
                        { label: 'Dış İlişkiler', value: '-5', positive: false },
                        { label: 'Kayıp', value: `${casualties} asker`, positive: false },
                    ]
                    : [
                        { label: 'Stabilite', value: '+5', positive: true },
                        { label: 'Halk Desteği', value: '-3', positive: false },
                        { label: 'Kayıp', value: `${casualties} asker`, positive: false },
                    ],
                warning: casualties > 30 ? 'Ağır kayıplar verildi!' : undefined,
            }
        });
    },

    // ═══════════════════════════════════════
    // ═── HALK ───────────────────────────
    // ═══════════════════════════════════════

    suppressProtest: (protestId: string) => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;
        if (!gameState.public.activeProtests.some(p => p.id === protestId && p.isActive)) return;
        const check = canDoActionCheck(gameState, 'suppressProtest');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Bastırma Yapılamadı', effects: [], warning: check.reason } }); return; }

        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'suppressProtest');
            const protest = s.public.activeProtests.find(p => p.id === protestId);
            if (!protest) return;
            protest.isActive = false;
            protest.suppressedViolently = true;
            s.crisisLog.protestsSuppressed++;
            s.political.publicSupport -= 5;    // BALANCE: 8→5
            s.political.stability += 5;
            s.political.foreignRelations -= 3;  // BALANCE: 5→3
            s.public.revoltRisk += 5;            // BALANCE: 10→5
        });

        set({
            gameState: newState, lastActionResult: {
                success: true,
                title: '👊 Protesto Bastırıldı',
                effects: [
                    { label: 'Stabilite', value: '+5', positive: true },
                    { label: 'Halk Desteği', value: '-5', positive: false },
                    { label: 'Dış İlişkiler', value: '-3', positive: false },
                    { label: 'İsyan Riski', value: '+5', positive: false },
                ],
                warning: 'Şiddetli bastırma isyan riskini artırır!',
            }
        });
    },

    negotiateProtest: (protestId: string) => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;
        if (!gameState.public.activeProtests.some(p => p.id === protestId && p.isActive)) return;
        const check = canDoActionCheck(gameState, 'negotiateProtest');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Müzakere Yapılamadı', effects: [], warning: check.reason } }); return; }

        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'negotiateProtest');
            const protest = s.public.activeProtests.find(p => p.id === protestId);
            if (!protest) return;
            protest.isActive = false;
            s.political.publicSupport += 3;
            s.political.stability += 2;
            s.political.foreignRelations += 2;
            s.economy.budgetBalance -= 2;
        });

        set({
            gameState: newState, lastActionResult: {
                success: true,
                title: '🤝 Protesto ile Müzakere',
                effects: [
                    { label: 'Halk Desteği', value: '+3', positive: true },
                    { label: 'Stabilite', value: '+2', positive: true },
                    { label: 'Dış İlişkiler', value: '+2', positive: true },
                    { label: 'Bütçe', value: '-2%', positive: false },
                ],
            }
        });
    },

    togglePressFreedom: () => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;
        const check = canDoActionCheck(gameState, 'togglePressFreedom');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Basın Değiştirilemedi', effects: [], warning: check.reason } }); return; }

        const isFree = gameState.public.pressFreedom > 50;
        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'togglePressFreedom');
            if (isFree) {
                s.public.pressFreedom -= 20;
                s.political.mediaControl += 15;
                s.political.publicSupport -= 5;
                s.political.foreignRelations -= 8;
            } else {
                s.public.pressFreedom += 20;
                s.political.mediaControl -= 15;
                s.political.publicSupport += 5;
                s.political.foreignRelations += 8;
            }
        });

        set({
            gameState: newState, lastActionResult: {
                success: true,
                title: isFree ? '🔇 Basın Sansürlendi' : '📢 Basın Özgürleştirildi',
                effects: isFree
                    ? [
                        { label: 'Medya Kontrolü', value: '+15', positive: true },
                        { label: 'Halk Desteği', value: '-5', positive: false },
                        { label: 'Dış İlişkiler', value: '-8', positive: false },
                    ]
                    : [
                        { label: 'Basın Özgürlüğü', value: '+20', positive: true },
                        { label: 'Halk Desteği', value: '+5', positive: true },
                        { label: 'Dış İlişkiler', value: '+8', positive: true },
                    ],
            }
        });
    },

    // ═══════════════════════════════════════
    // ═── MEKTUPLAR ──────────────────────
    // ═══════════════════════════════════════

    replyToLetter: (letterId: string, optionId: string) => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;
        const letter = gameState.letters.inbox.find(l => l.id === letterId);
        if (!letter || letter.isReplied) return;
        const option = letter.options.find(o => o.id === optionId);
        if (!option) return;
        const state = syncMetrics(applyLetterReplyEffects(gameState, letterId, optionId));
        const labels: Record<string, string> = {
            publicSupport: 'Destek', militaryLoyalty: 'Ordu sadakati', economy: 'Ekonomi',
            corruption: 'Yolsuzluk', stability: 'İstikrar', foreignRelations: 'Dış ilişkiler',
        };
        const effects = Object.entries(labels).flatMap(([key, label]) => {
            const metric = (s: GameState) => key === 'economy'
                ? s.economy.score : s.political[key as keyof GameState['political']];
            const delta = Math.round((metric(state) - metric(gameState)) * 10) / 10;
            return !delta ? [] : [{
                label, value: `${delta > 0 ? '+' : ''}${delta}`,
                positive: key === 'corruption' ? delta < 0 : delta > 0,
            }];
        });
        set({ gameState: state, lastActionResult: { success: true, title: 'Yanıt gönderildi', effects } });
    },

    markLetterRead: (letterId: string) => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;

        const newState = mutateState(gameState, (s) => {
            const letter = s.letters.inbox.find(l => l.id === letterId);
            if (letter) {
                letter.isRead = true;
                s.letters.unreadCount = s.letters.inbox.filter(l => !l.isRead).length;
            }
        });

        set({ gameState: newState });
    },

    // ═══════════════════════════════════════
    // ═── KAÇIŞ ──────────────────────────
    // ═══════════════════════════════════════

    prepareEscape: () => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;

        if (gameState.escapePlan.preparationLevel >= 100 || !canDoActionCheck(gameState, 'prepareEscape').ok) return;
        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'prepareEscape');
            s.escapePlan.isPreparado = true;
            s.escapePlan.preparationLevel = clamp(s.escapePlan.preparationLevel + 25, 0, 100);
            const totalOffshore = s.offshore.accounts.reduce((sum, a) => sum + a.balance, 0);
            s.escapePlan.estimatedWealth = totalOffshore;
        });

        set({ gameState: newState });
    },

    executeEscape: () => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;

        const result = attemptEscape(gameState);
        const next = mutateState(gameState, s => {
            s.escapePlan.lastAttemptResult = result;
            if (result.offshoreSeized) s.offshore.accounts.forEach(account => { account.balance = 0; });
        });
        set(result.succeeded
            ? endGame(next, EndingType.Escaped, `Kaçış başarılı. Yeni adresiniz ${result.destination}.`)
            : endGame(next, EndingType.Prison, result.interpolCaught
                ? 'Interpol sizi yakaladı.' : 'Kaçış başarısız oldu. Gözaltına alındınız.'));
    },

    // ═── SOSYAL HARCAMA ─────────────────
    // ═══════════════════════════════════════

    changeSocialSpending: (delta: number) => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;
        const current = gameState.economy.socialSpending;
        delta = clamp(current + delta, 0, 25) - current;
        if (!Number.isFinite(delta) || delta === 0) return;
        const check = canDoActionCheck(gameState, 'changeSocialSpending');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Harcama Değiştirilemedi', effects: [], warning: check.reason } }); return; }

        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'changeSocialSpending');
            s.economy.socialSpending = clamp(s.economy.socialSpending + delta, 0, 25);
            s.political.publicSupport = clamp(s.political.publicSupport + delta * 1.5, 0, 100);
            s.political.stability = clamp(s.political.stability + delta * 0.5, 0, 100);
            s.economy.budgetBalance -= delta * 0.4;
        });

        set({
            gameState: newState, lastActionResult: {
                success: true,
                title: delta > 0 ? '🏥 Sosyal Harcama Artırıldı' : '🏥 Sosyal Harcama Azaltıldı',
                effects: [
                    { label: 'Halk Desteği', value: `${delta > 0 ? '+' : ''}${(delta * 1.5).toFixed(0)}`, positive: delta > 0 },
                    { label: 'Bütçe', value: `${delta > 0 ? '' : '+'}${(-delta * 0.4).toFixed(1)}%`, positive: delta < 0 },
                ],
            }
        });
    },

    // ═══════════════════════════════════════
    // ═── İSTİHBARAT FİNANSMANI ──────────
    // ═══════════════════════════════════════

    changeIntelligenceFunding: (level: 'low' | 'medium' | 'high') => {
        const { gameState } = get();
        if (!gameState || !canAct(get())) return;

        if (gameState.settings.intelligenceFunding === level || !canDoActionCheck(gameState, 'changeIntelligenceFunding').ok) return;
        const newState = mutateState(gameState, s => {
            consumeAP(s, 'changeIntelligenceFunding');
            const costs = { low: 0, medium: 1, high: 3 };
            s.economy.budgetBalance += costs[s.settings.intelligenceFunding] - costs[level];
            s.settings.intelligenceFunding = level;
        });

        set({ gameState: newState });
    },

}));

// Persist only gameplay transitions. UI feedback and save status changes must
// not trigger a recursive write or replace the checkpoint on menu navigation.
async function persist(store: GameStore) {
    const { gameState, phase, turnResult } = store;
    if (!gameState || phase === 'menu') return;
    let saved: boolean;
    if (phase === 'gameOver') {
        saved = await archiveGame(gameState, store.finalScore ?? 0, store.termStart);
    } else {
        let result: ResumeContext['result'] = null;
        if (turnResult) {
            const { state: _state, previousState: _previous, ...summary } = turnResult;
            result = summary;
        }
        const context: ResumeContext = {
            phase, currentEvent: store.currentEvent, warnings: store.warnings,
            result,
            previousState: turnResult?.previousState ?? store.preDecision,
            crisis: store.pendingCrisis?.type ?? null, message: store.crisisMessage,
        };
        saved = await saveGame(gameState, context, store.termStart);
    }
    if (useGameStore.getState().gameState === gameState) {
        const saveError = saved ? null : 'Kayıt başarısız oldu. Yeniden deneyin.';
        if (useGameStore.getState().saveError !== saveError) useGameStore.setState({ saveError });
    }
}

useGameStore.subscribe((state, previous) => {
    if (state.gameState !== previous.gameState || state.phase !== previous.phase) void persist(state);
});

export default useGameStore;
