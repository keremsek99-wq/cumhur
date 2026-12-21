import { followUps } from '../../events/followUps';
import { applyMeeting } from '../backstage';
import { type CampaignId, initializeCampaign, recordDecision } from '../campaign';
import { createInitialState } from '../initialState';
import { latestRivalReply, rivalReply } from '../rivalReply';
import { continuationEvent } from '../secondTerm';
import type { GameState } from '../types';

const start = 2040; // Calendar year of the return card, not a fixed game start.

function setup(id: CampaignId = 'mandate', outcome: 'kept' | 'broken' = 'kept') {
    const state = initializeCampaign(createInitialState(), id);
    state.campaign!.outcome = outcome;
    state.meta.currentYear = start;
    state.meta.yearsInPower = 6;
    state.meta.termNumber = 2;
    state.meta.nextElectionYear = start + 3;
    const card = followUps.find(event => event.id === `return_${id}_${outcome}`)!;
    return advance(recordDecision(state, card, card.choices[0]));
}

function advance(state: GameState) {
    const meta = { ...state.meta };
    if (meta.currentYear === meta.nextElectionYear) {
        meta.nextElectionYear += 5;
        meta.termNumber++;
    }
    const years = meta.yearsInPower === 11 ? 3 : 1;
    meta.currentYear += years;
    meta.yearsInPower += years;
    return { ...state, meta };
}

function play(state: GameState, ...ids: string[]) {
    return ids.reduce((current, id) => {
        const event = continuationEvent(current)!;
        const choice = event.choices.find(option => option.id === id)!;
        return advance(recordDecision(current, event, choice));
    }, state);
}

afterEach(() => { jest.restoreAllMocks(); });

describe.each(['mandate', 'blackout', 'press'] as CampaignId[])('%s replies', id => {
    test('every offered choice has its own line and keeps the recorded label on election night', () => {
        function visit(state: GameState) {
            const event = continuationEvent(state)!;
            const year = state.meta.currentYear;
            const quotes = new Set<string>();
            for (const choice of event.choices) {
                const decided = recordDecision(state, event, choice);
                const reply = rivalReply(decided, year)!;
                expect(reply.choice).toBe(choice.label);
                expect(reply.year).toBe(year);
                expect(reply.quote.length).toBeGreaterThan(0);
                quotes.add(reply.quote);
                const next = advance(decided);
                expect(latestRivalReply(next)).toEqual(reply);
                expect(rivalReply(next, next.meta.currentYear)).toBeNull();
                if (year < start + 8) visit(next);
            }
            expect(quotes.size).toBe(event.choices.length);
        }
        visit(setup(id, 'kept'));
        visit(setup(id, 'broken'));
    });

    test('the same decision remembers who bore the cost in the previous year', () => {
        const a = play(setup(id), 'voice', 'voice');
        const b = play(setup(id), 'scale', 'voice');
        expect(latestRivalReply(a)!.quote === latestRivalReply(b)!.quote).toBe(false);
    });

    test('earned debate responses match the specific outcome in each election', () => {
        const details = {
            mandate: [['bilet', 'taksi'], ['ortağı', 'Şoförü'], ['bütçemi', 'otobüs']],
            blackout: [['motorun', 'deponun'], ['kardeşinin', 'sokağını'], ['kırk dakika', 'ek ücreti']],
            press: [['makbuzu', 'kopya'], ['Sayman', 'arşive'], ['ihale', 'eksik eki']],
        }[id];
        const people = ['Ece', 'Orhan', 'Nehir'] as const;
        const quotes = new Set<string>();
        for (const person of people) {
            const choice = 'backstage_' + person;
            const ten = play(applyMeeting(setup(id), person), 'voice', 'scale', choice);
            const fifteen = play(applyMeeting(ten, person), 'council', 'stay', choice);
            for (const state of [ten, fifteen]) {
                const rows = state.campaign!.journal;
                const last = rows[rows.length - 1];
                const reply = rivalReply(state, last.year)!;
                const detail = details[people.indexOf(person)][state === ten ? 0 : 1];
                expect(reply.quote.includes(detail)).toBe(true);
                expect(reply.choice).toBe(last.choice);
                quotes.add(reply.quote);
            }
        }
        expect(quotes.size).toBe(6);
    });
});

test('the original pledge and the twelfth-year outcome still matter after two ordinary years', () => {
    const kept = play(setup(), 'voice');
    const broken = play(setup('mandate', 'broken'), 'voice');
    expect(latestRivalReply(kept)!.quote === latestRivalReply(broken)!.quote).toBe(false);
    const eleven = play(kept, 'voice', 'mic', 'council');
    const quotes = new Set<string>();
    for (const verdict of ['stay', 'expand']) {
        const state = play(eleven, verdict);
        const rows = state.campaign!.journal;
        const last = latestRivalReply(state);
        for (const year of [start + 6, start + 7]) {
            rows.push({ ...rows[0], year, eventId: 'ordinary', choiceId: 'voice' });
            expect(rivalReply(state, year)).toBeNull();
        }
        expect(latestRivalReply(state)).toEqual(last);
        quotes.add(latestRivalReply(play(state, 'local'))!.quote);
    }
    expect(quotes.size).toBe(2);
});

test('later decisions and reloading do not rewrite history, mutate state or draw random numbers', () => {
    const original = play(setup('press', 'broken'), 'scale');
    const first = latestRivalReply(original);
    const end = play(original, 'voice', 'live', 'office', 'expand', 'local');
    end.meta.gameOver = true;
    end.meta.currentYear--;
    const snapshot = JSON.stringify(end);
    const random = jest.spyOn(Math, 'random');
    expect(rivalReply(end, start + 1)).toEqual(first);
    expect(latestRivalReply(JSON.parse(snapshot))).toEqual(rivalReply(end, start + 8));
    expect(JSON.stringify(end)).toBe(snapshot);
    expect(random).not.toHaveBeenCalled();
});

test('missing, future, unrelated and misdated entries do not fabricate reactions', () => {
    expect(latestRivalReply(createInitialState())).toBeNull();
    expect(latestRivalReply(setup())).toBeNull();
    const state = play(setup(), 'voice', 'scale', 'spot');
    const first = rivalReply(state, start + 1);
    const rows = state.campaign!.journal;
    state.meta.currentYear = start + 1;
    expect(latestRivalReply(state)).toEqual(first);
    expect(rivalReply(state, start + 3)).toBeNull();
    state.meta.currentYear = start + 4;
    rows[2].eventId = 'voice_press_9';
    expect(latestRivalReply(state)).toEqual(first);
    rows[2].eventId = 'voice_mandate_9';
    rows[2].year = start + 4;
    expect(rivalReply(state, start + 3)).toBeNull();
    rows[2].year = start + 2;
    rows[2].choiceId = 'backstage_Ece';
    expect(latestRivalReply(state)).toEqual(first);
    rows[2].choiceId = 'constructor';
    expect(rivalReply(state, start + 2)).toBeNull();
    rows[2].choiceId = 'voice';
    rows[2].choice = '';
    expect(rivalReply(state, start + 2)).toBeNull();
    rows.shift();
    expect(latestRivalReply(state)).toBeNull();
});
