// ─────────────────────────────────────────
// Tests: eventEngine.ts
// ─────────────────────────────────────────

import { createInitialState } from '../initialState';
import {
    calcCategoryWeights,
    selectEvent,
    applyDecision,
    calculateFinalImpact,
} from '../eventEngine';
import { GameState, GameEvent, Difficulty, EventCategory } from '../types';

function getState(): GameState {
    return createInitialState(Difficulty.Normal);
}

const mockEvent: GameEvent = {
    id: 'test_event_001',
    category: EventCategory.EconomicCrisis,
    severity: 2,
    title: 'Test Economic Event',
    description: 'A test event for unit testing.',
    choices: [
        {
            id: 'a',
            label: 'Choice A',
            description: 'First choice',
            immediateEffects: { economy: -5, publicSupport: 3 },
            hiddenEffects: [
                { id: 'h1', metric: 'mafiaPower', delta: 5, delay: 1, reason: 'Test hidden' },
            ],
        },
        {
            id: 'b',
            label: 'Choice B',
            description: 'Second choice',
            immediateEffects: { economy: 3, foreignRelations: -5 },
            hiddenEffects: [],
        },
    ],
};

describe('eventEngine', () => {
    describe('calcCategoryWeights', () => {
        it('should return weights for all categories', () => {
            const state = getState();
            const weights = calcCategoryWeights(state);
            expect(weights).toHaveProperty(EventCategory.EconomicCrisis);
            expect(weights).toHaveProperty(EventCategory.MilitaryUnrest);
            expect(weights).toHaveProperty(EventCategory.PublicProtest);
            expect(weights).toHaveProperty(EventCategory.Opportunity);
        });

        it('should return positive values for all categories', () => {
            const state = getState();
            const weights = calcCategoryWeights(state);
            for (const weight of Object.values(weights)) {
                expect(weight).toBeGreaterThanOrEqual(0);
            }
        });

        it('should increase economic crisis weight when economy is bad', () => {
            const goodState = getState();
            goodState.economy.score = 80;
            const badState = getState();
            badState.economy.score = 20;

            const goodWeights = calcCategoryWeights(goodState);
            const badWeights = calcCategoryWeights(badState);

            expect(badWeights[EventCategory.EconomicCrisis])
                .toBeGreaterThan(goodWeights[EventCategory.EconomicCrisis]);
        });
    });

    describe('selectEvent', () => {
        it('should return an event from the pool', () => {
            const state = getState();
            const event = selectEvent(state, [mockEvent]);
            expect(event).not.toBeNull();
            expect(event?.id).toBe('test_event_001');
        });

        it('should return null for empty pool', () => {
            const state = getState();
            const event = selectEvent(state, []);
            expect(event).toBeNull();
        });
    });

    describe('applyDecision', () => {
        it('should apply immediate effects to state', () => {
            const state = getState();
            const originalEconomy = state.economy.score;
            const newState = applyDecision(state, mockEvent, 'a');
            // Effects should be applied (economy -5)
            expect(newState.economy.score).not.toBe(originalEconomy);
        });

        it('should queue hidden effects', () => {
            const state = getState();
            const newState = applyDecision(state, mockEvent, 'a');
            expect(newState.hiddenEffectQueue.length).toBeGreaterThan(0);
        });

        it('should not queue hidden effects for choice b', () => {
            const state = getState();
            const newState = applyDecision(state, mockEvent, 'b');
            expect(newState.hiddenEffectQueue).toHaveLength(0);
        });

        it('should not mutate original state', () => {
            const state = getState();
            const origScore = state.economy.score;
            applyDecision(state, mockEvent, 'a');
            expect(state.economy.score).toBe(origScore);
        });

        it('should record event in history', () => {
            const state = getState();
            const newState = applyDecision(state, mockEvent, 'a');
            expect(newState.eventHistory.length).toBeGreaterThan(0);
            expect(newState.eventHistory[0].eventId).toBe('test_event_001');
        });
    });

    describe('calculateFinalImpact', () => {
        it('should return an object with finalEffect', () => {
            const state = getState();
            const impact = calculateFinalImpact(10, state);
            expect(typeof impact.finalEffect).toBe('number');
        });

        it('should amplify negative effects at high corruption', () => {
            const corrupt = getState();
            corrupt.political.corruption = 90;
            const clean = getState();
            clean.political.corruption = 10;

            const corruptImpact = calculateFinalImpact(-10, corrupt);
            const cleanImpact = calculateFinalImpact(-10, clean);

            // High corruption should make negative impacts worse (more negative)
            expect(corruptImpact.finalEffect).toBeLessThanOrEqual(cleanImpact.finalEffect);
        });
    });
});
