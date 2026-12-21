// ─────────────────────────────────────────
// Tests: initialState.ts
// ─────────────────────────────────────────

import { createInitialState } from '../initialState';
import { Difficulty } from '../types';
import { BALANCE } from '../balanceConfig';

describe('createInitialState', () => {
    it('should create a valid initial state with default params', () => {
        const state = createInitialState();
        expect(state).toBeDefined();
        expect(state.meta.difficulty).toBe(Difficulty.Normal);
        expect(state.meta.playerName).toBe('Lider');
        expect(state.meta.currentYear).toBe(BALANCE.constants.startingYear);
        expect(state.meta.yearsInPower).toBe(0);
        expect(state.meta.termNumber).toBe(1);
        expect(state.meta.gameOver).toBe(false);
    });

    it('should accept custom difficulty and player name', () => {
        const state = createInitialState(Difficulty.Hard, 'TestPlayer');
        expect(state.meta.difficulty).toBe(Difficulty.Hard);
        expect(state.meta.playerName).toBe('TestPlayer');
    });

    it('should have economy metrics in valid ranges', () => {
        const state = createInitialState();
        expect(state.economy.score).toBeGreaterThanOrEqual(0);
        expect(state.economy.score).toBeLessThanOrEqual(100);
        expect(state.economy.gdpGrowthRate).toBeDefined();
        expect(state.economy.inflation).toBeDefined();
        expect(state.economy.unemployment).toBeDefined();
    });

    it('should have political metrics in valid ranges', () => {
        const state = createInitialState();
        expect(state.political.publicSupport).toBeGreaterThanOrEqual(0);
        expect(state.political.publicSupport).toBeLessThanOrEqual(100);
        expect(state.political.stability).toBeGreaterThanOrEqual(0);
        expect(state.political.corruption).toBeGreaterThanOrEqual(0);
        expect(state.political.militaryLoyalty).toBeGreaterThanOrEqual(0);
        expect(state.political.foreignRelations).toBeGreaterThanOrEqual(0);
    });

    it('should have hidden state initialized', () => {
        const state = createInitialState();
        expect(state.hidden.mafiaPower).toBeGreaterThanOrEqual(0);
        expect(state.hidden.deepStatePressure).toBeGreaterThanOrEqual(0);
        expect(state.hidden.intelligencePower).toBeGreaterThanOrEqual(0);
    });

    it('should have initial history snapshots', () => {
        const state = createInitialState();
        expect(state.history.economyHistory).toHaveLength(1);
        expect(state.history.supportHistory).toHaveLength(1);
        expect(state.eventHistory).toHaveLength(0);
        expect(state.elections).toHaveLength(0);
    });

    it('should have empty hidden effect queue', () => {
        const state = createInitialState();
        expect(state.hiddenEffectQueue).toHaveLength(0);
    });

    it('should set next election year correctly', () => {
        const state = createInitialState();
        expect(state.meta.nextElectionYear - state.meta.currentYear + 1)
            .toBe(BALANCE.constants.electionInterval);
    });

    it('should set crisis log to zeros', () => {
        const state = createInitialState();
        expect(state.crisisLog.coupAttempts).toBe(0);
        expect(state.crisisLog.revolutionAttempts).toBe(0);
        expect(state.crisisLog.assassinationAttempts).toBe(0);
        expect(state.crisisLog.failedCoups).toBe(0);
        expect(state.crisisLog.economicCrises).toBe(0);
    });
});
