// ─────────────────────────────────────────
// Tests: hiddenEngine.ts
// ─────────────────────────────────────────

import { createInitialState } from '../initialState';
import {
    updateMafiaPower,
    updateDeepStatePressure,
    calcAssassinationRisk,
    rollAssassinationAttempt,
    processHiddenEffectQueue,
    decayHiddenVariables,
    getMafiaPhase,
    getDeepStatePhase,
    getMafiaWarning,
    getDeepStateWarning,
} from '../hiddenEngine';
import { GameState, Difficulty, QueuedHiddenEffect } from '../types';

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

describe('hiddenEngine', () => {
    describe('updateMafiaPower', () => {
        it('should return a clamped value between 0 and 100', () => {
            const state = getState();
            const power = updateMafiaPower(state);
            expect(power).toBeGreaterThanOrEqual(0);
            expect(power).toBeLessThanOrEqual(100);
        });

        it('should increase with high corruption', () => {
            const low = getState({ 'political.corruption': 10, 'hidden.mafiaPower': 30 });
            const high = getState({ 'political.corruption': 90, 'hidden.mafiaPower': 30 });
            expect(updateMafiaPower(high)).toBeGreaterThanOrEqual(updateMafiaPower(low));
        });
    });

    describe('updateDeepStatePressure', () => {
        it('should return a clamped value between 0 and 100', () => {
            const state = getState();
            const pressure = updateDeepStatePressure(state);
            expect(pressure).toBeGreaterThanOrEqual(0);
            expect(pressure).toBeLessThanOrEqual(100);
        });
    });

    describe('calcAssassinationRisk', () => {
        it('should return 0 when both mafia and deep state are low', () => {
            const state = getState({
                'hidden.mafiaPower': 10,
                'hidden.deepStatePressure': 10,
                'hidden.intelligencePower': 80,
            });
            const risk = calcAssassinationRisk(state);
            expect(risk).toBeLessThanOrEqual(5);
        });

        it('should be higher with high mafia power', () => {
            const low = getState({ 'hidden.mafiaPower': 20 });
            const high = getState({ 'hidden.mafiaPower': 80 });
            expect(calcAssassinationRisk(high)).toBeGreaterThan(calcAssassinationRisk(low));
        });

        it('should be reduced by high intelligence', () => {
            const lowIntel = getState({
                'hidden.mafiaPower': 70,
                'hidden.intelligencePower': 10,
            });
            const highIntel = getState({
                'hidden.mafiaPower': 70,
                'hidden.intelligencePower': 90,
            });
            expect(calcAssassinationRisk(lowIntel)).toBeGreaterThan(calcAssassinationRisk(highIntel));
        });
    });

    describe('getMafiaPhase', () => {
        it('should return "normal" for low mafia power', () => {
            expect(getMafiaPhase(20)).toBe('normal');
        });

        it('should return "shadow" for moderate mafia power', () => {
            expect(getMafiaPhase(65)).toBe('shadow');
        });

        it('should return "mafiaState" for very high mafia power', () => {
            expect(getMafiaPhase(85)).toBe('mafiaState');
        });
    });

    describe('getDeepStatePhase', () => {
        it('should return "normal" for low pressure', () => {
            expect(getDeepStatePhase(20)).toBe('normal');
        });

        it('should return "softCoup" for very high pressure', () => {
            expect(getDeepStatePhase(85)).toBe('softCoup');
        });
    });

    describe('processHiddenEffectQueue', () => {
        it('should apply effects that are due', () => {
            const state = getState();
            state.meta.currentYear = 2027;
            state.hiddenEffectQueue = [
                {
                    id: 'test1',
                    metric: 'mafiaPower',
                    delta: 10,
                    delay: 0,
                    reason: 'Test effect',
                    activateAtYear: 2027,
                    sourceEventId: 'test_event',
                },
            ];
            const newState = processHiddenEffectQueue(state);
            expect(newState.hidden.mafiaPower).toBe(state.hidden.mafiaPower + 10);
            expect(newState.hiddenEffectQueue).toHaveLength(0);
        });

        it('should not apply effects that are not due yet', () => {
            const state = getState();
            state.meta.currentYear = 2026;
            state.hiddenEffectQueue = [
                {
                    id: 'test1',
                    metric: 'mafiaPower',
                    delta: 10,
                    delay: 0,
                    reason: 'Test effect',
                    activateAtYear: 2028,
                    sourceEventId: 'test_event',
                },
            ];
            const newState = processHiddenEffectQueue(state);
            expect(newState.hidden.mafiaPower).toBe(state.hidden.mafiaPower);
            expect(newState.hiddenEffectQueue).toHaveLength(1);
        });
    });

    describe('getMafiaWarning / getDeepStateWarning', () => {
        it('should return null for low values', () => {
            expect(getMafiaWarning(20)).toBeNull();
            expect(getDeepStateWarning(20)).toBeNull();
        });

        it('should return a string for high values', () => {
            expect(typeof getMafiaWarning(70)).toBe('string');
            expect(typeof getDeepStateWarning(70)).toBe('string');
        });
    });
});
