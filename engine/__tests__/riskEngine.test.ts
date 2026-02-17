// ─────────────────────────────────────────
// Tests: riskEngine.ts
// ─────────────────────────────────────────

import { createInitialState } from '../initialState';
import {
    calcStability,
    calcCoupRisk,
    calcRevolutionRisk,
    rollCoupAttempt,
    rollRevolutionAttempt,
    getCoupThreatLevel,
    getCoupWarning,
} from '../riskEngine';
import { GameState, Difficulty, ThreatLevel } from '../types';

function getState(overrides?: Record<string, number | boolean>): GameState {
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

describe('riskEngine', () => {
    describe('calcStability', () => {
        it('should return a value between 0 and 100', () => {
            const state = getState();
            const stability = calcStability(state);
            expect(stability).toBeGreaterThanOrEqual(0);
            expect(stability).toBeLessThanOrEqual(100);
        });

        it('should be higher with high public support', () => {
            const low = getState({ 'political.publicSupport': 20 });
            const high = getState({ 'political.publicSupport': 80 });
            expect(calcStability(high)).toBeGreaterThan(calcStability(low));
        });

        it('should decrease with high corruption', () => {
            const low = getState({ 'political.corruption': 10 });
            const high = getState({ 'political.corruption': 90 });
            expect(calcStability(low)).toBeGreaterThan(calcStability(high));
        });
    });

    describe('calcCoupRisk', () => {
        it('should return a value between 0 and 100', () => {
            const state = getState();
            const risk = calcCoupRisk(state);
            expect(risk).toBeGreaterThanOrEqual(0);
            expect(risk).toBeLessThanOrEqual(100);
        });

        it('should be higher with low military loyalty', () => {
            const loyal = getState({ 'political.militaryLoyalty': 90 });
            const disloyal = getState({ 'political.militaryLoyalty': 20 });
            expect(calcCoupRisk(disloyal)).toBeGreaterThan(calcCoupRisk(loyal));
        });

        it('should increase with high deep state pressure', () => {
            const low = getState({ 'hidden.deepStatePressure': 10 });
            const high = getState({ 'hidden.deepStatePressure': 80 });
            expect(calcCoupRisk(high)).toBeGreaterThan(calcCoupRisk(low));
        });
    });

    describe('calcRevolutionRisk', () => {
        it('should return a value between 0 and 100', () => {
            const state = getState();
            const risk = calcRevolutionRisk(state);
            expect(risk).toBeGreaterThanOrEqual(0);
            expect(risk).toBeLessThanOrEqual(100);
        });

        it('should be higher with very low public support', () => {
            const fine = getState({ 'political.publicSupport': 70 });
            const angry = getState({ 'political.publicSupport': 10 });
            expect(calcRevolutionRisk(angry)).toBeGreaterThan(calcRevolutionRisk(fine));
        });
    });

    describe('rollCoupAttempt', () => {
        it('should return an object with attempted and succeeded fields', () => {
            const state = getState();
            const result = rollCoupAttempt(state);
            expect(result).toHaveProperty('attempted');
            expect(result).toHaveProperty('succeeded');
            expect(typeof result.attempted).toBe('boolean');
            expect(typeof result.succeeded).toBe('boolean');
        });

        it('should not attempt coup when risk is low', () => {
            const state = getState({
                'political.militaryLoyalty': 95,
                'political.publicSupport': 90,
                'political.stability': 90,
                'political.corruption': 5,
                'political.foreignRelations': 80,
                'hidden.deepStatePressure': 5,
            });
            // Run multiple times — low risk should almost never trigger
            let attemptCount = 0;
            for (let i = 0; i < 100; i++) {
                if (rollCoupAttempt(state).attempted) attemptCount++;
            }
            expect(attemptCount).toBeLessThan(20); // very unlikely
        });
    });

    describe('getCoupThreatLevel', () => {
        it('should return None for risk 0', () => {
            expect(getCoupThreatLevel(0)).toBe(ThreatLevel.None);
        });

        it('should return Critical for risk 90', () => {
            expect(getCoupThreatLevel(90)).toBe(ThreatLevel.Critical);
        });

        it('should return Moderate for risk 50', () => {
            expect(getCoupThreatLevel(50)).toBe(ThreatLevel.Moderate);
        });
    });

    describe('getCoupWarning', () => {
        it('should return null for low risk', () => {
            expect(getCoupWarning(10)).toBeNull();
        });

        it('should return a string for high risk', () => {
            const warning = getCoupWarning(70);
            expect(typeof warning).toBe('string');
            expect(warning!.length).toBeGreaterThan(0);
        });
    });
});
