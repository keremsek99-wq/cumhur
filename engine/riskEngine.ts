// ─────────────────────────────────────────
// Cumhur — Risk Engine
// Coup risk, revolution risk, stability
// ─────────────────────────────────────────

import { GameState, ThreatLevel, clamp } from './types';
import { BALANCE } from './balanceConfig';

const C = BALANCE.coup;
const R = BALANCE.revolution;
const S = BALANCE.stability;

// ── Stability Score ──────────────────────

export function calcStability(state: GameState): number {
    const { political, economy } = state;
    const raw =
        100 -
        ((100 - political.publicSupport) * S.publicSupportWeight +
            economy.unemployment * S.unemploymentWeight +
            economy.inflation * S.inflationWeight +
            political.corruption * S.corruptionWeight +
            (100 - political.militaryLoyalty) * S.militaryDisloyaltyWeight);

    return clamp(raw, 0, 100);
}

// ── Coup Risk Sub-Scores ─────────────────

export function calcMilitaryDissatisfaction(state: GameState): number {
    const raw =
        100 -
        state.political.militaryLoyalty +
        Math.max(0, C.underfundingThreshold - state.economy.militarySpending) *
        C.underfundingPenaltyFactor +
        Math.max(0, state.political.corruption - C.corruptionInRanksThreshold) *
        C.corruptionInRanksFactor -
        state.hidden.intelligencePower * C.intelligencePurge;

    return clamp(raw, 0, 100);
}

export function calcPoliticalInstability(state: GameState): number {
    const raw =
        100 -
        state.political.stability +
        (100 - state.political.publicSupport) * C.instabilityPublicSupportFactor +
        Math.max(0, state.economy.unemployment - C.instabilityUnemploymentThreshold) *
        C.instabilityUnemploymentFactor;

    return clamp(raw, 0, 100);
}

export function calcCorruptionFactor(state: GameState): number {
    const raw =
        state.political.corruption * C.corruptionBaseFactor +
        (state.political.corruption > C.corruptionThreshold ? C.corruptionThresholdBonus : 0);

    return clamp(raw, 0, 100);
}

export function calcForeignInterference(state: GameState): number {
    const raw =
        Math.max(0, C.foreignHostileThreshold - state.political.foreignRelations) *
        C.foreignHostileFactor +
        (state.political.foreignRelations < C.foreignCriticalThreshold
            ? C.foreignCriticalBonus
            : 0);

    return clamp(raw, 0, 100);
}

export function calcDeepStateFactor(state: GameState): number {
    const raw =
        state.hidden.deepStatePressure * C.deepStateBaseFactor +
        (state.hidden.deepStatePressure > C.deepStateThreshold
            ? C.deepStateThresholdBonus
            : 0);

    return clamp(raw, 0, 100);
}

// ── Composite Coup Risk ──────────────────

export function calcCoupRisk(state: GameState): number {
    const raw =
        calcMilitaryDissatisfaction(state) * C.militaryDissatisfactionWeight +
        calcPoliticalInstability(state) * C.politicalInstabilityWeight +
        calcCorruptionFactor(state) * C.corruptionFactorWeight +
        calcForeignInterference(state) * C.foreignInterferenceWeight +
        calcDeepStateFactor(state) * C.deepStatePressureWeight;

    return clamp(raw, 0, 100);
}

// ── Coup Threat Level ────────────────────

export function getCoupThreatLevel(coupRisk: number): ThreatLevel {
    if (coupRisk < 30) return ThreatLevel.None;
    if (coupRisk < 50) return ThreatLevel.Low;
    if (coupRisk < 65) return ThreatLevel.Moderate;
    if (coupRisk < 80) return ThreatLevel.High;
    return ThreatLevel.Critical;
}

export function getCoupWarning(coupRisk: number): string | null {
    const level = getCoupThreatLevel(coupRisk);
    switch (level) {
        case ThreatLevel.None:
            return null;
        case ThreatLevel.Low:
            return 'Kışlalarda hoşnutsuzluk konuşuluyor.';
        case ThreatLevel.Moderate:
            return 'İstihbarat, olağan dışı birlik hareketleri bildirdi.';
        case ThreatLevel.High:
            return 'Generaller gizlice toplanıyor.';
        case ThreatLevel.Critical:
            return 'Tanklar başkente doğru ilerliyor.';
    }
}

// ── Coup Attempt Roll ────────────────────

export interface CoupAttemptResult {
    attempted: boolean;
    succeeded: boolean;
    loyaltyBoost: number;
    intelligenceBoost: number;
    supportBoost: number;
}

export function rollCoupAttempt(state: GameState): CoupAttemptResult {
    const coupRisk = calcCoupRisk(state);

    if (coupRisk <= C.attemptThreshold) {
        return { attempted: false, succeeded: false, loyaltyBoost: 0, intelligenceBoost: 0, supportBoost: 0 };
    }

    const coupAttemptChance = (coupRisk - C.attemptThreshold) * C.attemptScaleFactor;
    const roll = Math.random() * 100;

    if (roll >= coupAttemptChance) {
        return { attempted: false, succeeded: false, loyaltyBoost: 0, intelligenceBoost: 0, supportBoost: 0 };
    }

    // Coup attempted
    const coupSuccess =
        coupRisk -
        state.hidden.intelligencePower * C.successIntelligenceFactor -
        (state.political.publicSupport > C.successPublicSupportThreshold
            ? C.successPublicSupportBonus
            : 0);

    if (coupSuccess > 50) {
        return { attempted: true, succeeded: true, loyaltyBoost: 0, intelligenceBoost: 0, supportBoost: 0 };
    }

    // Failed coup — rally around flag
    return {
        attempted: true,
        succeeded: false,
        loyaltyBoost: C.failedCoupLoyaltyBoost,
        intelligenceBoost: C.failedCoupIntelligenceBoost,
        supportBoost: C.failedCoupSupportBoost,
    };
}

// ── Revolution Risk ──────────────────────

export function ignoredProtest(state: GameState): boolean {
    return state.political.publicSupport < 35 && state.public.activeProtests.some(
        p => p.isActive && p.startYear < state.meta.currentYear
    );
}

export function calcRevolutionRisk(state: GameState): number {
    const { political, economy } = state;
    const raw =
        (100 - political.publicSupport) * R.publicSupportWeight +
        (100 - economy.score) * R.economyWeight +
        political.corruption * R.corruptionWeight +
        economy.unemployment * R.unemploymentWeight +
        (100 - political.stability) * R.stabilityWeight +
        (ignoredProtest(state) ? R.ignoredProtestPressure : 0);

    return clamp(raw, 0, 100);
}

export interface RevolutionAttemptResult {
    attempted: boolean;
    succeeded: boolean;
    supportCost: number;
    foreignCost: number;
    militaryCost: number;
    corruptionGain: number;
}

export function rollRevolutionAttempt(state: GameState): RevolutionAttemptResult {
    const noResult: RevolutionAttemptResult = {
        attempted: false,
        succeeded: false,
        supportCost: 0,
        foreignCost: 0,
        militaryCost: 0,
        corruptionGain: 0,
    };

    const revolutionRisk = calcRevolutionRisk(state);

    if (
        revolutionRisk <= R.triggerThreshold ||
        (state.hidden.consecutiveBadYears < R.consecutiveYearsRequired && !ignoredProtest(state))
    ) {
        return noResult;
    }

    const revolutionChance = (revolutionRisk - R.triggerThreshold) * R.chanceScaleFactor;
    if (Math.random() * 100 >= revolutionChance) {
        return noResult;
    }

    // Revolution attempted
    const suppressionChance =
        state.political.militaryLoyalty * R.suppressionMilitaryFactor +
        state.political.stability * R.suppressionStabilityFactor;

    if (Math.random() * 100 < suppressionChance) {
        // Suppressed but at enormous cost
        return {
            attempted: true,
            succeeded: false,
            supportCost: R.suppressionSupportCost,
            foreignCost: R.suppressionForeignCost,
            militaryCost: R.suppressionMilitaryCost,
            corruptionGain: R.suppressionCorruptionGain,
        };
    }

    // Revolution succeeds → game over
    return {
        attempted: true,
        succeeded: true,
        supportCost: 0,
        foreignCost: 0,
        militaryCost: 0,
        corruptionGain: 0,
    };
}
