jest.mock('../../services/saveManager', () => ({ saveGame: async () => true }));
jest.mock('../../services/soundManager', () => ({ playSfx() {} }));
jest.mock('../../services/hapticManager', () => ({ hapticDecision() {}, hapticDanger() {}, hapticWarning() {} }));
jest.mock('../../store/premiumStore', () => ({ usePremiumStore: { getState: () => ({ hasArchive: false }) } }));

import { initializeCampaign } from '../campaign';
import { createInitialState } from '../initialState';
import { applyPrivateAnswer, privateHistory, privateMoment, privateSummary } from '../privateLife';
import { Difficulty, type GameState } from '../types';
import { useGameStore } from '../../store/gameStore';

const years = [2, 4, 7, 9, 11, 14];

// The current date on a newspaper has already advanced by one year.
function edition(turn: number, state: GameState = createInitialState()): GameState {
    return { ...state, meta: { ...state.meta, yearsInPower: turn, currentYear: 2024 + turn } };
}

test('reading or skipping a phone call is inert, including on a save without a campaign', () => {
    for (let turn = 0; turn <= 25; turn++) {
        const state = edition(turn);
        const before = JSON.stringify(state);
        const note = privateMoment(state);
        expect(!!note).toBe(years.includes(turn));
        if (note) expect(note.choices).toHaveLength(2);
        expect(privateHistory(state)).toEqual([]);
        expect(privateSummary(state)).toBeNull();
        expect(JSON.stringify(state)).toBe(before);
    }
});

test('costs apply once, keep public support in sync, and never edit votes or recorded annual metrics', () => {
    const s = edition(4, initializeCampaign(createInitialState(), 'mandate'));
    s.elections.push({year: 2023, won: true, margin: 4, score: 54, opponentStrength: 46, fraudUsed: false});
    const before = JSON.stringify(s);
    const prompt = privateMoment(s)!;
    expect(applyPrivateAnswer(s, prompt.id, 'bogus')).toBe(s);
    const answered = applyPrivateAnswer(s, prompt.id, 'shop');
    expect(answered.political.stability).toBe(s.political.stability + 2);
    expect(answered.political.corruption).toBe(s.political.corruption + 3);
    expect(answered.public.support).toBe(answered.political.publicSupport);
    expect(answered.meta).toEqual(s.meta);
    expect(answered.history).toEqual(s.history);
    expect(answered.campaign).toEqual(s.campaign);
    expect(answered.eventHistory).toEqual(s.eventHistory);
    expect(answered.elections).toEqual(s.elections);
    expect(JSON.stringify(s)).toBe(before);
    const resumed = JSON.parse(JSON.stringify(answered));
    expect(privateMoment(resumed)?.reply).toBe(privateHistory(answered)[0].reply);
    expect(applyPrivateAnswer(resumed, prompt.id, 'bids')).toBe(resumed);
    const later = edition(7, resumed);
    expect(applyPrivateAnswer(later, prompt.id, 'publish')).toBe(later);
    const otherRun = { ...s, meta: { ...s.meta, saveId: s.meta.saveId + '-new' } };
    expect(applyPrivateAnswer(otherRun, prompt.id, 'shop')).toBe(otherRun);
});

test('the story adapts to the award, the newspaper response and Orhan’s loyalty', () => {
    function branches(turn: number, privateAnswers: GameState['privateAnswers']) {
        return privateMoment({ ...edition(turn), privateAnswers })!;
    }
    const awarded = branches(7, {4: 'shop'});
    const bids = branches(7, {4: 'bids'});
    expect(awarded.text).not.toBe(bids.text);
    expect(awarded.choices[0].label).not.toBe(bids.choices[0].label);
    const loyal = branches(14, {4: 'shop', 7: 'wait', 9: 'shield'});
    const distant = branches(14, {4: 'shop', 7: 'publish', 9: 'stepBack'});
    expect(loyal.text).toContain('sızdı');
    expect(distant.text).toContain('açıkladığı');
    expect(loyal.choices[0].id).toBe('together');
    expect(distant.choices[0].id).toBe('solo');
    expect(branches(14, {11: 'family'}).choices[1].id).toBe('sister');
    expect(branches(14, {11: 'invite'}).choices[0].id).toBe('together');
});

test('preview respects stat caps and a stale action cannot jump between two branches of the same save', () => {
    const first = edition(2);
    first.political.publicSupport = 99;
    const note = privateMoment(first)!;
    expect(note.choices[0].hint).toContain('Destek +1');
    const one = edition(4, applyPrivateAnswer(first, note.id, 'photo'));
    const two = edition(4, applyPrivateAnswer(first, note.id, 'quiet'));
    expect(one.political.publicSupport).toBe(100);
    expect(applyPrivateAnswer(two, privateMoment(one)!.id, 'shop')).toBe(two);
});

test('every combination of two replies or skipping keeps a consistent chronological transcript', () => {
    let completed = 0;
    function visit(state: GameState, index: number) {
        if (index === years.length) {
            const entries = privateHistory(state);
            const closed = { ...state, meta: { ...state.meta, gameOver: true, currentYear: state.meta.currentYear - 1 } };
            expect(privateMoment(closed)).toBeNull();
            expect(privateHistory(closed)).toEqual(entries);
            expect(!!privateSummary(closed)).toBe(entries.length > 0);
            completed++;
            return;
        }
        const current = edition(years[index], state);
        const moment = privateMoment(current)!;
        const entries = privateHistory(current);
        visit(current, index + 1);
        for (const option of moment.choices) {
            const next = applyPrivateAnswer(current, moment.id, option.id);
            const reply = privateMoment(next)?.reply;
            expect(!!reply).toBe(true);
            expect(privateHistory(next)).toEqual([
                ...entries,
                { year: current.meta.currentYear - 1, who: moment.who, choice: option.label, reply },
            ]);
            visit(next, index + 1);
        }
    }
    visit(createInitialState(), 0);
    expect(completed).toBe(729);
});

test('the store accepts one reply on that newspaper only and preserves the previous turn', () => {
    const get = useGameStore.getState;
    get().startNewGame(Difficulty.Easy);
    get().makeDecision(0);
    get().continueTurn();
    get().makeDecision(0);
    expect(get().phase).toBe('result');
    const before = get().turnResult!.previousState;
    const note = privateMoment(get().gameState!)!;
    get().answerPrivate(note.id, 'photo');
    const answered = get().gameState!;
    expect(get().turnResult!.state).toBe(answered);
    expect(get().turnResult!.previousState).toBe(before);
    expect(privateHistory(answered)).toHaveLength(1);
    get().answerPrivate(note.id, 'quiet');
    expect(get().gameState).toBe(answered);
    get().continueTurn();
    const next = get().gameState!;
    get().answerPrivate(note.id, 'quiet');
    expect(get().gameState).toBe(next);
    expect(privateHistory(next)).toEqual(privateHistory(answered));
    get().resetGame();
});

test('the store rejects a late tap after skipping even though the next decision has the same date', () => {
    const get = useGameStore.getState;
    get().startNewGame(Difficulty.Easy);
    get().makeDecision(0);
    get().continueTurn();
    get().makeDecision(0);
    const note = privateMoment(get().gameState!)!;
    get().continueTurn();
    const next = get().gameState!;
    expect(get().phase).toBe('event');
    get().answerPrivate(note.id, 'photo');
    expect(get().gameState).toBe(next);
    expect(privateHistory(next)).toEqual([]);
    get().resetGame();
});

test.each<[string | undefined, number]>([['photo', -3], ['quiet', 3], [undefined, 1]])(
    'the poster contract remembers opening day (%s) and previews the real cost',
    (opening, delta) => {
        const state = edition(4);
        if (opening) state.privateAnswers = { 2: opening };
        const moment = privateMoment(state)!;
        const offer = moment.choices.find(choice => choice.id === 'shop')!;
        expect(offer.hint).toContain('Destek ' + (delta > 0 ? '+' : '') + delta);
        const next = applyPrivateAnswer(state, moment.id, offer.id);
        expect(next.political.publicSupport).toBe(state.political.publicSupport + delta);
        expect(next.political.stability).toBe(state.political.stability + 2);
        expect(next.political.corruption).toBe(state.political.corruption + 3);
        expect(privateHistory(next).slice(-1)[0]?.reply).toBe(privateMoment(next)?.reply);
        expect(applyPrivateAnswer(state, moment.id, 'bids').political.publicSupport).toBe(state.political.publicSupport);
    }
);
