const mockDisk = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
    getItem: async (key: string) => mockDisk.get(key) ?? null,
    setItem: async (key: string, value: string) => { mockDisk.set(key, value); },
    multiSet: async (items: [string, string][]) => {
        for (const [key, value] of items) mockDisk.set(key, value);
    },
    multiRemove: async (keys: string[]) => { for (const key of keys) mockDisk.delete(key); },
}));

import {
    archiveGame, getAllSlotMetas, getGameHistory, getSaveMeta, isPlayable,
    loadGame, saveGame, saveToSlot, type ResumeContext,
} from '../../services/saveManager';
import { campaignEvent, initializeCampaign } from '../campaign';
import { createInitialState } from '../initialState';
import { applyPrivateAnswer, privateMoment, privateSummary } from '../privateLife';
import { EndingType, type GameState } from '../types';

beforeEach(() => { mockDisk.clear(); });

function context(phase: ResumeContext['phase']): ResumeContext {
    return {
        phase, warnings: [], currentEvent: null, previousState: null, result: null,
        message: null, crisis: null,
    };
}

function edition(state: GameState): ResumeContext {
    const previousState = structuredClone(state);
    previousState.meta.currentYear--;
    previousState.meta.yearsInPower--;
    return {
        ...context('result'), previousState,
        result: {
            event: null, gameOver: false, ending: null, electionThisYear: false, electionResult: null,
            coupAttempted: false, coupSucceeded: false, revolutionAttempted: false,
            revolutionSucceeded: false, assassinationAttempted: false, assassinationSucceeded: false,
            warnings: [],
        },
    };
}

it('shows the saved decision and pledge on manual and automatic slots without changing the save', async () => {
    const state = initializeCampaign(createInitialState(), 'blackout');
    const currentEvent = campaignEvent(state)!;
    await saveGame(state, { ...context('event'), currentEvent });
    await saveToSlot(1, state);
    const before = [...mockDisk];
    const slots = await getAllSlotMetas(true);
    for (const entry of slots.slice(0, 2)) {
        expect(entry?.resumeTitle).toBe(currentEvent.title);
        expect(entry?.resumeDetail).toContain('12 mahalle');
    }
    expect([...mockDisk]).toEqual(before);
});

it('distinguishes a ballot from the decision to contest a counted result', async () => {
    const state = createInitialState();
    state.meta.currentYear = state.meta.nextElectionYear;
    const resume = context('election');
    await saveGame(state, resume);
    expect((await getSaveMeta())?.resumeDetail).toContain('anket');
    state.elections.push({
        year: state.meta.currentYear, won: false, margin: -1.7, score: 48.3, fraudUsed: false, opponentStrength: 51.7,
    });
    await saveGame(state, { ...resume, message: 'İtiraz edebilirsin.' });
    const meta = await getSaveMeta();
    expect(meta?.resumeTitle).toContain('itiraz');
    expect(meta?.resumeDetail).toContain('%48,3');
});

it('distinguishes all three pending crises from a quiet cabinet year', async () => {
    const state = createInitialState();
    const titles = new Set<string>();
    for (const crisis of ['coup', 'revolution', 'assassination'] as const) {
        await saveGame(state, { ...context('crisis'), crisis });
        const meta = (await getSaveMeta())!;
        titles.add(meta.resumeTitle!);
        expect(!!meta.resumeDetail).toBe(true);
    }
    expect(titles.size).toBe(3);
    await saveGame(state, context('playing'));
    expect((await getSaveMeta())?.resumeTitle).toBe('Sakin bir yıl');
});

it('shows the completed year and only flags messages still waiting for an answer', async () => {
    const state = createInitialState();
    state.meta.currentYear = 2026;
    state.meta.yearsInPower = 2;
    const resume = edition(state);
    await saveGame(state, resume);
    const pending = await getSaveMeta();
    expect(pending?.year).toBe(2025);
    expect(pending?.resumeDetail).toContain('2025');
    expect(pending?.resumeTitle).toContain('Ece');
    expect((await loadGame())?.meta.currentYear).toBe(2026);
    const answered = applyPrivateAnswer(state, privateMoment(state)!.id, 'quiet');
    await saveGame(answered, resume);
    expect((await getSaveMeta())?.resumeTitle === pending?.resumeTitle).toBe(false);
    expect((await loadGame())?.privateAnswers).toEqual({ 2: 'quiet' });
    const ended = structuredClone(answered);
    ended.meta.gameOver = true;
    ended.meta.endingType = EndingType.PeacefulTransfer;
    await archiveGame(ended, 50);
    expect((await getGameHistory())[0].privateLegacy).toBe(privateSummary(ended));
});

it('accepts older saves, rejects invalid branches and recovers from corrupted private answers', async () => {
    const state = createInitialState();
    state.meta.yearsInPower = 14;
    state.meta.currentYear += 14;
    expect(isPlayable(state)).toBe(true);
    expect(isPlayable({ ...state, privateAnswers: { 11: 'family', 14: 'sister' } })).toBe(true);
    for (const bad of [null, [], 'photo', { 2: {} }, { 3: 'photo' }, { 11: 'family', 14: 'together' }]) {
        expect(isPlayable({ ...state, privateAnswers: bad })).toBe(false);
    }
    mockDisk.set('@cumhur_autosave_backup', JSON.stringify(state));
    mockDisk.set('@cumhur_autosave', JSON.stringify({ ...state, privateAnswers: { 4: ['bids'] } }));
    expect((await getSaveMeta())?.recovered).toBe(true);
    expect((await loadGame())?.meta.saveId).toBe(state.meta.saveId);
});
