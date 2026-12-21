import {
    CAMPAIGNS, campaignDelta, campaignEvent, initializeCampaign, openingChoices, recordDecision, sampleFollowUp,
} from '../campaign';
import type { CampaignId } from '../campaign';
import { applyDecision } from '../eventEngine';
import { executeTurnStart, finalizeTurnEnd } from '../gameLoop';
import { calcElectionScore } from '../electionEngine';
import { BALANCE } from '../balanceConfig';
import { createInitialState } from '../initialState';
import type { GameEvent, GameState } from '../types';
import { EVENT_POOL } from '../../events';

function start(id: CampaignId) {
    return initializeCampaign(createInitialState(), id);
}

function decide(state: GameState, index: number) {
    const event = campaignEvent(state)!;
    const choice = event.choices[index];
    return recordDecision(applyDecision(state, event, choice.id), event, choice);
}

// Advance just the calendar so random crises and the national economy cannot hide a bad route.
function nextYear(state: GameState): GameState {
    const meta = state.meta;
    return { ...state, meta: { ...meta, currentYear: meta.currentYear + 1, yearsInPower: meta.yearsInPower + 1 } };
}

describe.each(Object.keys(CAMPAIGNS) as CampaignId[])('%s • first term', id => {
    test('a default player can win or lose the election without extra cabinet actions', () => {
        const results = new Set<boolean>();
        const successfulStarts = new Set<string>();
        function simulate(input: GameState) {
            const { state } = executeTurnStart(input, []);
            const event = campaignEvent(state)!;
            event.choices.forEach((_, index) => {
                const s = decide(state, index);
                if (s.meta.currentYear === s.meta.nextElectionYear) {
                    const won = calcElectionScore(s) >= BALANCE.election.winThreshold;
                    results.add(won);
                    if (won && s.campaign?.outcome === 'kept') {
                        successfulStarts.add(s.campaign.journal[0].choiceId);
                    }
                } else {
                    simulate(finalizeTurnEnd(s).state);
                }
            });
        }
        simulate(start(id));
        expect(results.size).toBe(2);
        expect(successfulStarts.size).toBe(openingChoices(id).length);
    });

    test('each opening changes the next case, choices and stakes', () => {
        const state = start(id);
        expect(campaignEvent(state)?.choices).toEqual(openingChoices(id));
        const first = campaignEvent(nextYear(decide(state, 0)))!;
        const second = campaignEvent(nextYear(decide(state, 1)))!;
        expect(first.title).not.toBe(second.title);
        expect(first.choices.map(c => c.label)).not.toEqual(second.choices.map(c => c.label));
        expect(first.choices[0].immediateEffects).not.toEqual(second.choices[0].immediateEffects);
        expect(state.campaign?.journal).toHaveLength(0);
    });

    test('all routes reach the first ballot with a distinct, final promise verdict', () => {
        const outcomes = new Set<string>();
        const target = CAMPAIGNS[id].target;
        function walk(state: GameState) {
            const p = state.campaign!;
            const event = campaignEvent(state);
            if (p.journal.length === 5) {
                expect(event).toBeNull();
                expect(p.outcome).toBe(p.progress >= target ? 'kept' : 'broken');
                outcomes.add(p.journal[0].choiceId + '/' + p.outcome);
                return;
            }
            expect(p.outcome).toBe('active');
            expect(event).not.toBeNull();
            expect(new Set(event!.choices.map(c => c.id)).size).toBe(event!.choices.length);
            expect(event!.choices.length).toBeGreaterThanOrEqual(2);
            for (const choice of event!.choices) {
                const next = recordDecision(state, event!, choice);
                const after = next.campaign!;
                expect(after.journal).toHaveLength(p.journal.length + 1);
                expect(after.progress).toBe(p.progress + campaignDelta(choice));
                expect(after.journal[p.journal.length].consequence).not.toBe(choice.description);
                expect(choice.description.length).toBeLessThanOrEqual(65);
                if (state.meta.currentYear === state.meta.nextElectionYear) {
                    expect(after.outcome).not.toBe('active');
                }
                walk(nextYear(next));
            }
        }
        walk(start(id));
        for (const choice of openingChoices(id)) {
            expect(outcomes.has(choice.id + '/kept')).toBe(true);
            expect(outcomes.has(choice.id + '/broken')).toBe(true);
        }
    });

    test('persisting a pending choice preserves the exact result and disallows double credit', () => {
        const state = start(id);
        const event: GameEvent = JSON.parse(JSON.stringify(campaignEvent(state)));
        const option = event.choices[0];
        const decided = recordDecision(state, event, option);
        expect(recordDecision(decided, event, option)).toBe(decided);
        expect(campaignEvent(decided)).toBeNull();
        expect(recordDecision(state, event, { ...option, id: 'missing' })).toBe(state);
        const loaded = JSON.parse(JSON.stringify(nextYear(decided)));
        expect(campaignEvent(loaded)).toEqual(campaignEvent(nextYear(decided)));
    });

    test('promise changes ballot-year support, and later decisions only extend the journal', () => {
        let s = start(id);
        for (let year = 0; year < 4; year++) s = nextYear(decide(s, 0));
        const target = CAMPAIGNS[id].target;
        const delta = campaignDelta(campaignEvent(s)!.choices[0]);
        const withProgress = (progress: number) => ({ ...s, campaign: { ...s.campaign!, progress } });
        const kept = withProgress(target - delta);
        const missed = withProgress(target - delta - 1);
        expect(campaignEvent(kept)!.choices[0].immediateEffects.publicSupport)
            .toBeGreaterThan(campaignEvent(missed)!.choices[0].immediateEffects.publicSupport);
        const after = nextYear(decide(kept, 0));
        const usual = { ...campaignEvent(start(id))!, id: 'ordinary' };
        const later = recordDecision(after, usual, usual.choices[0]);
        expect(later.campaign?.outcome).toBe('kept');
        expect(later.campaign?.progress).toBe(target);
        expect(later.campaign?.journal).toHaveLength(6);
        expect(campaignEvent(later)).toBeNull();
    });
});

test('pre-campaign saves continue in the ordinary event pool', () => {
    const previous = createInitialState();
    const event = campaignEvent(start('mandate'))!;
    expect(campaignEvent(previous)).toBeNull();
    expect(recordDecision(previous, event, event.choices[0])).toBe(previous);
});

test('every choice in the regular pool has its own consequence after the election', () => {
    let state = start('mandate');
    for (let year = 0; year < 5; year++) state = nextYear(decide(state, 0));
    const seen = new Set<string>();
    for (const event of EVENT_POOL) {
        for (const choice of event.choices) {
            const journal = recordDecision(state, event, choice).campaign!.journal;
            const { consequence, delta } = journal[5];
            expect(delta).toBe(0);
            expect(consequence.length).toBeGreaterThan(0);
            expect(consequence).not.toBe(choice.description);
            expect(seen.has(consequence)).toBe(false);
            seen.add(consequence);
        }
    }
});

test('all four preview paths match the real second year without modifying existing progress', () => {
    for (const id of ['blackout','press'] as const) {
        const active = start(id);
        const before = JSON.stringify(active);
        expect(sampleFollowUp(id,'invalid')).toBeNull();
        const branches = new Set<string>();
        for (const [index, choice] of openingChoices(id).entries()) {
            const sample = sampleFollowUp(id,choice.id)!;
            const next = campaignEvent(nextYear(decide(active,index)))!;
            expect(sample.title).toBe(next.title);
            expect(sample.description).toBe(next.description);
            expect(sample.choices).toEqual(next.choices);
            branches.add(sample.title);
        }
        expect(branches.size).toBe(2);
        expect(JSON.stringify(active)).toBe(before);
    }
});
