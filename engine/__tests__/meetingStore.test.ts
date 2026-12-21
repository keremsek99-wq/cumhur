const mockDisk = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
    getItem: async (key: string) => mockDisk.get(key) ?? null,
    setItem: async (key: string, value: string) => { mockDisk.set(key, value); },
    multiSet: async (entries: [string, string][]) => {
        for (const [key, value] of entries) mockDisk.set(key, value);
    },
    multiRemove: async (keys: string[]) => { for (const key of keys) mockDisk.delete(key); },
}));
jest.mock('../../services/soundManager', () => ({ playSfx() {} }));
jest.mock('../../services/hapticManager', () => ({ hapticDecision() {}, hapticWarning() {}, hapticDanger() {} }));
jest.mock('../../store/premiumStore', () => ({ usePremiumStore: { getState: () => ({ hasArchive: false }) } }));

import {
    archiveGame, getGameHistory, getSaveMeta, isPlayable, loadFromSlot, loadGame,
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
        get().makeDecision(year === 8 ? 1 : year === 10 ? 2 : 0);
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
    get().executeEscape();
    expect(await loadGame()).toBe(null);
    expect((await getGameHistory()).length).toBe(1);
    expect((await loadFromSlot(2))?.backstage).toEqual(after.backstage);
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
