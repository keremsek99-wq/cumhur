// ─────────────────────────────────────────
// Cumhur — Hidden Engine
// Mafia, Deep State, Assassination
// ─────────────────────────────────────────

import { GameState, clamp } from './types';
import { BALANCE } from './balanceConfig';

const M = BALANCE.mafia;
const D = BALANCE.deepState;
const A = BALANCE.assassination;

// ── Mafia Power Update ───────────────────

export function updateMafiaPower(state: GameState): number {
    let power = state.hidden.mafiaPower;

    // Passive drift: organized crime always grows
    power += M.passiveDriftPerYear;

    // Decay if low corruption and high stability
    if (
        state.political.corruption < M.decayCorruptionThreshold &&
        state.political.stability > M.decayStabilityThreshold
    ) {
        power -= M.decayPerYear;
    }

    return clamp(power, 0, 100);
}

export function getMafiaPhase(
    mafiaPower: number
): 'normal' | 'shadow' | 'captured' | 'mafiaState' {
    if (mafiaPower > M.mafiaStateThreshold) return 'mafiaState';
    if (mafiaPower > M.capturedEconomyThreshold) return 'captured';
    if (mafiaPower > M.shadowInfluenceThreshold) return 'shadow';
    return 'normal';
}

export function getMafiaWarning(mafiaPower: number): string | null {
    const phase = getMafiaPhase(mafiaPower);
    switch (phase) {
        case 'normal':
            return null;
        case 'shadow':
            return 'Shadowy figures are seen near parliament.';
        case 'captured':
            return 'The economy seems to follow unwritten rules.';
        case 'mafiaState':
            return 'The real power no longer resides in the palace.';
    }
}

// ── Deep State Pressure Update ───────────

export function updateDeepStatePressure(state: GameState): number {
    let pressure = state.hidden.deepStatePressure;

    // Passive drift
    pressure += D.passiveDriftPerYear;

    // Decay if strong public mandate
    if (state.political.publicSupport > D.decayPublicSupportThreshold) {
        pressure -= D.decayPerYear;
    }

    return clamp(pressure, 0, 100);
}

export function getDeepStatePhase(
    pressure: number
): 'normal' | 'resistance' | 'shadowGov' | 'softCoup' {
    if (pressure > D.softCoupThreshold) return 'softCoup';
    if (pressure > D.shadowGovThreshold) return 'shadowGov';
    if (pressure > D.resistanceThreshold) return 'resistance';
    return 'normal';
}

export function getDeepStateWarning(pressure: number): string | null {
    const phase = getDeepStatePhase(pressure);
    switch (phase) {
        case 'normal':
            return null;
        case 'resistance':
            return 'Intelligence briefings feel... incomplete.';
        case 'shadowGov':
            return 'Your orders seem to be reinterpreted before reaching the ground.';
        case 'softCoup':
            return 'You wonder who is truly in charge.';
    }
}

// ── Assassination Risk ───────────────────

export function calcAssassinationRisk(state: GameState): number {
    const { hidden } = state;

    const mafiaRisk =
        hidden.mafiaPower > A.mafiaThreshold
            ? (hidden.mafiaPower - A.mafiaThreshold) * A.mafiaFactor
            : 0;

    const deepStateRisk =
        hidden.deepStatePressure > A.deepStateThreshold
            ? (hidden.deepStatePressure - A.deepStateThreshold) * A.deepStateFactor
            : 0;

    const defense = hidden.intelligencePower * A.intelligenceDefense;

    const raw = mafiaRisk + deepStateRisk - defense;

    return clamp(raw, 0, 100);
}

export interface AssassinationAttemptResult {
    attempted: boolean;
    survived: boolean;
    supportBoost: number;
    militaryBoost: number;
}

export function rollAssassinationAttempt(state: GameState): AssassinationAttemptResult {
    const risk = calcAssassinationRisk(state);

    if (Math.random() * 100 >= risk) {
        return { attempted: false, survived: true, supportBoost: 0, militaryBoost: 0 };
    }

    // Assassination attempt!
    const survivalChance =
        state.hidden.intelligencePower * A.survivalIntelligenceFactor +
        state.political.militaryLoyalty * A.survivalMilitaryFactor;

    if (Math.random() * 100 < survivalChance) {
        // Survived
        return {
            attempted: true,
            survived: true,
            supportBoost: A.survivedSupportBoost,
            militaryBoost: A.survivedMilitaryBoost,
        };
    }

    // Killed
    return { attempted: true, survived: false, supportBoost: 0, militaryBoost: 0 };
}

// ── Process Hidden Effect Queue ──────────

export function processHiddenEffectQueue(state: GameState): GameState {
    const newState = structuredClone(state);
    const currentYear = newState.meta.currentYear;

    const toActivate = newState.hiddenEffectQueue.filter(
        (e) => e.activateAtYear === currentYear
    );

    for (const effect of toActivate) {
        applyHiddenMetricDelta(newState, effect.metric, effect.delta);
    }

    // Remove activated effects from queue
    newState.hiddenEffectQueue = newState.hiddenEffectQueue.filter(
        (e) => e.activateAtYear !== currentYear
    );

    return newState;
}

// ── Apply hidden metric delta ────────────

function applyHiddenMetricDelta(state: GameState, metric: string, delta: number): void {
    // Map metric names to state paths
    const metricMap: Record<string, { obj: Record<string, number>; key: string; min: number; max: number }> = {
        mafiaPower: { obj: state.hidden as any, key: 'mafiaPower', min: 0, max: 100 },
        deepStatePressure: { obj: state.hidden as any, key: 'deepStatePressure', min: 0, max: 100 },
        intelligencePower: { obj: state.hidden as any, key: 'intelligencePower', min: 0, max: 100 },
        assassinationRisk: { obj: state.hidden as any, key: 'assassinationRisk', min: 0, max: 100 },
        electoralFraudCapacity: { obj: state.hidden as any, key: 'electoralFraudCapacity', min: 0, max: 100 },
        economy: { obj: state.economy as any, key: 'score', min: 0, max: 100 },
        publicSupport: { obj: state.political as any, key: 'publicSupport', min: 0, max: 100 },
        stability: { obj: state.political as any, key: 'stability', min: 0, max: 100 },
        corruption: { obj: state.political as any, key: 'corruption', min: 0, max: 100 },
        militaryLoyalty: { obj: state.political as any, key: 'militaryLoyalty', min: 0, max: 100 },
        foreignRelations: { obj: state.political as any, key: 'foreignRelations', min: 0, max: 100 },
        unemployment: { obj: state.economy as any, key: 'unemployment', min: 2, max: 40 },
    };

    const mapping = metricMap[metric];
    if (mapping) {
        mapping.obj[mapping.key] = clamp(mapping.obj[mapping.key] + delta, mapping.min, mapping.max);
    }
}

// ── Decay Hidden Variables (end-of-year) ─

export function decayHiddenVariables(state: GameState): GameState {
    const newState = structuredClone(state);

    newState.hidden.mafiaPower = updateMafiaPower(state);
    newState.hidden.deepStatePressure = updateDeepStatePressure(state);
    newState.hidden.assassinationRisk = calcAssassinationRisk(state);

    // Intelligence funding affects power
    const fundingBonus =
        state.settings.intelligenceFunding === 'high'
            ? 2
            : state.settings.intelligenceFunding === 'low'
                ? -1
                : 0;
    newState.hidden.intelligencePower = clamp(
        state.hidden.intelligencePower + fundingBonus,
        0,
        100
    );

    // Mafia phase effects
    const mafiaPhase = getMafiaPhase(newState.hidden.mafiaPower);
    if (mafiaPhase === 'shadow' || mafiaPhase === 'captured') {
        newState.economy.score = clamp(
            newState.economy.score - M.shadowEconomyTax,
            0,
            100
        );
    }
    if (mafiaPhase === 'captured') {
        newState.political.corruption = Math.max(
            newState.political.corruption,
            M.capturedCorruptionFloor
        );
    }

    // Track consecutive bad years (for revolution)
    if (
        newState.political.publicSupport < 40 &&
        newState.economy.score < 40
    ) {
        newState.hidden.consecutiveBadYears += 1;
    } else {
        newState.hidden.consecutiveBadYears = 0;
    }

    // BUG FIX: Mafya güç senkronizasyonu
    // hidden.mafiaPower (risk hesapları + oyun sonu) ile mafia.globalMafiaPower (UI) arasında
    // iki ayrı izleme sistemi vardı. Şimdi ikisini her tur senkronize ediyoruz.
    newState.hidden.mafiaPower = Math.max(
        newState.hidden.mafiaPower,
        newState.mafia?.globalMafiaPower ?? 0
    );

    return newState;
}
