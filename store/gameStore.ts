// ─────────────────────────────────────────
// Cumhur v2 — Zustand Game Store (v3)
// Genişletilmiş state: banka, mafya, ordu,
// diplomasi, mektup, offshore, kaçış
// + Leaderboard & Save integration
// ─────────────────────────────────────────

import { create } from 'zustand';
import { saveGame, deleteSave } from '../services/saveManager';
import { playSfx } from '../services/soundManager';
import { hapticDecision, hapticDanger, hapticWarning } from '../services/hapticManager';
import {
    GameState,
    GameEvent,
    Difficulty,
    EndingType,
    TurnResult,
    CentralBankType,
    DiplomaticLetter,
    LetterOption,
    MafiaBoss,
    ActionResult,
    AP_COSTS,
    COOLDOWNS,
    clamp,
} from '../engine/types';
import { createInitialState } from '../engine/initialState';
import {
    executeTurnStart,
    executeDecision,
    executeTurnEnd,
    calcFinalScore,
    checkPendingElection,
    buildCrisisData,
    resolveCrisis,
    resolveElectionContest,
    finalizeTurnEnd,
} from '../engine/gameLoop';
import { runElection } from '../engine/electionEngine';
import { attemptEscape } from '../engine/escapeEngine';
import { EVENT_POOL } from '../events';
import type { CrisisData, PendingElection } from '../engine/types';

// ── Store Types ──────────────────────────

type GamePhase = 'menu' | 'playing' | 'event' | 'result' | 'gameOver' | 'election' | 'crisis';

interface GameStore {
    // ── Core State ───────────────────────
    gameState: GameState | null;
    phase: GamePhase;
    currentEvent: GameEvent | null;
    warnings: string[];
    turnResult: (TurnResult & { previousState?: GameState }) | null;
    finalScore: number | null;
    eventHistory: GameEvent[];
    lastActionResult: ActionResult | null;
    tutorialStep: number; // 0 = off, 1-3 = active step

    // ── Interactive Election / Crisis ────
    pendingElection: PendingElection | null;
    pendingCrisis: CrisisData | null;
    crisisMessage: string | null;

    // ── AP Helpers ───────────────────────
    canDoAction: (actionId: string) => { ok: boolean; reason?: string };
    clearActionResult: () => void;
    advanceTutorial: () => void;
    skipTutorial: () => void;

    // ── Actions: Game Flow ───────────────
    startNewGame: (
        difficulty: Difficulty,
        playerName?: string,
        partyId?: string,
        advisorIds?: string[],
    ) => void;
    startTurn: () => void;
    advanceTurn: () => void;
    makeDecision: (choiceIndex: number) => void;
    continueTurn: () => void;
    resetGame: () => void;
    loadSavedGame: (state: GameState) => void;

    // ── Interactive Election / Crisis ────
    runPlayerElection: (useFraud: boolean) => void;
    contestElection: () => void;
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

    // ── Derived ──────────────────────────
    isGameOver: () => boolean;
    getCurrentYear: () => number;
    getYearsInPower: () => number;
}

// ── Helper: State Mutator ────────────────────

function mutateState(
    current: GameState,
    fn: (draft: GameState) => void,
): GameState {
    // Deep clone → mutate → return
    const clone: GameState = JSON.parse(JSON.stringify(current));
    fn(clone);
    return clone;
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

export const useGameStore = create<GameStore>((set, get) => ({
    // ── Initial Values ───────────────────
    gameState: null,
    phase: 'menu',
    currentEvent: null,
    warnings: [],
    turnResult: null,
    finalScore: null,
    eventHistory: [],
    lastActionResult: null,
    tutorialStep: 0,
    pendingElection: null,
    pendingCrisis: null,
    crisisMessage: null,

    // ── AP Helpers ────────────────────────
    canDoAction: (actionId: string) => {
        const { gameState } = get();
        if (!gameState) return { ok: false, reason: 'Oyun yüklenmedi' };
        return canDoActionCheck(gameState, actionId);
    },

    clearActionResult: () => set({ lastActionResult: null }),

    advanceTutorial: () => {
        const step = get().tutorialStep;
        if (step >= 3) {
            set({ tutorialStep: 0 });
        } else {
            set({ tutorialStep: step + 1 });
        }
    },

    skipTutorial: () => set({ tutorialStep: 0 }),

    // ── Start New Game ───────────────────
    startNewGame: (
        difficulty: Difficulty,
        playerName = 'Lider',
        partyId = 'pragmatist',
        advisorIds: string[] = [],
    ) => {
        const initialState = createInitialState(difficulty, playerName, partyId, advisorIds);
        const { state, event, warnings } = executeTurnStart(initialState, EVENT_POOL);

        set({
            gameState: state,
            phase: event ? 'event' : 'playing',
            currentEvent: event,
            warnings,
            turnResult: null,
            finalScore: null,
            eventHistory: [],
            lastActionResult: null,
            tutorialStep: 1, // Start tutorial for new games
        });
    },

    // ── Start Turn (Phases 1-3) ──────────
    startTurn: () => {
        const { gameState } = get();
        if (!gameState || gameState.meta.gameOver) return;

        // AP sıfırla ve cooldown'ları azalt
        const prepped = mutateState(gameState, (s) => {
            s.actionPoints.current = s.actionPoints.max;
            const cds = s.actionPoints.cooldowns;
            for (const key of Object.keys(cds)) {
                cds[key]--;
                if (cds[key] <= 0) delete cds[key];
            }
        });

        const { state, event, warnings } = executeTurnStart(prepped, EVENT_POOL);

        set({
            gameState: state,
            currentEvent: event,
            warnings,
            phase: event ? 'event' : 'playing',
            lastActionResult: null,
        });

        // Auto-save
        saveGame(state).catch(() => { });

        // SFX + haptic
        playSfx('year_advance');
        if (warnings.length > 0) hapticWarning();
    },

    // ── Advance Turn (alias for Dashboard) ──
    advanceTurn: () => {
        get().startTurn();
    },

    // ── Make Decision (Phase 5) ──────────
    makeDecision: (choiceIndex: number) => {
        const { gameState, currentEvent, eventHistory } = get();
        if (!gameState || !currentEvent) return;

        const choice = currentEvent.choices[choiceIndex];
        if (!choice) return;

        const previousState = JSON.parse(JSON.stringify(gameState));
        const newState = executeDecision(gameState, currentEvent, choice.id);

        // Haptic + SFX for decision
        hapticDecision();
        playSfx('decision_tap');

        // ── Check for interactive election ─────────
        const pendingElection = checkPendingElection(newState);
        if (pendingElection) {
            set({
                gameState: newState,
                currentEvent: null,
                eventHistory: [...eventHistory, currentEvent],
                pendingElection,
                phase: 'election',
                warnings: [],
            });
            return;
        }

        // ── Check for interactive crises ──────────
        const result = executeTurnEnd(newState);

        // Detect crises that need interactive resolution
        if (result.coupAttempted && !result.coupSucceeded) {
            // Coup attempted but not auto-resolved yet — let player decide
            const crisis = buildCrisisData('coup', newState);
            set({
                gameState: newState,
                currentEvent: null,
                eventHistory: [...eventHistory, currentEvent],
                pendingCrisis: crisis,
                phase: 'crisis',
                warnings: [],
            });
            return;
        }
        if (result.revolutionAttempted && !result.revolutionSucceeded) {
            const crisis = buildCrisisData('revolution', newState);
            set({
                gameState: newState,
                currentEvent: null,
                eventHistory: [...eventHistory, currentEvent],
                pendingCrisis: crisis,
                phase: 'crisis',
                warnings: [],
            });
            return;
        }
        if (result.assassinationAttempted) {
            const crisis = buildCrisisData('assassination', newState);
            set({
                gameState: newState,
                currentEvent: null,
                eventHistory: [...eventHistory, currentEvent],
                pendingCrisis: crisis,
                phase: 'crisis',
                warnings: [],
            });
            return;
        }

        // ── Normal flow (no election/crisis) ────
        if (result.gameOver && result.ending) {
            const score = calcFinalScore(result.state, result.ending);
            result.state.meta.endingType = result.ending;
            result.state.meta.endingReason = getEndingReason(result.ending);
            set({
                gameState: result.state,
                turnResult: { ...result, previousState },
                finalScore: score,
                phase: 'gameOver',
                warnings: result.warnings,
                currentEvent: null,
                eventHistory: [...eventHistory, currentEvent],
            });

            deleteSave().catch(() => { });
            const isGoodEnding = score >= 60;
            playSfx(isGoodEnding ? 'game_over_good' : 'game_over_bad');
            hapticDanger();

            const endingForSave = result.ending!;
            import('../screens/MainMenuScreen').then(({ saveGameToHistory, addToLeaderboard }) => {
                const s = result.state;
                const gameId = `game_${Date.now()}`;
                saveGameToHistory({
                    id: gameId,
                    playerName: s.meta.playerName,
                    partyId: s.meta.partyId,
                    difficulty: s.meta.difficulty,
                    year: s.meta.currentYear,
                    yearsInPower: s.meta.yearsInPower,
                    termNumber: s.meta.termNumber,
                    economyScore: s.economy.score,
                    publicSupport: s.political.publicSupport,
                    endingType: endingForSave as string,
                    endingReason: getEndingReason(endingForSave),
                    finalScore: score,
                    timestamp: Date.now(),
                    isGameOver: true,
                });
                addToLeaderboard({
                    id: gameId,
                    playerName: s.meta.playerName,
                    score,
                    grade: score >= 90 ? 'S' : score >= 75 ? 'A' : score >= 60 ? 'B' : score >= 45 ? 'C' : score >= 30 ? 'D' : 'F',
                    endingType: endingForSave as string,
                    yearsInPower: s.meta.yearsInPower,
                    difficulty: s.meta.difficulty,
                    timestamp: Date.now(),
                });
            }).catch(() => { });
        } else {
            set({
                gameState: result.state,
                turnResult: { ...result, previousState },
                phase: 'result',
                warnings: result.warnings,
                currentEvent: null,
                eventHistory: [...eventHistory, currentEvent],
            });
        }
    },

    // ── Interactive Election Actions ────────
    runPlayerElection: (useFraud: boolean) => {
        const { pendingElection, eventHistory } = get();
        if (!pendingElection) return;

        const outcome = runElection(pendingElection.state, useFraud);

        if (outcome.result.won) {
            // Won! Apply victory bonuses and finalize turn
            let state = structuredClone(pendingElection.state);
            state.elections.push(outcome.result);
            state.political.publicSupport = Math.min(100, state.political.publicSupport + 5);
            state.meta.termNumber += 1;
            state.meta.nextElectionYear += 5;

            if (outcome.fraudDiscovered) {
                state.political.publicSupport = Math.max(0, state.political.publicSupport - 15);
                state.political.foreignRelations = Math.max(0, state.political.foreignRelations - 15);
                state.political.corruption = Math.min(100, state.political.corruption + 10);
            }

            const result = finalizeTurnEnd(state);
            if (result.gameOver && result.ending) {
                const score = calcFinalScore(result.state, result.ending);
                result.state.meta.endingType = result.ending;
                result.state.meta.endingReason = getEndingReason(result.ending);
                set({
                    gameState: result.state,
                    turnResult: result,
                    finalScore: score,
                    phase: 'gameOver',
                    pendingElection: null,
                    warnings: result.warnings,
                });
            } else {
                set({
                    gameState: result.state,
                    turnResult: result,
                    phase: 'result',
                    pendingElection: null,
                    warnings: result.warnings,
                    crisisMessage: outcome.fraudDiscovered
                        ? '🗳️ Seçimi kazandınız ama hile ifsa oldu! Ciddi sonuçlar olacak.'
                        : '🎉 Seçimi kazandınız! Yeni döneminiz başlıyor.',
                });
            }
        } else if (outcome.canContest) {
            // Narrow loss — can contest
            let state = structuredClone(pendingElection.state);
            state.elections.push(outcome.result);
            set({
                gameState: state,
                pendingElection: { ...pendingElection, state },
                crisisMessage: `Seçimi %${Math.abs(outcome.result.margin).toFixed(1)} farkla kaybettiniz. İtiraz edebilirsiniz.`,
            });
        } else {
            // Decisive loss — game over
            let state = structuredClone(pendingElection.state);
            state.elections.push(outcome.result);
            const ending = outcome.ending || EndingType.Exile;
            const score = calcFinalScore(state, ending);
            state.meta.gameOver = true;
            state.meta.endingType = ending;
            state.meta.endingReason = getEndingReason(ending);
            set({
                gameState: state,
                finalScore: score,
                phase: 'gameOver',
                pendingElection: null,
            });
            deleteSave().catch(() => { });
            playSfx('game_over_bad');
            hapticDanger();
        }
    },

    contestElection: () => {
        const { pendingElection } = get();
        if (!pendingElection) return;

        const contestResult = resolveElectionContest(pendingElection.state);

        if (contestResult.succeeded) {
            const result = finalizeTurnEnd(contestResult.state);
            set({
                gameState: result.state,
                turnResult: result,
                phase: 'result',
                pendingElection: null,
                warnings: result.warnings,
                crisisMessage: contestResult.message,
            });
        } else {
            const ending = contestResult.ending || EndingType.MilitaryCoup;
            const score = calcFinalScore(contestResult.state, ending);
            contestResult.state.meta.gameOver = true;
            contestResult.state.meta.endingType = ending;
            contestResult.state.meta.endingReason = getEndingReason(ending);
            set({
                gameState: contestResult.state,
                finalScore: score,
                phase: 'gameOver',
                pendingElection: null,
                crisisMessage: contestResult.message,
            });
            deleteSave().catch(() => { });
            playSfx('game_over_bad');
            hapticDanger();
        }
    },

    handleCrisis: (choiceId: string) => {
        const { pendingCrisis } = get();
        if (!pendingCrisis) return;

        const crisisResult = resolveCrisis(pendingCrisis, choiceId);
        hapticDanger();

        if (crisisResult.ending) {
            // Crisis led to game over
            const score = calcFinalScore(crisisResult.state, crisisResult.ending);
            crisisResult.state.meta.gameOver = true;
            crisisResult.state.meta.endingType = crisisResult.ending;
            crisisResult.state.meta.endingReason = getEndingReason(crisisResult.ending);
            set({
                gameState: crisisResult.state,
                finalScore: score,
                phase: 'gameOver',
                pendingCrisis: null,
                crisisMessage: crisisResult.message,
            });
            deleteSave().catch(() => { });
            playSfx('game_over_bad');
        } else {
            // Survived crisis — finalize turn
            const result = finalizeTurnEnd(crisisResult.state);
            if (result.gameOver && result.ending) {
                const score = calcFinalScore(result.state, result.ending);
                result.state.meta.endingType = result.ending;
                result.state.meta.endingReason = getEndingReason(result.ending);
                set({
                    gameState: result.state,
                    turnResult: result,
                    finalScore: score,
                    phase: 'gameOver',
                    pendingCrisis: null,
                    crisisMessage: crisisResult.message,
                });
            } else {
                set({
                    gameState: result.state,
                    turnResult: result,
                    phase: 'result',
                    pendingCrisis: null,
                    warnings: result.warnings,
                    crisisMessage: crisisResult.message,
                });
            }
            playSfx('decision_tap');
        }
    },

    // ── Continue to Next Turn ────────────
    continueTurn: () => {
        const { gameState } = get();
        if (!gameState || gameState.meta.gameOver) {
            set({ phase: 'gameOver' });
            return;
        }

        const { state, event, warnings } = executeTurnStart(gameState, EVENT_POOL);

        set({
            gameState: state,
            currentEvent: event,
            warnings,
            turnResult: null,
            phase: event ? 'event' : 'playing',
        });

        // Auto-save
        saveGame(state).catch(() => { });
    },

    // ── Reset Game ───────────────────────
    resetGame: () => {
        deleteSave().catch(() => { });
        set({
            gameState: null,
            phase: 'menu',
            currentEvent: null,
            warnings: [],
            turnResult: null,
            finalScore: null,
            eventHistory: [],
            lastActionResult: null,
        });
    },

    // ── Load Saved Game ──────────────────
    loadSavedGame: (savedState: GameState) => {
        set({
            gameState: savedState,
            phase: 'playing',
            currentEvent: null,
            warnings: [],
            turnResult: null,
            finalScore: null,
            eventHistory: [],
            lastActionResult: null,
        });
    },

    // ═══════════════════════════════════════
    // ═── MERKEZ BANKASI ─────────────────
    // ═══════════════════════════════════════

    changeInterestRate: (delta: number) => {
        const { gameState } = get();
        if (!gameState) return;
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
        if (!gameState) return;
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
        if (!gameState) return;
        const check = canDoActionCheck(gameState, 'appointGovernor');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Atama Yapılamadı', effects: [], warning: check.reason } }); return; }
        if (gameState.centralBank.governorType === type) return; // zaten aynı tip

        const isPuppet = type === CentralBankType.Puppet;
        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'appointGovernor');
            s.centralBank.governorType = type;
            if (isPuppet) {
                s.centralBank.governorName = 'Atanmış Başkan';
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
                    ? [{ label: 'Dış İlişkiler', value: '-5', positive: false }, { label: 'Stabilite', value: '-3', positive: false }]
                    : [{ label: 'Dış İlişkiler', value: '+3', positive: true }, { label: 'Stabilite', value: '+2', positive: true }],
            }
        });
    },

    // ═══════════════════════════════════════
    // ═── OFFSHORE ───────────────────────
    // ═══════════════════════════════════════

    transferOffshore: (accountId: string, amount: number) => {
        const { gameState } = get();
        if (!gameState) return;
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
        if (!gameState) return;

        const newState = mutateState(gameState, (s) => {
            const boss = s.mafia.bosses.find(b => b.id === bossId);
            if (!boss || !boss.alive || boss.imprisoned) return;
            boss.lastMeeting = s.meta.currentYear;
        });

        set({ gameState: newState });
    },

    makeMafiaDeal: (bossId: string) => {
        const { gameState } = get();
        if (!gameState) return;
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
        if (!gameState) return;
        const check = canDoActionCheck(gameState, 'rejectMafiaBoss');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Ret Yapılamadı', effects: [], warning: check.reason } }); return; }

        const boss = gameState.mafia.bosses.find(b => b.id === bossId);
        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'rejectMafiaBoss');
            const b = s.mafia.bosses.find(b => b.id === bossId);
            if (!b || !b.alive || b.imprisoned) return;
            b.relationship -= 20;
            b.threatsCount++;
            s.hidden.assassinationRisk += 5;  // BALANCE: 10→5
            s.political.stability -= 1;       // BALANCE: 2→1
        });

        set({
            gameState: newState, lastActionResult: {
                success: true,
                title: `✋ ${boss?.name || 'Mafya'} Reddedildi`,
                effects: [
                    { label: 'İlişki', value: '-20', positive: false },
                    { label: 'Suikast Riski', value: '+5', positive: false },
                    { label: 'Stabilite', value: '-1', positive: false },
                ],
                warning: 'Mafya reddi suikast riskini artırır!',
            }
        });
    },

    exposeMafiaBoss: (bossId: string) => {
        const { gameState } = get();
        if (!gameState) return;
        const check = canDoActionCheck(gameState, 'exposeMafiaBoss');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'İfşa Edilemedi', effects: [], warning: check.reason } }); return; }

        const boss = gameState.mafia.bosses.find(b => b.id === bossId);
        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'exposeMafiaBoss');
            const b = s.mafia.bosses.find(b => b.id === bossId);
            if (!b || !b.alive) return;
            b.imprisoned = true;
            b.relationship = -100;
            b.power -= 30;
            s.political.publicSupport += 10;
            s.political.corruption -= 5;
            s.hidden.assassinationRisk += 12; // BALANCE: 20→12
            s.mafia.globalMafiaPower -= 10;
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
        if (!gameState) return;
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
        if (!gameState) return;
        const check = canDoActionCheck(gameState, 'imposeSanctions');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Yaptırım Uygulanamadı', effects: [], warning: check.reason } }); return; }

        const country = gameState.diplomacy.countries.find(c => c.countryId === countryId);
        // Guard: zaten yaptırım varsa
        if (country?.hasSanctions) {
            set({ lastActionResult: { success: false, title: 'Zaten Yaptırım Var', effects: [], warning: `${country.name}'ye zaten yaptırım uygulandı` } });
            return;
        }

        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'imposeSanctions');
            const c = s.diplomacy.countries.find(c => c.countryId === countryId);
            if (!c) return;
            c.hasSanctions = true;
            c.relation -= 20;
            c.tradeVolume *= 0.5;
            s.diplomacy.activeSanctions++;
        });

        set({
            gameState: newState, lastActionResult: {
                success: true,
                title: `⚠️ ${country?.name || 'Ülke'}'ye Yaptırım`,
                effects: [
                    { label: 'İlişki', value: '-20', positive: false },
                    { label: 'Ticaret', value: '↓ %50 düştü', positive: false },
                ],
            }
        });
    },

    signTradeAgreement: (countryId: string) => {
        const { gameState } = get();
        if (!gameState) return;
        const check = canDoActionCheck(gameState, 'signTradeAgreement');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Anlaşma Yapılamadı', effects: [], warning: check.reason } }); return; }

        const country = gameState.diplomacy.countries.find(c => c.countryId === countryId);
        // Guard: zaten ticaret anlaşması varsa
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
        if (!gameState) return;
        const check = canDoActionCheck(gameState, 'changeMilitarySpending');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Harcama Değiştirilemedi', effects: [], warning: check.reason } }); return; }

        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'changeMilitarySpending');
            s.economy.militarySpending = clamp(s.economy.militarySpending + delta, 0, 30);
            s.military.armyStrength += delta * 2;
            s.military.armyLoyalty += delta * 1.5;
            s.economy.budgetBalance -= delta * 0.5;
            s.military.armyStrength = clamp(s.military.armyStrength, 0, 100);
            s.military.armyLoyalty = clamp(s.military.armyLoyalty, 0, 100);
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
        if (!gameState) return;
        const check = canDoActionCheck(gameState, 'launchOperation');
        if (!check.ok) { set({ lastActionResult: { success: false, title: 'Operasyon Başlatılamadı', effects: [], warning: check.reason } }); return; }

        const casualties = type === 'border' ? Math.floor(Math.random() * 50) : Math.floor(Math.random() * 20);
        const newState = mutateState(gameState, (s) => {
            consumeAP(s, 'launchOperation');
            s.military.completedOperations++;
            if (type === 'border') {
                s.political.publicSupport += 5;
                s.military.armyLoyalty += 5;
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
        if (!gameState) return;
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
        if (!gameState) return;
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
        if (!gameState) return;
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
        if (!gameState) return;

        const newState = mutateState(gameState, (s) => {
            const letter = s.letters.inbox.find(l => l.id === letterId);
            if (!letter) return;

            const option = letter.options.find(o => o.id === optionId);
            if (!option) return;

            // Efektleri uygula
            Object.entries(option.effects).forEach(([key, value]) => {
                switch (key) {
                    case 'economy':
                        s.economy.score = clamp(s.economy.score + value, 0, 100);
                        break;
                    case 'foreignRelations':
                        s.political.foreignRelations = clamp(s.political.foreignRelations + value, 0, 100);
                        break;
                    case 'publicSupport':
                        s.political.publicSupport = clamp(s.political.publicSupport + value, 0, 100);
                        break;
                    case 'stability':
                        s.political.stability = clamp(s.political.stability + value, 0, 100);
                        break;
                    case 'militaryLoyalty':
                        s.political.militaryLoyalty = clamp(s.political.militaryLoyalty + value, 0, 100);
                        break;
                }
            });

            // İlgili ülke ilişkisini güncelle
            const country = s.diplomacy.countries.find(c => c.countryId === letter.fromCountryId);
            if (country && option.effects.foreignRelations) {
                country.relation = clamp(country.relation + option.effects.foreignRelations, -100, 100);
            }

            letter.isReplied = true;
            letter.isRead = true;
            s.letters.unreadCount = s.letters.inbox.filter(l => !l.isRead).length;
        });

        set({ gameState: newState });
    },

    markLetterRead: (letterId: string) => {
        const { gameState } = get();
        if (!gameState) return;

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
        if (!gameState) return;

        const newState = mutateState(gameState, (s) => {
            s.escapePlan.isPreparado = true;
            s.escapePlan.preparationLevel = clamp(s.escapePlan.preparationLevel + 25, 0, 100);
            const totalOffshore = s.offshore.accounts.reduce((sum, a) => sum + a.balance, 0);
            s.escapePlan.estimatedWealth = totalOffshore;
        });

        set({ gameState: newState });
    },

    executeEscape: () => {
        const { gameState } = get();
        if (!gameState) return;

        // BUG FIX: escapeEngine entegrasyonu — düzgün sonuç hesaplama
        const result = attemptEscape(gameState);

        const newState = mutateState(gameState, (s) => {
            s.meta.gameOver = true;
            s.escapePlan.lastAttemptResult = result;

            if (result.succeeded) {
                s.meta.endingType = EndingType.Exile;
                s.meta.endingReason = `${result.destination}'a kaçış başarılı!`;
            } else {
                if (result.interpolCaught) {
                    s.meta.endingType = EndingType.Prison;
                    s.meta.endingReason = 'Interpol tarafından yakalandınız!';
                } else {
                    s.meta.endingType = EndingType.Prison;
                    s.meta.endingReason = 'Kaçış başarısız — gözaltına alındınız!';
                }
            }

            if (result.offshoreSeized) {
                s.offshore.accounts.forEach(a => { a.balance = 0; });
            }
        });

        set({
            gameState: newState,
            phase: 'gameOver',
        });
    },

    // ═══════════════════════════════════════
    // ═── SOSYAL HARCAMA ─────────────────
    // ═══════════════════════════════════════

    changeSocialSpending: (delta: number) => {
        const { gameState } = get();
        if (!gameState) return;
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
        if (!gameState) return;

        const newState = mutateState(gameState, (s) => {
            s.settings.intelligenceFunding = level;
            // Bütçe etkisi
            const costMap = { low: 0, medium: -1, high: -3 };
            s.economy.budgetBalance += costMap[level] - costMap[s.settings.intelligenceFunding] || 0;
        });

        set({ gameState: newState });
    },

    // ── Derived Getters ──────────────────
    isGameOver: () => {
        const { gameState } = get();
        return gameState?.meta.gameOver ?? false;
    },

    getCurrentYear: () => {
        const { gameState } = get();
        return gameState?.meta.currentYear ?? 2024;
    },

    getYearsInPower: () => {
        const { gameState } = get();
        return gameState?.meta.yearsInPower ?? 0;
    },
}));

export default useGameStore;
