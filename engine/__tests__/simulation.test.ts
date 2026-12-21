import { EVENT_POOL } from '../../events';
import { calcRevolutionRisk, rollRevolutionAttempt } from '../riskEngine';
import { initializeCampaign } from '../campaign';
import { calcElectionScore, calcElectoralFraudBonus, runElection } from '../electionEngine';
import { attemptEscape, calcEscapeChance } from '../escapeEngine';
import { applyDecision, previewDecision, selectEvent } from '../eventEngine';
import { calcFinalScore, executeTurnEnd, executeTurnStart, finalizeTurnEnd, finishGame } from '../gameLoop';
import { calcAssassinationRisk, processHiddenEffectQueue } from '../hiddenEngine';
import { createInitialState } from '../initialState';
import { applyLetterReplyEffects, isStaleOffer } from '../letterEngine';
import { Difficulty, EndingType, EventCategory, LetterType } from '../types';

afterEach(() => { jest.restoreAllMocks(); });

test('no fallback bypasses year, election, or occurrence restrictions', () => {
    const state = createInitialState();
    const event = { ...EVENT_POOL[0], minYear: 2, maxOccurrences: 1 };
    const ballot = { ...event, id: 'ballot', minYear: 0, category: EventCategory.ElectionSeason };
    expect(selectEvent(state, [event, ballot])).toBeNull();
    state.meta.yearsInPower = 2;
    expect(selectEvent(state, [event, ballot])).toBe(event);
    const decided = applyDecision(state, event, event.choices[0].id);
    expect(selectEvent(decided, [event, ballot])).toBeNull();
    decided.meta.currentYear = state.meta.nextElectionYear;
    expect(selectEvent(decided, [event, ballot])).toBe(ballot);
});

test('a fresh card beats an already played one even if the latter category is more likely', () => {
    const first = EVENT_POOL[0];
    const decided = applyDecision(createInitialState(), first, first.choices[0].id);
    expect(selectEvent(decided, [first, EVENT_POOL[1]])).toBe(EVENT_POOL[1]);
    expect(applyDecision(decided, first, first.choices[1].id)).toBe(decided);
});

test('year seven revisits only the current storyline and remembers the verdict', () => {
    const callbacks = EVENT_POOL.filter(e => e.followUp);
    expect(selectEvent(createInitialState(), callbacks)).toBeNull();
    for (const campaign of ['mandate', 'blackout', 'press'] as const) {
        for (const outcome of ['kept', 'broken'] as const) {
            const state = initializeCampaign(createInitialState(), campaign);
            state.campaign!.outcome = outcome;
            state.meta.yearsInPower = 6;
            state.meta.currentYear += 6;
            const hook = selectEvent(state, EVENT_POOL)!;
            expect(hook.followUp).toEqual({ campaign, outcome, yearInOffice: 7 });
            expect(selectEvent(applyDecision(state, hook, hook.choices[0].id), callbacks)).toBeNull();
            state.meta.yearsInPower += 1;
            expect(selectEvent(state, callbacks)).toBeNull();
        }
    }
});

test('all card previews match the applied deltas and no preview consumes randomness', () => {
    const rng = jest.spyOn(Math, 'random');
    const state = createInitialState();
    state.political.publicSupport = 99;
    for (const event of EVENT_POOL) {
        for (const choice of event.choices) {
            const preview = previewDecision(state, event, choice.id);
            const next = applyDecision(state, event, choice.id);
            const before = { ...state.political, economy: state.economy.score };
            const after = { ...next.political, economy: next.economy.score };
            for (const field of Object.keys(before) as (keyof typeof before)[]) {
                expect(after[field] - before[field]).toBeCloseTo(preview[field] ?? 0);
                expect(after[field]).toBeGreaterThanOrEqual(0);
                expect(after[field]).toBeLessThanOrEqual(100);
            }
        }
    }
    expect(rng).not.toHaveBeenCalled();
});

test('hard mode scales down a corruption cut and amplifies a corruption increase', () => {
    const state = createInitialState(Difficulty.Hard);
    const easy = { ...state, meta: { ...state.meta, difficulty: Difficulty.Easy } };
    const sample = EVENT_POOL[0];
    for (const corruption of [-10, 10]) {
        const event = { ...sample, choices: [{ ...sample.choices[0], immediateEffects: { corruption } }] };
        const id = event.choices[0].id;
        expect(previewDecision(state, event, id).corruption)
            .toBeGreaterThan(previewDecision(easy, event, id).corruption);
    }
});

test('the clean ballot gets no passive fraud boost, and the risk matters only when chosen', () => {
    const state = createInitialState();
    const clean = calcElectionScore(state);
    state.hidden.electoralFraudCapacity = 50;
    expect(runElection(state).result.score).toBe(clean);
    const rng = jest.spyOn(Math, 'random').mockReturnValue(0.99);
    expect(runElection(state, true).result.score).toBeCloseTo(clean + calcElectoralFraudBonus(state));
    rng.mockReturnValue(0);
    const caught = runElection(state, true);
    expect(caught.result.fraudDiscovered).toBe(true);
    expect(caught.result.score).toBeCloseTo(clean - 25);
    expect(caught.canContest).toBe(false);
});

test('a close defeat ends a simulated run and counts the final year exactly once', () => {
    const state = createInitialState();
    state.meta.currentYear = state.meta.nextElectionYear;
    state.meta.yearsInPower = 4;
    state.political.publicSupport = 40;
    const end = executeTurnEnd(state);
    expect(end.electionResult!.score).toBeGreaterThanOrEqual(40);
    expect(end.ending).toBe(EndingType.PeacefulTransfer);
    expect(end.state.meta.yearsInPower).toBe(5);
    expect(end.state.history.supportHistory).toHaveLength(2);
    expect(finishGame(end.state, EndingType.Prison)).toBe(end.state);
    expect(executeTurnEnd(end.state).state).toBe(end.state);
    expect(executeTurnStart(end.state, EVENT_POOL).event).toBeNull();
});

test('a reform victory needs two full terms, and all grades remain on a 100 point scale', () => {
    const state = createInitialState();
    state.meta.termNumber = 2;
    state.meta.yearsInPower = 4;
    state.economy.score = 90;
    state.political.corruption = 10;
    state.political.stability = 80;
    expect(finalizeTurnEnd(state).gameOver).toBe(false);
    state.meta.yearsInPower = 9;
    expect(finalizeTurnEnd(state).ending).toBe(EndingType.TheReformer);
    state.meta.yearsInPower = 40;
    expect(calcFinalScore(state, EndingType.TheReformer)).toBeLessThanOrEqual(100);
    state.crisisLog.failedCoups = 50;
    expect(calcFinalScore(state, EndingType.MafiaState)).toBe(0);
});

test('overdue threats apply once, then fade independently of the structural risk', () => {
    const state = createInitialState();
    state.hiddenEffectQueue.push({
        id: 'late', metric: 'assassinationRisk', delta: 6, delay: 1,
        activateAtYear: state.meta.currentYear - 1, reason: 'Misilleme', sourceEventId: 'test',
    });
    const applied = processHiddenEffectQueue(state);
    expect(calcAssassinationRisk(applied)).toBeGreaterThan(0);
    expect(processHiddenEffectQueue(applied).hidden.assassinationRisk).toBe(6);
    expect(finalizeTurnEnd(applied).state.hidden.assassinationRisk).toBe(3);
});

test('low support creates one actionable protest, and recovery clears it', () => {
    const state = createInitialState();
    state.political.publicSupport = 20;
    const first = executeTurnStart(state, []).state;
    expect(first.public.activeProtests).toHaveLength(1);
    const next = executeTurnStart(first, []).state;
    expect(next.public.totalProtests).toBe(1);
    next.political.publicSupport = 60;
    expect(executeTurnStart(next, []).state.public.activeProtests).toHaveLength(0);
});

test('players get a full year to answer a protest before neglect can escalate it', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    const s = createInitialState();
    s.political.publicSupport = 18;
    const state = executeTurnStart(s, []).state;
    const startingRisk = calcRevolutionRisk(state);
    expect(rollRevolutionAttempt(state).attempted).toBe(false);
    state.meta.currentYear++;
    expect(calcRevolutionRisk(state)).toBeGreaterThan(startingRisk);
    expect(rollRevolutionAttempt(state).attempted).toBe(true);
    state.public.activeProtests[0].isActive = false;
    expect(calcRevolutionRisk(state)).toBe(startingRisk);
    expect(rollRevolutionAttempt(state).attempted).toBe(false);
});

test('accepted diplomatic letters change the treaty state, marking stale offers without double rewards', () => {
    const state = createInitialState();
    const letter = state.letters.inbox[0];
    letter.type = LetterType.Alliance;
    letter.options[0].id = 'opt_0';
    const country = state.diplomacy.countries.find(c => c.countryId === letter.fromCountryId)!;
    country.hasAlliance = false;
    expect(isStaleOffer(state, letter)).toBe(false);
    const accepted = applyLetterReplyEffects(state, letter.id, 'opt_0');
    expect(isStaleOffer(accepted, letter)).toBe(true);
    expect(accepted.letters.unreadCount).toBe(state.letters.unreadCount - 1);
    expect(applyLetterReplyEffects(accepted, letter.id, 'opt_0')).toEqual(accepted);
});

test('the reported growth matches actual GDP and an unavailable escape route has zero chance', () => {
    const state = createInitialState();
    const { economy } = executeTurnStart(state, []).state;
    expect((economy.gdp / state.economy.gdp - 1) * 100).toBeCloseTo(economy.gdpGrowthRate);
    state.diplomacy.countries.forEach(c => c.hasSanctions = true);
    expect(calcEscapeChance(state)).toBe(0);
    expect(attemptEscape(state).succeeded).toBe(false);
});
