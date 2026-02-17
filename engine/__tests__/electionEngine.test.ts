// ─────────────────────────────────────────
// Tests: electionEngine.ts
// ─────────────────────────────────────────

import { createInitialState } from '../initialState';
import {
    calcEconomicPerformance,
    calcMediaControl,
    calcCorruptionScandalImpact,
    calcInstabilityPenalty,
    calcElectionScore,
    runElection,
} from '../electionEngine';
import { GameState, Difficulty } from '../types';

function getState(overrides?: Record<string, any>): GameState {
    const state = createInitialState(Difficulty.Normal);
    if (overrides) {
        for (const [key, value] of Object.entries(overrides)) {
            const parts = key.split('.');
            let obj: any = state;
            for (let i = 0; i < parts.length - 1; i++) {
                obj = obj[parts[i]];
            }
            obj[parts[parts.length - 1]] = value;
        }
    }
    return state;
}

describe('electionEngine', () => {
    describe('calcEconomicPerformance', () => {
        it('should return a number', () => {
            const state = getState();
            expect(typeof calcEconomicPerformance(state)).toBe('number');
        });

        it('should be higher with good economy', () => {
            const poor = getState({ 'economy.gdpGrowthRate': -5, 'economy.unemployment': 25, 'economy.inflation': 20 });
            const good = getState({ 'economy.gdpGrowthRate': 5, 'economy.unemployment': 5, 'economy.inflation': 3 });
            expect(calcEconomicPerformance(good)).toBeGreaterThan(calcEconomicPerformance(poor));
        });
    });

    describe('calcMediaControl', () => {
        it('should return a number', () => {
            const state = getState();
            expect(typeof calcMediaControl(state)).toBe('number');
        });

        it('should increase with media control', () => {
            const low = getState({ 'political.mediaControl': 20 });
            const high = getState({ 'political.mediaControl': 80 });
            expect(calcMediaControl(high)).toBeGreaterThan(calcMediaControl(low));
        });
    });

    describe('calcCorruptionScandalImpact', () => {
        it('should be worse with high corruption', () => {
            const clean = getState({ 'political.corruption': 10 });
            const corrupt = getState({ 'political.corruption': 80 });
            expect(calcCorruptionScandalImpact(corrupt)).toBeGreaterThan(calcCorruptionScandalImpact(clean));
        });
    });

    describe('calcElectionScore', () => {
        it('should return a value between 0 and 100', () => {
            const state = getState();
            const score = calcElectionScore(state);
            expect(score).toBeGreaterThanOrEqual(0);
            expect(score).toBeLessThanOrEqual(100);
        });

        it('should be higher with good metrics', () => {
            const bad = getState({
                'political.publicSupport': 20,
                'economy.gdpGrowthRate': -5,
                'political.corruption': 80,
                'political.stability': 20,
            });
            const good = getState({
                'political.publicSupport': 80,
                'economy.gdpGrowthRate': 5,
                'political.corruption': 10,
                'political.stability': 80,
            });
            expect(calcElectionScore(good)).toBeGreaterThan(calcElectionScore(bad));
        });
    });

    describe('runElection', () => {
        it('should return an object with result and ending properties', () => {
            const state = getState();
            const outcome = runElection(state);
            expect(outcome).toHaveProperty('result');
            expect(outcome).toHaveProperty('ending');
            expect(outcome.result).toHaveProperty('won');
            expect(outcome.result).toHaveProperty('score');
            expect(outcome.result).toHaveProperty('year');
        });

        it('should likely win with very high public support and good economy', () => {
            const state = getState({
                'political.publicSupport': 95,
                'economy.gdpGrowthRate': 8,
                'economy.unemployment': 3,
                'economy.inflation': 2,
                'political.corruption': 5,
                'political.stability': 90,
                'political.mediaControl': 70,
            });
            const outcome = runElection(state);
            expect(outcome.result.won).toBe(true);
        });

        it('should include fraud data in result', () => {
            const state = getState();
            const outcome = runElection(state, true);
            expect(outcome.result).toHaveProperty('fraudUsed');
        });
    });
});
