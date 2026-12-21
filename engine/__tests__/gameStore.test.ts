const mockDisk = new Map<string, string>();
let mockFull = false;
let mockArchive = false;
const originalRandom = Math.random;

jest.mock('@react-native-async-storage/async-storage', () => ({
    getItem: async (key: string) => mockDisk.get(key) ?? null,
    setItem: async (key: string, value: string) => {
        if (mockFull) throw new Error('disk full');
        mockDisk.set(key, value);
    },
    multiSet: async (entries: [string, string][]) => {
        if (mockFull) throw new Error('disk full');
        for (const [key, value] of entries) mockDisk.set(key, value);
    },
    multiRemove: async (keys: string[]) => { for (const key of keys) mockDisk.delete(key); },
}));
jest.mock('../../services/soundManager', () => ({ playSfx() {} }));
jest.mock('../../services/hapticManager', () => ({ hapticDecision() {}, hapticWarning() {}, hapticDanger() {} }));
jest.mock('../../store/premiumStore', () => ({ usePremiumStore: { getState: () => ({ hasArchive: mockArchive }) } }));

import {
    deleteSave, getAllSlotMetas, getGameHistory, getHonors, getLeaderboard, getSaveMeta, hasSaveGame,
    loadFromSlot, loadGame, saveGame, saveToSlot, type ResumeContext,
} from '../../services/saveManager';
import { useGameStore } from '../../store/gameStore';
import { createInitialState } from '../initialState';
import { Difficulty, EndingType } from '../types';

const get = useGameStore.getState;
const auto = '@cumhur_autosave';

beforeEach(async () => {
    get().resetGame();
    await loadGame(); // Drain work from the previous test.
    mockDisk.clear();
    mockArchive = false;
    mockFull = false;
    Math.random = () => 0.999;
});
afterEach(() => { Math.random = originalRandom; });

it('loads a bare v2 slot without repeating economic growth or resetting AP', async () => {
    const state = createInitialState();
    state.actionPoints.current = 1;
    mockDisk.set(auto, JSON.stringify(createInitialState(Difficulty.Hard, 'Eski kayıt')));
    mockDisk.set(auto + '_meta', JSON.stringify({ timestamp: 40 }));
    mockDisk.set('@cumhur_save_slot_0', JSON.stringify(state));
    mockDisk.set('@cumhur_save_meta_0', JSON.stringify({ timestamp: 42 }));
    expect((await getSaveMeta())?.timestamp).toBe(42);
    get().loadSavedGame((await loadGame())!);
    expect(get().phase).toBe('event');
    expect(get().gameState?.economy).toEqual(state.economy);
    expect(get().gameState?.actionPoints.current).toBe(1);
    expect((await loadFromSlot(0))?.resume?.currentEvent?.id).toBe(get().currentEvent?.id);
});

it('compares legacy raw scores with new scores on a 100-point scale without rewriting history', async () => {
    const key = '@cumhur_saved_games';
    const original = JSON.stringify([{ id: 'game_1', finalScore: 585 }, { id: 'save_2', finalScore: 71 }]);
    mockDisk.set(key, original);
    expect((await getGameHistory()).map(g => g.finalScore)).toEqual([59, 71]);
    expect(mockDisk.get(key)).toBe(original);
});

it('serializes writes and deletion, protects the previous valid checkpoint and rejects future schemas', async () => {
    const first = createInitialState(Difficulty.Normal, 'İlk');
    const second = createInitialState(Difficulty.Normal, 'Son');
    await Promise.all([saveGame(first), saveToSlot(0, second)]);
    expect((await loadGame())?.meta.playerName).toBe('Son');
    mockDisk.set(auto, '{bad');
    expect((await getSaveMeta())?.recovered).toBe(true);
    expect((await loadGame())?.meta.playerName).toBe('İlk');
    expect(await saveGame(second)).toBe(true);
    mockDisk.set(auto, JSON.stringify({ version: 99 }));
    expect(await saveGame(first)).toBe(false);
    expect(mockDisk.get(auto)).toBe('{"version":99}');
    await deleteSave();
    mockDisk.set(auto, JSON.stringify({ ...first, letters: { inbox: [null] } }));
    expect(await hasSaveGame()).toBe(false);
    expect(await saveToSlot(6, first)).toBe(false);
    await Promise.all([saveGame(first), deleteSave()]);
    expect(await loadGame()).toBe(null);
});

it('resumes the exact story decision from both the menu and a manual save without an entitlement recheck', async () => {
    get().startNewGame(Difficulty.Normal, 'Ada', 'reform', [], 'press');
    expect(get().phase).toBe('menu');
    mockArchive = true;
    get().startNewGame(Difficulty.Normal, 'Ada', 'reform', [], 'press');
    const event = get().currentEvent;
    expect(event?.id).toBe('campaign_press_0');
    get().changeInterestRate(1);
    expect(await saveToSlot(2, get().gameState!)).toBe(true);
    get().resetGame();
    mockArchive = false;
    expect((await getAllSlotMetas(true))[2]?.playerName).toBe('Ada');
    expect((await getAllSlotMetas(false)).length).toBe(1);
    get().loadSavedGame((await loadGame())!);
    expect(get().currentEvent).toEqual(event);
    get().loadSavedGame((await loadFromSlot(2))!);
    expect(get().currentEvent).toEqual(event);
    expect(get().gameState?.actionPoints.current).toBe(2);
});

it('guards against rerolls, repeated choices and AP refresh before the next year', async () => {
    get().startNewGame(Difficulty.Easy);
    get().printMoney(1);
    const before = get().gameState!;
    get().advanceTurn();
    get().continueTurn();
    expect(get().gameState).toBe(before);
    get().makeDecision(0);
    get().makeDecision(1);
    expect(get().phase).toBe('result');
    expect(get().gameState?.campaign?.journal.length).toBe(1);
    const saved = (await loadGame())!;
    get().resetGame();
    get().loadSavedGame(saved);
    expect(get().turnResult?.previousState).toEqual(before);
    get().changeInterestRate(3);
    expect(get().gameState?.actionPoints.current).toBe(1);
    get().continueTurn();
    get().continueTurn();
    expect(get().gameState?.meta.currentYear).toBe(before.meta.currentYear + 1);
    expect(get().gameState?.actionPoints.current).toBe(3);
    expect(get().gameState?.actionPoints.cooldowns.printMoney).toBe(1);
    expect(get().currentEvent?.id).toBe('campaign_mandate_1');
});

it('bills real cabinet changes, enforces caps and applies a reply only once', () => {
    const state = createInitialState();
    state.economy.socialSpending = 25;
    get().loadSavedGame(state);
    get().changeSocialSpending(3);
    get().changeInterestRate(Number.NaN);
    get().transferOffshore('missing', 1);
    expect(get().gameState?.actionPoints.current).toBe(3);
    get().changeIntelligenceFunding('high');
    expect(get().gameState?.economy.budgetBalance).toBe(state.economy.budgetBalance - 2);
    get().prepareEscape();
    get().prepareEscape();
    expect(get().gameState?.actionPoints.current).toBe(1);
    get().replyToLetter('welcome_russia', 'accept');
    get().replyToLetter('welcome_russia', 'accept');
    expect(get().gameState?.economy.score).toBe(state.economy.score + 5);
    get().changeMilitarySpending(1);
    expect(get().gameState?.military.armyLoyalty).toBe(state.political.militaryLoyalty + 1.5);
});

function pending(phase: 'election' | 'crisis'): ResumeContext {
    return {
        phase, warnings: [], currentEvent: null, previousState: createInitialState(),
        result: null, message: null, crisis: phase === 'crisis' ? 'revolution' : null,
    };
}

it('a narrow loss survives restart without a second ballot and is recorded once on acceptance', async () => {
    const state = createInitialState();
    state.meta.nextElectionYear = state.meta.currentYear;
    state.political.publicSupport = 40;
    state.hidden.electoralFraudCapacity = 70;
    get().loadSavedGame({ ...state, resume: pending('election') });
    get().runPlayerElection(false);
    expect(get().phase).toBe('election');
    const saved = (await loadGame())!;
    get().resetGame();
    get().loadSavedGame(saved);
    get().runPlayerElection(true);
    expect(get().gameState?.elections.length).toBe(1);
    get().acceptElectionLoss();
    get().acceptElectionLoss();
    expect(get().phase).toBe('gameOver');
    expect(get().gameState?.meta.endingType).toBe(EndingType.PeacefulTransfer);
    expect(await getHonors()).toContain('handover');
    expect(get().gameState?.meta.yearsInPower).toBe(1);
    expect(await loadGame()).toBe(null);
    get().retrySave();
    expect((await getGameHistory()).length).toBe(1);
    expect((await getLeaderboard())[0].score).toBe(get().finalScore);
});

it('restores a crisis and guards invalid, stale and duplicate choices', async () => {
    get().loadSavedGame({ ...createInitialState(), resume: pending('crisis') });
    const saved = (await loadGame())!;
    get().resetGame();
    get().loadSavedGame(saved);
    get().handleCrisis('invalid');
    expect(get().phase).toBe('crisis');
    get().handleCrisis('resign');
    get().handleCrisis('resign');
    expect(get().phase).toBe('gameOver');
    expect((await getGameHistory()).length).toBe(1);
    expect(await hasSaveGame()).toBe(false);
});

it('keeps playable data when saving or archiving fails, and lets the player retry', async () => {
    get().startNewGame(Difficulty.Easy);
    const start = (await loadGame())!;
    mockFull = true;
    get().changeInterestRate(1);
    expect((await loadGame())?.actionPoints.current).toBe(start.actionPoints.current);
    expect(!!get().saveError).toBe(true);
    mockFull = false;
    get().retrySave();
    expect((await loadGame())?.actionPoints.current).toBe(2);
    expect(get().saveError).toBe(null);
    mockFull = true;
    get().executeEscape();
    expect(await hasSaveGame()).toBe(true);
    expect(get().phase).toBe('gameOver');
    mockFull = false;
    get().retrySave();
    expect(await hasSaveGame()).toBe(false);
    expect((await getGameHistory())[0].finalScore).toBe(get().finalScore);
});

it.each(['retire', 'rematch', 'not-eligible'])('restores the debate and archives the legacy (%s)', async (route) => {
    const reform = route !== 'not-eligible';
    get().startNewGame(Difficulty.Easy, 'Ada', 'populist', [], 'mandate');
    for (let year = 1; year <= 12; year++) {
        expect(get().phase).toBe('event');
        if (year === 10) {
            const current = get().currentEvent;
            expect(current?.choices.map(c => c.id)).toContain('mic');
            const saved = await loadGame();
            get().resetGame();
            get().loadSavedGame(saved!);
            expect(get().currentEvent).toEqual(current);
        }
        const patronage = !reform && (year === 2 || year === 4);
        get().makeDecision(year === 10 ? 2 : year === 8 || patronage ? 1 : 0);
        if (year === 5 || year === 10) {
            expect(get().phase).toBe('election');
            const prediction = get().pendingElection!.electionScore;
            expect(prediction).toBeGreaterThanOrEqual(50);
            const saved = await loadGame();
            get().resetGame();
            get().loadSavedGame(saved!);
            expect(get().pendingElection!.electionScore).toBe(prediction);
            get().runPlayerElection(false);
            get().runPlayerElection(false);
        }
        expect(get().gameState?.campaign?.journal).toHaveLength(year);
        if (year === 12) {
            const saved = (await loadGame())!;
            expect(get().phase).toBe('result');
            const count = saved.history.supportHistory.length;
            get().resetGame();
            get().loadSavedGame(saved);
            if (route !== 'rematch') get().retire();
            if (route === 'retire') {
                get().retire();
                get().continueTurn();
                expect(get().gameState?.meta.currentYear).toBe(2035);
                expect(get().gameState?.meta.yearsInPower).toBe(12);
                expect(get().gameState?.history.supportHistory).toHaveLength(count);
                expect(await getGameHistory()).toHaveLength(1);
                expect(await getHonors()).toContain('reform');
                expect(get().phase).toBe('gameOver');
                expect(get().gameState?.meta.endingType).toBe(EndingType.TheReformer);
                break;
            }
        }
        expect([year, get().phase]).toEqual([year, 'result']);
        get().continueTurn();
    }
    expect(get().gameState?.elections).toHaveLength(2);
    if (route !== 'retire') {
        get().retire();
        expect(get().phase).toBe('event');
        expect(get().currentEvent?.id.startsWith('voice_')).toBe(false);
        for (let year = 13; year <= 14; year++) {
            get().makeDecision(0);
            get().continueTurn();
        }
        expect(get().currentEvent?.id).toBe('voice_mandate_15');
        get().makeDecision(0);
        expect(get().phase).toBe('election');
        get().runPlayerElection(false);
        if (get().phase === 'result') get().continueTurn();
        if (get().phase === 'event') get().executeEscape();
        if (get().phase === 'election') get().acceptElectionLoss();
        expect(get().phase).toBe('gameOver');
        expect(await getHonors()).toContain('rematch');
    }
    expect((await getGameHistory())[0].storyLegacy).toBe('Ortak imza');
    expect(await getHonors()).toEqual(expect.arrayContaining(['mic', 'joint']));
});
