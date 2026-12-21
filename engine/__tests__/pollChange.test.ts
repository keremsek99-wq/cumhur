import { calcElectionScore, pollChange } from '../electionEngine';
import { createInitialState } from '../initialState';
import { EventCategory } from '../types';

afterEach(() => { jest.restoreAllMocks(); });

test('opposing changes survive a flat poll, strongest first in vote points', () => {
    const before = createInitialState();
    const after = structuredClone(before);
    after.political.publicSupport += 10;
    after.economy.unemployment = 20;
    after.political.stability -= 20;
    after.political.mediaControl += 5;

    expect(pollChange(before, after)).toEqual({
        before: 53.2, after: 53.2, delta: 0,
        factors: [
            { label: 'Halk desteği', delta: 5 },
            { label: 'Ekonomi', delta: -4.5 },
            { label: 'İstikrar', delta: -1 },
            { label: 'Medya kontrolü', delta: 0.5 },
        ],
    });
});

test('old scandals and protests falling out of the election window remove real penalties', () => {
    const before = createInitialState();
    before.political.corruption = 60;
    for (const category of [EventCategory.CorruptionScandal, EventCategory.PublicProtest]) {
        before.eventHistory.push({
            year: before.meta.currentYear, eventId: category, title: category, category,
            severity: 1, chosenOption: 'a', chosenLabel: 'a',
        });
    }
    const after = structuredClone(before);
    after.meta.currentYear += 5;
    expect(pollChange(before, after)).toEqual({
        before: 49.3, after: 52.8, delta: 3.5,
        factors: [
            { label: 'Yolsuzluk', delta: 3 },
            { label: 'İstikrar', delta: 0.5 },
        ],
    });
});

test('the year-eight challenger reduces the same projection used on the ballot', () => {
    const before = createInitialState();
    before.meta.currentYear += 6;
    before.meta.nextElectionYear = before.meta.currentYear + 3;
    before.campaign = {
        id: 'mandate', outcome: 'kept', progress: 1000,
        journal: [{
            year: before.meta.currentYear, eventId: 'return_mandate_kept', choiceId: 'municipal',
            title: 'Okul yolu', choice: 'Belediye', consequence: 'Çatı onarıldı.', delta: 0,
        }],
    };
    const after = structuredClone(before);
    after.meta.currentYear++;
    expect(pollChange(before, after)).toEqual({
        before: calcElectionScore(before), after: calcElectionScore(after), delta: -13,
        factors: [{ label: 'Rakip baskısı', delta: -13 }],
    });
});

test('half-tenths round symmetrically and sub-threshold changes have no label', () => {
    const before = createInitialState();
    const after = structuredClone(before);
    after.political.stability -= 1;
    after.political.publicSupport += 0.02;
    expect(pollChange(before, after)).toEqual({
        before: 53.2, after: 53.1, delta: -0.1, factors: [{ label: 'İstikrar', delta: -0.1 }],
    });
    expect(pollChange(after, before)).toEqual({
        before: 53.1, after: 53.2, delta: 0.1, factors: [{ label: 'İstikrar', delta: 0.1 }],
    });
});

test('the headline compares clamped scores without inventing a balancing factor', () => {
    const before = createInitialState();
    before.history.economyHistory = [];
    before.economy.score = 0;
    before.political.publicSupport = 0;
    before.political.stability = 0;
    before.political.mediaControl = 0;
    before.political.corruption = 100;
    before.public.pressFreedom = 100;
    const after = structuredClone(before);
    after.political.publicSupport += 2;
    expect(pollChange(before, after)).toEqual({
        before: 0, after: 0, delta: 0, factors: [{ label: 'Halk desteği', delta: 1 }],
    });
});

test('fraud capacity and contest odds are excluded, with no random draws or mutations', () => {
    const before = createInitialState();
    const after = structuredClone(before);
    after.hidden.electoralFraudCapacity = 100;
    after.political.militaryLoyalty = 100;
    const snapshot = structuredClone([before, after]);
    const random = jest.spyOn(Math, 'random');
    expect(pollChange(before, after)).toEqual({ before: 53.2, after: 53.2, delta: 0, factors: [] });
    expect(random).not.toHaveBeenCalled();
    expect([before, after]).toEqual(snapshot);
});
