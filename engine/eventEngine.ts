// ─────────────────────────────────────────
// Cumhur — Event Engine
// Event selection, severity, decision impact
// ─────────────────────────────────────────

import {
    GameState,
    GameEvent,
    EventCategory,
    EventChoice,
    QueuedHiddenEffect,
    CategoryWeights,
    clamp,
} from './types';
import { BALANCE } from './balanceConfig';

const W = BALANCE.eventWeights;
const I = BALANCE.impact;

// ── Category Weight Calculation ──────────

export function calcCategoryWeights(state: GameState): CategoryWeights {
    const { political, economy, hidden, meta } = state;

    const weights: CategoryWeights = {
        [EventCategory.EconomicCrisis]:
            Math.max(0, W.economicCrisisBase - economy.score) * W.economicCrisisFactor +
            Math.max(0, economy.inflation - W.inflationCrisisThreshold) * W.inflationCrisisFactor,

        [EventCategory.MilitaryUnrest]:
            Math.max(0, W.militaryUnrestBase - political.militaryLoyalty) * W.militaryUnrestFactor,

        [EventCategory.PublicProtest]:
            Math.max(0, W.publicProtestBase - political.publicSupport) * W.publicProtestFactor +
            Math.max(0, economy.unemployment - W.publicProtestUnemploymentThreshold) *
            W.publicProtestUnemploymentFactor,

        [EventCategory.CorruptionScandal]:
            Math.max(0, political.corruption - W.corruptionScandalBase) * W.corruptionScandalFactor -
            political.mediaControl * W.corruptionMediaSuppression,

        [EventCategory.ForeignPressure]:
            Math.max(0, W.foreignPressureBase - political.foreignRelations) * W.foreignPressureFactor,

        [EventCategory.MafiaDemand]:
            Math.max(0, hidden.mafiaPower - W.mafiaDemandBase) * W.mafiaDemandFactor,

        [EventCategory.DeepStateMove]:
            Math.max(0, hidden.deepStatePressure - W.deepStateMoveBase) * W.deepStateMoveFactor,

        [EventCategory.Opportunity]:
            Math.max(0, political.stability - W.opportunityStabilityBase) * W.opportunityStabilityFactor +
            Math.max(0, economy.score - W.opportunityEconomyBase) * W.opportunityEconomyFactor,

        [EventCategory.NaturalDisaster]: W.naturalDisasterConstant,

        [EventCategory.ElectionSeason]:
            meta.currentYear % BALANCE.constants.electionInterval ===
                BALANCE.constants.electionInterval - 1
                ? W.electionSeasonWeight
                : 0,

        // New categories — low constant weights until event pool has items
        [EventCategory.War]: state.diplomacy?.countries?.some((c: any) => c.isAtWar) ? 15 : 2,
        [EventCategory.DiplomaticCrisis]:
            Math.max(0, 50 - political.foreignRelations) * 0.3,
    };

    // Ensure no negative weights
    for (const key of Object.keys(weights) as EventCategory[]) {
        weights[key] = Math.max(0, weights[key]);
    }

    return weights;
}

// ── Weighted Random Selection ────────────

function weightedRandomSelect(weights: CategoryWeights): EventCategory {
    const entries = Object.entries(weights) as [EventCategory, number][];
    const totalWeight = entries.reduce((sum, [, w]) => sum + w, 0);

    if (totalWeight === 0) {
        // Fallback to random category
        return entries[Math.floor(Math.random() * entries.length)][0];
    }

    let roll = Math.random() * totalWeight;
    for (const [category, weight] of entries) {
        roll -= weight;
        if (roll <= 0) return category;
    }

    return entries[entries.length - 1][0];
}

// ── Event Severity Scaling ───────────────

export function calcEventSeverity(state: GameState, baseSeverity: number): number {
    const instabilityMultiplier = (100 - state.political.stability) / 100;
    const scaled = baseSeverity * (1 + instabilityMultiplier);
    const level = Math.floor(scaled / 25) + 1;
    return clamp(level, 1, 4);
}

// ── Select Event from Pool ───────────────

export function selectEvent(
    state: GameState,
    eventPool: GameEvent[]
): GameEvent | null {
    if (eventPool.length === 0) return null;

    const weights = calcCategoryWeights(state);
    const category = weightedRandomSelect(weights);

    // Filter pool by selected category
    let candidates = eventPool.filter((e) => e.category === category);

    // Filter by occurrence limits
    candidates = candidates.filter((e) => {
        if (e.maxOccurrences === undefined) return true;
        const occurrences = state.eventHistory.filter((h) => h.eventId === e.id).length;
        return occurrences < e.maxOccurrences;
    });

    // Filter by min year
    candidates = candidates.filter(
        (e) => !e.minYear || state.meta.yearsInPower >= e.minYear
    );

    // If no candidates in category, try any category
    if (candidates.length === 0) {
        candidates = eventPool.filter((e) => {
            if (e.maxOccurrences === undefined) return true;
            const occurrences = state.eventHistory.filter((h) => h.eventId === e.id).length;
            return occurrences < e.maxOccurrences;
        });
    }

    if (candidates.length === 0) return null;

    // Pick random from candidates
    return candidates[Math.floor(Math.random() * candidates.length)];
}

// ── Decision Impact Modifier ─────────────

export function calculateFinalImpact(
    baseEffect: number,
    state: GameState
): { finalEffect: number; hiddenRevealed: boolean } {
    let modifier = 1.0;

    // Corruption amplifies negative outcomes
    if (baseEffect < 0) {
        modifier += state.political.corruption * I.corruptionAmplifier;
    }

    // High stability dampens volatility
    modifier *= 1.0 - state.political.stability * I.stabilityDampener;

    // Difficulty modifier
    const diffMod = BALANCE.difficulty[state.meta.difficulty];
    if (baseEffect > 0) {
        modifier *= diffMod.positiveMul;
    } else {
        modifier *= diffMod.negativeMul;
    }

    // Intelligence reveals hidden effects
    const revealChance = state.hidden.intelligencePower / 100;

    return {
        finalEffect: Math.round(baseEffect * modifier),
        hiddenRevealed: Math.random() < revealChance,
    };
}

// ── Apply Decision ───────────────────────

export function applyDecision(
    state: GameState,
    event: GameEvent,
    choiceId: string
): GameState {
    const choice = event.choices.find((c) => c.id === choiceId);
    if (!choice) return state;

    const newState = structuredClone(state);

    // Severity multiplier — higher severity events hit harder
    const sevMul = BALANCE.severityMultiplier[event.severity] ?? 1.0;

    // Track deltas for cascading effects
    const appliedDeltas: Record<string, number> = {};

    // Apply immediate effects with severity scaling
    for (const [metric, delta] of Object.entries(choice.immediateEffects)) {
        const scaledDelta = Math.round(delta * sevMul);
        const { finalEffect } = calculateFinalImpact(scaledDelta, state);
        applyMetricDelta(newState, metric, finalEffect);
        appliedDeltas[metric] = finalEffect;
    }

    // ── Cascading Effects ──────────────────
    // When a big metric shift happens, related metrics auto-shift
    const C = BALANCE.cascading;
    const cascadeDeltas: Record<string, number> = {};

    for (const [metric, delta] of Object.entries(appliedDeltas)) {
        if (Math.abs(delta) < C.threshold) continue;

        switch (metric) {
            case 'economy':
                cascadeDeltas['publicSupport'] = (cascadeDeltas['publicSupport'] || 0) + Math.round(delta * C.economy_to_support);
                cascadeDeltas['stability'] = (cascadeDeltas['stability'] || 0) + Math.round(delta * C.economy_to_stability);
                break;
            case 'publicSupport':
                cascadeDeltas['stability'] = (cascadeDeltas['stability'] || 0) + Math.round(delta * C.support_to_stability);
                break;
            case 'foreignRelations':
                cascadeDeltas['economy'] = (cascadeDeltas['economy'] || 0) + Math.round(delta * C.foreignRelations_to_economy);
                break;
            case 'corruption':
                cascadeDeltas['publicSupport'] = (cascadeDeltas['publicSupport'] || 0) + Math.round(delta * C.corruption_to_support);
                break;
            case 'militaryLoyalty':
                cascadeDeltas['stability'] = (cascadeDeltas['stability'] || 0) + Math.round(delta * C.militaryLoyalty_to_stability);
                break;
        }
    }

    // Apply cascade deltas (don't cascade again to avoid infinite loops)
    for (const [metric, delta] of Object.entries(cascadeDeltas)) {
        if (delta !== 0) {
            applyMetricDelta(newState, metric, delta);
        }
    }

    // Queue hidden effects (also severity-scaled, with per-metric caps)
    // BALANCE: Cap critical hidden variables to prevent single-event spirals
    const HIDDEN_CAPS: Record<string, number> = {
        mafiaPower: 6,
        deepStatePressure: 6,
        assassinationRisk: 6,
        economy: 8,
        corruption: 8,
    };
    const DEFAULT_HIDDEN_CAP = 8;

    for (const effect of choice.hiddenEffects) {
        const rawScaled = Math.round(effect.delta * sevMul);
        const cap = HIDDEN_CAPS[effect.metric] ?? DEFAULT_HIDDEN_CAP;
        const scaledHiddenDelta = clamp(rawScaled, -cap, cap);
        const queuedEffect: QueuedHiddenEffect = {
            ...effect,
            delta: scaledHiddenDelta,
            id: `hfx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            activateAtYear: newState.meta.currentYear + effect.delay,
            sourceEventId: event.id,
        };
        newState.hiddenEffectQueue.push(queuedEffect);
    }

    // Record in history
    newState.eventHistory.push({
        year: newState.meta.currentYear,
        eventId: event.id,
        title: event.title,
        category: event.category,
        severity: event.severity,
        chosenOption: choiceId,
        chosenLabel: choice.label,
    });

    return newState;
}

// ── Metric delta application ─────────────

function applyMetricDelta(state: GameState, metric: string, delta: number): void {
    const map: Record<string, { obj: any; key: string; min: number; max: number }> = {
        economy: { obj: state.economy, key: 'score', min: 0, max: 100 },
        publicSupport: { obj: state.political, key: 'publicSupport', min: 0, max: 100 },
        stability: { obj: state.political, key: 'stability', min: 0, max: 100 },
        corruption: { obj: state.political, key: 'corruption', min: 0, max: 100 },
        militaryLoyalty: { obj: state.political, key: 'militaryLoyalty', min: 0, max: 100 },
        foreignRelations: { obj: state.political, key: 'foreignRelations', min: 0, max: 100 },
        mediaControl: { obj: state.political, key: 'mediaControl', min: 0, max: 100 },
    };

    const mapping = map[metric];
    if (mapping) {
        mapping.obj[mapping.key] = clamp(mapping.obj[mapping.key] + delta, mapping.min, mapping.max);
    }
}

// ── Get hidden effect warnings ───────────
// Returns warnings for effects the intelligence service can detect

export function getHiddenEffectWarnings(
    choice: EventChoice,
    intelligencePower: number
): string[] {
    const warnings: string[] = [];
    for (const effect of choice.hiddenEffects) {
        if (Math.random() * 100 < intelligencePower) {
            const direction = effect.delta > 0 ? 'increase' : 'decrease';
            warnings.push(`Intelligence reports suggest this may ${direction} ${effect.metric} in ${effect.delay} year(s).`);
        }
    }
    return warnings;
}
