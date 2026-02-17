// ─────────────────────────────────────────
// Tests: economyEngine.ts
// ─────────────────────────────────────────

import { createInitialState } from '../initialState';
import {
    calcGDPGrowth,
    calcInflation,
    calcUnemployment,
    calcBudgetBalance,
    calcEconomyDelta,
    updateEconomy,
} from '../economyEngine';
import { GameState, Difficulty } from '../types';

function getState(overrides?: Partial<Record<string, any>>): GameState {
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

describe('economyEngine', () => {
    describe('calcGDPGrowth', () => {
        it('should return a number', () => {
            const state = getState();
            const growth = calcGDPGrowth(state);
            expect(typeof growth).toBe('number');
        });

        it('should be clamped within [-15, 15]', () => {
            const state = getState();
            const growth = calcGDPGrowth(state);
            expect(growth).toBeGreaterThanOrEqual(-15);
            expect(growth).toBeLessThanOrEqual(15);
        });

        it('should decrease with high corruption', () => {
            const lowCorruption = getState({ 'political.corruption': 10 });
            const highCorruption = getState({ 'political.corruption': 90 });
            expect(calcGDPGrowth(lowCorruption)).toBeGreaterThan(calcGDPGrowth(highCorruption));
        });

        it('should increase with better economy score', () => {
            const lowEcon = getState({ 'economy.score': 20 });
            const highEcon = getState({ 'economy.score': 80 });
            expect(calcGDPGrowth(highEcon)).toBeGreaterThan(calcGDPGrowth(lowEcon));
        });
    });

    describe('calcInflation', () => {
        it('should return a number clamped to [0, 50]', () => {
            const state = getState();
            const inflation = calcInflation(state);
            expect(inflation).toBeGreaterThanOrEqual(0);
            expect(inflation).toBeLessThanOrEqual(50);
        });

        it('should increase with high corruption', () => {
            const low = getState({ 'political.corruption': 10 });
            const high = getState({ 'political.corruption': 90 });
            expect(calcInflation(high)).toBeGreaterThan(calcInflation(low));
        });
    });

    describe('calcUnemployment', () => {
        it('should return a number clamped to [2, 40]', () => {
            const state = getState();
            const unemp = calcUnemployment(state);
            expect(unemp).toBeGreaterThanOrEqual(2);
            expect(unemp).toBeLessThanOrEqual(40);
        });

        it('should increase with high corruption', () => {
            const low = getState({ 'political.corruption': 10, 'economy.score': 60 });
            const high = getState({ 'political.corruption': 90, 'economy.score': 60 });
            expect(calcUnemployment(high)).toBeGreaterThan(calcUnemployment(low));
        });
    });

    describe('calcBudgetBalance', () => {
        it('should return a number', () => {
            const state = getState();
            const balance = calcBudgetBalance(state);
            expect(typeof balance).toBe('number');
        });
    });

    describe('calcEconomyDelta', () => {
        it('should return a number', () => {
            const state = getState();
            const delta = calcEconomyDelta(state);
            expect(typeof delta).toBe('number');
        });
    });

    describe('updateEconomy', () => {
        it('should return a new state with updated economy', () => {
            const state = getState();
            const newState = updateEconomy(state);
            expect(newState).not.toBe(state); // should be a new object
            expect(newState.economy.score).toBeDefined();
            expect(newState.economy.gdpGrowthRate).toBeDefined();
            expect(newState.economy.inflation).toBeDefined();
            expect(newState.economy.unemployment).toBeDefined();
        });

        it('should keep economy score within [0, 100]', () => {
            const state = getState();
            const newState = updateEconomy(state);
            expect(newState.economy.score).toBeGreaterThanOrEqual(0);
            expect(newState.economy.score).toBeLessThanOrEqual(100);
        });

        it('should not mutate the original state', () => {
            const state = getState();
            const origScore = state.economy.score;
            updateEconomy(state);
            expect(state.economy.score).toBe(origScore);
        });
    });
});
