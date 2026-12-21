import { awards, contacts } from '../legacy';
import { followUps } from '../../events/followUps';
import {
    applyMeeting, backstage, backstageChoice, meetingDetail, offerCondition, validBackstage,
    type BackstagePerson, type BackstageRecord,
} from '../backstage';
import { initializeCampaign, recordDecision, type CampaignId } from '../campaign';
import { applyDecision, previewDecision, selectEvent } from '../eventEngine';
import { createInitialState } from '../initialState';
import { continuationEvent, secondTerm } from '../secondTerm';
import type { GameState } from '../types';

function setup(id: CampaignId = 'mandate', kept = true) {
    const state = initializeCampaign(createInitialState(), id);
    state.campaign!.outcome = kept ? 'kept' : 'broken';
    // Different calendar origin to catch hardcoded dates in history and gating.
    state.meta.currentYear = 2045;
    state.meta.nextElectionYear = 2049;
    state.meta.yearsInPower = 5;
    state.meta.termNumber = 2;
    return state;
}

// Play the real national story, bypassing unrelated simulation and election RNG.
function advance(state: GameState, turn: number, vote?: string) {
    let s = structuredClone(state);
    while (s.meta.yearsInPower + 1 < turn) {
        const n = s.meta.yearsInPower + 1;
        if ((n >= 7 && n <= 12) || n === 15) {
            const event = selectEvent(s, followUps)!;
            const c = vote && (n === 10 || n === 15)
                ? event.choices.find(choice => choice.id === vote)! : event.choices[0];
            s = recordDecision(applyDecision(s, event, c.id), event, c);
        }
        if (s.meta.currentYear === s.meta.nextElectionYear) {
            s.meta.termNumber++;
            s.meta.nextElectionYear += 5;
        }
        s.meta.currentYear++;
        s.meta.yearsInPower++;
        s.actionPoints.current = s.actionPoints.max;
    }
    return s;
}

test('meetings cost one action once in each eligible window and do not change live metrics', () => {
    const initial = setup();
    for (let turn = 6; turn <= 16; turn++) {
        const s = advance(initial, turn);
        const panel = backstage(s);
        if (![6, 7, 8, 9, 11, 12, 13, 14].includes(turn)) {
            expect(panel).toBeNull();
            expect(applyMeeting(s, 'Nehir')).toBe(s);
            continue;
        }
        expect(panel?.canMeet).toBe(true);
        expect(panel?.until).toBe(s.meta.nextElectionYear);
        expect(panel?.options.map(o => o.person)).toEqual(['Ece', 'Orhan', 'Nehir']);
        const snapshot = structuredClone(s);
        const after = applyMeeting(s, 'Orhan');
        const record = { year: s.meta.currentYear, term: s.meta.termNumber, person: 'Orhan' };
        expect(s).toEqual(snapshot);
        expect(after).toEqual({ ...s, actionPoints: { ...s.actionPoints, current: s.actionPoints.current - 1 }, backstage: [record] });
        expect(backstage(after)?.record).toEqual(record);
        expect(backstage(after)?.options).toEqual(panel?.options);
        expect(backstage(after)?.canMeet).toBe(false);
        expect(applyMeeting(after, 'Ece')).toBe(after);
        expect(validBackstage(after)).toBe(true);
    }
});

test('no AP, stale term, unknown speaker, missing campaign and interrupted old arcs never charge', () => {
    const s = setup();
    s.actionPoints.current = 0;
    expect(backstage(s)?.canMeet).toBe(false);
    expect(applyMeeting(s, 'Ece')).toBe(s);
    s.actionPoints.current = 1;
    expect(applyMeeting(s, 'Ece').actionPoints.current).toBe(0);
    expect(applyMeeting(s, 'Selin' as BackstagePerson)).toBe(s);
    for (const change of [{ termNumber: 1 }, { termNumber: 3 }, { gameOver: true }, { nextElectionYear: 2050 }]) {
        const invalid = { ...s, meta: { ...s.meta, ...change } };
        expect(backstage(invalid)).toBeNull();
        expect(applyMeeting(invalid, 'Ece')).toBe(invalid);
    }
    expect(backstage(createInitialState())).toBeNull();
    expect(backstage({ ...s, campaign: undefined })).toBeNull();
    expect(backstage({ ...s, campaign: { ...s.campaign!, outcome: 'active' } })).toBeNull();
    for (const missing of [7, 8, 9, 10, 11, 12]) {
        const legacy = advance(s, missing === 9 ? 11 : missing + 1);
        const old = legacy.campaign!.journal.find(r => r.year === 2039 + missing)!;
        old.eventId = 'old_unrelated_card';
        expect(validBackstage(legacy)).toBe(true);
        expect(backstage(legacy)).toBeNull();
        expect(applyMeeting(legacy, 'Orhan')).toBe(legacy);
    }
});

for (const id of ['mandate', 'blackout', 'press'] as const) {
    test(id + ' offers exactly one earned option, preserves the original debate and charges a genuine price', () => {
        const labels = new Set<string>();
        for (const kept of [true, false]) for (const term of [2, 3] as const) {
            const start = advance(setup(id, kept), term === 2 ? 7 : 11);
            const debate = advance(start, term * 5);
            const original = continuationEvent(debate)!;
            expect(backstageChoice(debate, term)).toBeNull();
            for (const option of backstage(start)!.options) {
                labels.add(option.unlock);
                const met = applyMeeting(start, option.person);
                const night = advance(met, term * 5);
                const event = continuationEvent(night)!;
                expect(event.choices.slice(0, -1)).toEqual(original.choices);
                const extra = event.choices[event.choices.length - 1];
                expect(extra).toEqual(backstageChoice(night, term));
                expect(extra.id).toBe('backstage_' + option.person);
                expect(extra.label).toBe(option.unlock);
                expect(extra.description).toBe(option.trade);
                expect(extra.consequence).toContain(' ');
                expect(extra.hiddenEffects).toEqual([]);
                expect(continuationEvent(JSON.parse(JSON.stringify(night)))).toEqual(event);
                const deltas = Object.entries(previewDecision(night, event, extra.id))
                    .map(([key, value]) => key === 'corruption' ? -value : value);
                expect(deltas.some(n => n > 0)).toBe(true);
                expect(deltas.some(n => n < 0)).toBe(true);
                const after = advance(night, term * 5 + 1, extra.id);
                expect(validBackstage(after)).toBe(true);
                expect(secondTerm(after.campaign)?.trust).toBe(secondTerm(debate.campaign)?.trust);
                expect(after.campaign?.outcome).toBe(start.campaign?.outcome);
                expect(after.campaign?.journal.slice(-1)[0].consequence).toBe(extra.consequence);
                expect(validBackstage(advance(night, term * 5 + 1))).toBe(true);
            }
        }
        expect(labels.size).toBe(6);
    });
}

test('past pitches use only messages available that year, while the debate reflects later answers', () => {
    const s = setup();
    s.privateAnswers = { 4: 'shop' };
    const initial = backstage(s)!.options[0];
    expect(initial.pitch).toContain('Avans');
    const met = applyMeeting(s, 'Ece');
    const waiting = advance(met, 9);
    waiting.privateAnswers = { 4: 'shop', 7: 'wait' };
    expect(backstage(waiting)?.options[0]).toEqual(initial);
    expect(applyMeeting(waiting, 'Nehir')).toBe(waiting);
    expect(backstageChoice(advance(waiting, 10), 2)?.consequence).toContain('sessizliğini');
    const next = advance(waiting, 12, 'backstage_Ece');
    next.privateAnswers = { ...waiting.privateAnswers, 9: 'stepBack', 11: 'invite' };
    const second = backstage(next)!.options[1];
    expect(second.pitch).toContain('sofrada');
    const rematch = advance(applyMeeting(next, 'Orhan'), 15);
    rematch.privateAnswers = { ...next.privateAnswers, 14: 'together' };
    expect(backstageChoice(rematch, 3)?.consequence).toContain('yanındaydı');
    expect(rematch.backstage).toHaveLength(2);
    const finished = advance(rematch, 16, 'backstage_Orhan');
    finished.meta.currentYear--;
    finished.meta.gameOver = true;
    expect(validBackstage(finished)).toBe(true);
    expect(finished.backstage!.map(r => meetingDetail(finished, r))).toEqual([initial, second]);
});

test('a meeting cannot buy trust or a microphone after ignoring both appeals', () => {
    let s = advance(applyMeeting(setup('blackout', false), 'Nehir'), 8);
    for (const turn of [8, 9]) {
        const event = continuationEvent(s)!;
        const c = event.choices.find(choice => choice.id === 'scale')!;
        s = recordDecision(applyDecision(s, event, c.id), event, c);
        s.meta.currentYear++;
        s.meta.yearsInPower = turn;
    }
    expect(secondTerm(s.campaign)?.trust).toBe(0);
    expect(continuationEvent(s)?.choices.map(c => c.id)).toEqual(['live', 'spot', 'backstage_Nehir']);
    const after = advance(s, 11, 'backstage_Nehir');
    expect(secondTerm(after.campaign)?.trust).toBe(0);
});

test('invalid or unearned records and mismatched debate ids are rejected in either history', () => {
    const s = setup();
    const ok: BackstageRecord = { term: 2, person: 'Orhan', year: s.meta.currentYear };
    for (const invalid of [null, {}, [null], [ok, ok], [{ ...ok, year: 2044 }], [{ ...ok, year: 2046 }],
        [{ ...ok, year: 2044.5 }], [{ ...ok, person: 'Selin' }], [{ ...ok, term: 3 }], [{ ...ok, term: '2' }]]) {
        const bad = { ...s, backstage: invalid as BackstageRecord[] };
        expect(validBackstage(bad)).toBe(false);
        expect(backstageChoice(bad, 2)).toBeNull();
    }
    const won = advance(applyMeeting(s, 'Orhan'), 11, 'backstage_Orhan');
    expect(validBackstage(won)).toBe(true);
    expect(validBackstage({ ...won, backstage: undefined })).toBe(false);
    expect(validBackstage({ ...won, backstage: [{ ...ok, year: 2049 }] })).toBe(false);
    const both = applyMeeting(won, 'Ece');
    expect(validBackstage({ ...both, backstage: [...both.backstage!].reverse() })).toBe(false);
    won.campaign!.journal.slice(-1)[0].choiceId = 'backstage_Ece';
    expect(validBackstage(won)).toBe(false);
    won.campaign!.journal.slice(-1)[0].choiceId = 'backstage_Orhan';
    won.eventHistory.slice(-1)[0].eventId = 'voice_blackout_10';
    expect(validBackstage(won)).toBe(false);
});

test('a portrait requires the matching on-air choice, not a meeting or a normal reply', () => {
    const portraits = (s: GameState) => awards(s).filter(a => a.id.startsWith('air_')).map(a => a.id);
    for (const person of contacts) {
        const met = applyMeeting(setup(), person.person);
        expect(portraits(met)).toEqual([]);
        expect(portraits(advance(met, 11))).toEqual([]);
        const onAir = advance(met, 11, 'backstage_' + person.person);
        expect(portraits(onAir)).toEqual([person.id]);
        expect(portraits({ ...onAir, backstage: [] })).toEqual([]);
        const again = applyMeeting(onAir, 'Nehir');
        expect(portraits(advance(again,16,'backstage_Nehir'))).toEqual([...new Set([person.id, 'air_nehir'])]);
    }
});

test('cabinet moves on air use the rounded value shown now, even after reloading the same card', () => {
    for (const {person} of contacts) {
        for (const step of [10,15]) {
            const state = advance(applyMeeting(advance(setup(),step-1),person),step);
            state.political.publicSupport = 45;
            const setMeter = (value:number) => {
                if (person === 'Ece') state.economy.score = value;
                else if (person === 'Orhan') state.political.stability = value;
                else state.political.corruption = value;
            };
            const {threshold} = offerCondition(state,person);
            setMeter(threshold + (person === 'Orhan' ? 0.51 : -0.51));
            expect(offerCondition(state,person).active).toBe(false);
            const card = JSON.parse(JSON.stringify(continuationEvent(state)!));
            const answer = 'backstage_' + person;
            const baseline = previewDecision(state,card,answer).publicSupport ?? 0;
            setMeter(threshold + (person === 'Orhan' ? 0.49 : -0.49));
            expect(offerCondition(state,person).active).toBe(true);
            const preview = previewDecision(state,card,answer);
            expect(preview.publicSupport).toBeGreaterThan(baseline);
            const actual = applyDecision(state,card,answer);
            expect(actual.political.publicSupport - state.political.publicSupport).toBeCloseTo(preview.publicSupport);
            state.political.publicSupport = 100;
            expect(previewDecision(state,card,answer).publicSupport ?? 0).toBe(0);
        }
    }
});
