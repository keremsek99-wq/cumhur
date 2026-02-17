// ─────────────────────────────────────────
// Tests: gameLoop.ts
// ─────────────────────────────────────────

import { createInitialState } from '../initialState';
import {
    executeTurnStart,
    executeDecision,
    executeTurnEnd,
    calcFinalScore,
} from '../gameLoop';
import { GameState, GameEvent, Difficulty, EndingType, EventCategory } from '../types';

function getState(): GameState {
    return createInitialState(Difficulty.Normal);
}

const mockEvent: GameEvent = {
    id: 'test_loop_001',
    category: EventCategory.Opportunity,
    severity: 1,
    title: 'Test Opportunity',
    description: 'A simple test event.',
    choices: [
        {
            id: 'a',
            label: 'Accept',
            description: 'Take the opportunity',
            immediateEffects: { economy: 5, publicSupport: 3 },
            hiddenEffects: [],
        },
        {
            id: 'b',
            label: 'Decline',
            description: 'Pass on it',
            immediateEffects: {},
            hiddenEffects: [],
        },
    ],
};

describe('gameLoop', () => {
    describe('executeTurnStart', () => {
        it('should return updated state, event (or null), and warnings', () => {
            const state = getState();
            const result = executeTurnStart(state, [mockEvent]);
            expect(result).toHaveProperty('state');
            expect(result).toHaveProperty('event');
            expect(result).toHaveProperty('warnings');
            expect(Array.isArray(result.warnings)).toBe(true);
        });

        it('should update economy during turn start', () => {
            const state = getState();
            const result = executeTurnStart(state, []);
            // Economy should have been processed
            expect(result.state.economy).toBeDefined();
        });

        it('should not mutate original state', () => {
            const state = getState();
            const origScore = state.economy.score;
            executeTurnStart(state, []);
            expect(state.economy.score).toBe(origScore);
        });
    });

    describe('executeDecision', () => {
        it('should apply event choice effects', () => {
            const state = getState();
            const newState = executeDecision(state, mockEvent, 'a');
            expect(newState).toBeDefined();
            // Economy should increase from the +5 economy effect
            expect(newState.economy.score).not.toBe(state.economy.score);
        });
    });

    describe('executeTurnEnd', () => {
        it('should advance the year', () => {
            const state = getState();
            const result = executeTurnEnd(state);
            if (!result.gameOver) {
                expect(result.state.meta.currentYear).toBe(state.meta.currentYear + 1);
                expect(result.state.meta.yearsInPower).toBe(state.meta.yearsInPower + 1);
            }
        });

        it('should record history', () => {
            const state = getState();
            const result = executeTurnEnd(state);
            if (!result.gameOver) {
                expect(result.state.history.economyHistory.length).toBeGreaterThan(0);
                expect(result.state.history.supportHistory.length).toBeGreaterThan(0);
            }
        });

        it('should reset yearly modifiers', () => {
            const state = getState();
            state.yearlyModifiers.economyModifier = 10;
            const result = executeTurnEnd(state);
            if (!result.gameOver) {
                expect(result.state.yearlyModifiers.economyModifier).toBe(0);
            }
        });

        it('should return TurnResult with all required fields', () => {
            const state = getState();
            const result = executeTurnEnd(state);
            expect(result).toHaveProperty('state');
            expect(result).toHaveProperty('gameOver');
            expect(result).toHaveProperty('ending');
            expect(result).toHaveProperty('electionThisYear');
            expect(result).toHaveProperty('coupAttempted');
            expect(result).toHaveProperty('revolutionAttempted');
            expect(result).toHaveProperty('assassinationAttempted');
            expect(result).toHaveProperty('warnings');
        });

        it('should not be game over on first turn normally', () => {
            const state = getState();
            const result = executeTurnEnd(state);
            // With default balanced starting values, game shouldn't end turn 1
            expect(result.gameOver).toBe(false);
        });
    });

    describe('calcFinalScore', () => {
        it('should return a number', () => {
            const state = getState();
            state.meta.yearsInPower = 10;
            state.history.economyHistory = [60, 65, 70];
            state.history.supportHistory = [55, 60, 65];
            state.history.corruptionHistory = [20, 25, 30];
            state.history.stabilityHistory = [60, 65, 70];
            const score = calcFinalScore(state, EndingType.TheReformer);
            expect(typeof score).toBe('number');
        });

        it('should give higher score for Reformer ending', () => {
            const state = getState();
            state.meta.yearsInPower = 10;
            state.history.economyHistory = [60];
            state.history.supportHistory = [60];
            state.history.corruptionHistory = [20];
            state.history.stabilityHistory = [60];

            const reformerScore = calcFinalScore(state, EndingType.TheReformer);
            const coupScore = calcFinalScore(state, EndingType.MilitaryCoup);
            expect(reformerScore).toBeGreaterThan(coupScore);
        });

        it('should give higher score for more years in power', () => {
            const state1 = getState();
            state1.meta.yearsInPower = 5;
            state1.history.economyHistory = [60];
            state1.history.supportHistory = [60];
            state1.history.corruptionHistory = [20];
            state1.history.stabilityHistory = [60];

            const state2 = getState();
            state2.meta.yearsInPower = 15;
            state2.history.economyHistory = [60];
            state2.history.supportHistory = [60];
            state2.history.corruptionHistory = [20];
            state2.history.stabilityHistory = [60];

            expect(calcFinalScore(state2, EndingType.EternalPresident))
                .toBeGreaterThan(calcFinalScore(state1, EndingType.EternalPresident));
        });
    });

    describe('Full turn cycle integration', () => {
        it('should complete a full turn cycle without crashing', () => {
            const state = getState();

            // Phase 1-3: Start turn
            const turnStart = executeTurnStart(state, [mockEvent]);
            expect(turnStart.state).toBeDefined();

            // Phase 5: Make decision (if event exists)
            let afterDecision = turnStart.state;
            if (turnStart.event) {
                afterDecision = executeDecision(turnStart.state, turnStart.event, 'a');
            }

            // Phase 6-7: End turn
            const result = executeTurnEnd(afterDecision);
            expect(result).toBeDefined();
            expect(result.state.meta.currentYear).toBeGreaterThan(state.meta.currentYear);
        });

        it('should survive 30 turns without crashing', () => {
            let state = getState();
            for (let i = 0; i < 30; i++) {
                const turnStart = executeTurnStart(state, [mockEvent]);
                let afterDecision = turnStart.state;
                if (turnStart.event) {
                    afterDecision = executeDecision(turnStart.state, turnStart.event, 'a');
                }
                const result = executeTurnEnd(afterDecision);
                state = result.state;
                if (result.gameOver) break;
            }
            // Should reach here without throwing
            expect(state.meta.yearsInPower).toBeGreaterThan(0);
        });
    });
});
