import * as story from '../campaign';
import type { CampaignId } from '../campaign';
import { executeTurnStart, finalizeTurnEnd } from '../gameLoop';
import { createInitialState } from '../initialState';
import { choiceGuide, mandateGuide } from '../mandateGuide';
import type { GameState } from '../types';

afterEach(() => { jest.restoreAllMocks(); });

function start(id: CampaignId): GameState {
    return story.initializeCampaign(createInitialState(), id);
}

function follow(state: GameState, ...ids: string[]): GameState {
    for (const id of ids) {
        const card = story.campaignEvent(state)!;
        const choice = card.choices.find(c => c.id === id)!;
        state = story.recordDecision(state, card, choice);
        const meta = state.meta;
        state = { ...state, meta: {
            ...meta, currentYear: meta.currentYear + 1, yearsInPower: meta.yearsInPower + 1,
        } };
    }
    return state;
}

describe.each(Object.keys(story.CAMPAIGNS) as CampaignId[])('%s guide', id => {
    test('matches every reachable final result, without mutating the game or rolling dice', () => {
        const state = start(id);
        const snapshot = JSON.stringify(state);
        const target = story.CAMPAIGNS[id].target;
        const rng = jest.spyOn(Math, 'random');
        function visit(s: GameState): number[] {
            const p = s.campaign!;
            const guide = mandateGuide(s);
            if (p.outcome !== 'active') {
                expect(guide).toBeNull();
                return [p.progress];
            }
            const card = story.campaignEvent(s)!;
            const totals: number[] = [];
            for (const choice of card.choices) {
                const next = follow(s, choice.id);
                const outcomes = visit(next);
                expect(choiceGuide(s, choice)).toEqual({
                    total: next.campaign!.progress,
                    closes: outcomes.every(v => v < target),
                    secures: outcomes.every(v => v >= target),
                });
                totals.push(...outcomes);
            }
            const successes = totals.filter(v => v >= target).length;
            expect(guide!.remaining).toBe(Math.max(0, target - p.progress));
            expect(guide!.left).toBe(s.meta.nextElectionYear - s.meta.currentYear + 1);
            expect(guide!.maxReachable).toBe(Math.max(...totals));
            expect(guide!.status).toBe(!successes ? 'lost' : successes === totals.length ? 'kept' : 'possible');
            expect(guide!.advice.length).toBeGreaterThan(0);
            return totals;
        }
        expect(visit(state).length).toBeGreaterThan(0);
        expect(JSON.stringify(state)).toBe(snapshot);
        expect(rng).not.toHaveBeenCalled();
    });
});

test('only reachable chapters contribute to the ceiling', () => {
    const s = follow(start('blackout'), 'clinic');
    // The crew unlocks four connections. The discount grants three more now,
    // but the best offer in its next chapter connects only three districts.
    expect(mandateGuide(follow(s, 'crew'))!.maxReachable).toBe(15);
    expect(mandateGuide(follow(s, 'discount'))!.maxReachable).toBe(17);
});

test('the annual result and the following decision agree about a missed target', () => {
    const s = follow(start('mandate'), 'flats', 'bus');
    const event = story.campaignEvent(s)!;
    const sell = event.choices.find(c => c.id === 'sell')!;
    expect(choiceGuide(s, sell)).toEqual({ total: 300, closes: true, secures: false });
    const result = finalizeTurnEnd(story.recordDecision(s, event, sell)).state;
    const next = executeTurnStart(result, []).state;
    expect(mandateGuide(result)).toEqual(mandateGuide(next));
    expect(mandateGuide(result)).toMatchObject({ status: 'lost', maxReachable: 950, remaining: 700, left: 2 });
    expect(result.campaign!.outcome).toBe('active');
});

test('a saved card can reduce progress and remove a guarantee', () => {
    const s = follow(start('press'), 'full', 'court', 'visit', 'expert');
    expect(mandateGuide(s)!.status).toBe('kept');
    const savedChoice = { ...story.campaignEvent(s)!.choices[0], pledgeDelta: -1 };
    expect(choiceGuide(s, savedChoice)).toEqual({ total: 9, closes: true, secures: false });
});

test('reaching the target is not a guarantee if a future chapter can undo progress', () => {
    const s = follow(start('press'), 'full', 'court', 'visit');
    const expert = story.campaignEvent(s)!.choices.find(c => c.id === 'expert')!;
    const realCard = story.campaignEvent;
    jest.spyOn(story, 'campaignEvent').mockImplementation(input => {
        const event = realCard(input);
        if (!event || input.meta.yearsInPower !== 4) return event;
        return { ...event, choices: event.choices.map(c =>
            c.id === 'seal' ? { ...c, pledgeDelta: -1 } : c
        ) };
    });
    expect(choiceGuide(s, expert)).toEqual({ total: 10, closes: false, secures: false });
    expect(mandateGuide(follow(s, 'expert'))).toMatchObject({ status: 'possible', remaining: 0, left: 1 });
});

test('invalid choices, legacy runs, completed campaigns and game over have no forecast', () => {
    const s = start('mandate');
    const card = story.campaignEvent(s)!;
    const choice = card.choices[0];
    expect(choiceGuide(s, { ...choice, id: 'wrong' })).toBeNull();
    for (const inactive of [
        createInitialState(),
        { ...s, meta: { ...s.meta, gameOver: true } },
        follow(s, 'guarantee', 'fast', 'cooperative', 'union', 'fund'),
        story.recordDecision(s, card, choice), // waiting for the year to close
    ]) {
        expect(mandateGuide(inactive)).toBeNull();
        expect(choiceGuide(inactive, choice)).toBeNull();
    }
});
