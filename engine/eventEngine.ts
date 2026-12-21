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
import { contactForAnswer, offerEffects } from './backstage';
import { continuationEvent } from './secondTerm';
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
            meta.currentYear === meta.nextElectionYear
                ? W.electionSeasonWeight
                : 0,

        // New categories — low constant weights until event pool has items
        [EventCategory.War]: state.diplomacy.countries.some(c => c.isAtWar) ? 15 : 2,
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

// A small baseline keeps rare stories possible. Unavailable categories never
// participate, and adding cards to a category doesn't inflate its probability.
function pickCategory(state: GameState, categories: EventCategory[]): EventCategory {
    const weights = calcCategoryWeights(state);
    const last = state.eventHistory[state.eventHistory.length - 1]?.category;
    const chances = categories.map(category =>
        (4 + Math.min(60, weights[category])) * (category === last ? 0.25 : 1)
    );
    let roll = Math.random() * chances.reduce((sum, chance) => sum + chance, 0);
    for (let index = 0; index < chances.length; index++) {
        const chance = chances[index];
        if (roll < chance) return categories[index];
        roll -= chance;
    }
    return categories[categories.length - 1];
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
    if (state.meta.gameOver || !eventPool.length) return null;
    const continuation = continuationEvent(state);
    if (continuation && eventPool.some(e => e.followUp?.campaign === state.campaign?.id)) return continuation;
    const counts = new Map<string, number>();
    for (const { eventId } of state.eventHistory) {
        counts.set(eventId, (counts.get(eventId) ?? 0) + 1);
    }
    const eligible = eventPool.filter(event => {
        const story = event.followUp;
        if (story && (story.campaign !== state.campaign?.id ||
            story.outcome !== state.campaign?.outcome ||
            story.yearInOffice !== state.meta.yearsInPower + 1)) return false;
        if (state.meta.yearsInPower < (event.minYear ?? 0)) return false;
        if ((counts.get(event.id) ?? 0) >= (event.maxOccurrences ?? Infinity)) return false;
        if (event.category === EventCategory.ElectionSeason &&
            state.meta.currentYear !== state.meta.nextElectionYear) return false;
        if (event.id === 'econ_crisis_008' && state.economy.inflation < 40) return false;
        if (event.id === 'econ_crisis_005' && state.economy.debtToGdpRatio < 55) return false;
        if (event.id === 'mil_unrest_006' && state.political.militaryLoyalty > 45) return false;
        return event.choices.length > 0;
    });
    if (!eligible.length) return null;
    const callback = eligible.find(event => event.followUp);
    if (callback) return callback;
    const fresh = eligible.filter(event => !counts.has(event.id));
    const previous = state.eventHistory[state.eventHistory.length - 1]?.eventId;
    const deck = fresh.length ? fresh : eligible.filter(e => e.id !== previous);
    if (!deck.length) return eligible[0];
    const category = pickCategory(state, Array.from(new Set(deck.map(e => e.category))));
    const candidates = deck.filter(e => e.category === category);
    return candidates[Math.floor(Math.random() * candidates.length)];
}

// ── Decision Impact Modifier ─────────────

function impactPoints(baseEffect: number, state: GameState): number {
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

    return Math.round(baseEffect * modifier);
}

export function calculateFinalImpact(
    baseEffect: number,
    state: GameState
): { finalEffect: number; hiddenRevealed: boolean } {
    return {
        finalEffect: impactPoints(baseEffect, state),
        hiddenRevealed: Math.random() * 100 < state.hidden.intelligencePower,
    };
}

/** Visible deltas only. No clock, RNG, history or hidden effects during render. */
export function previewDecision(
    state: GameState,
    event: GameEvent,
    choiceId: string
): Record<string, number> {
    const choice = event.choices.find((c) => c.id === choiceId);
    if (!choice || state.meta.gameOver || state.eventHistory.some(
        entry => entry.year === state.meta.currentYear && entry.eventId === event.id
    )) return {};

    const newState = { ...state, economy: { ...state.economy }, political: { ...state.political } };

    // Severity multiplier — higher severity events hit harder
    const sevMul = BALANCE.severityMultiplier[event.severity] ?? 1.0;

    const appliedDeltas: Record<string, number> = {};
    const contact = event.id.startsWith('voice_') ? contactForAnswer(choiceId) : undefined;
    const effects = contact ? offerEffects(state, contact) : choice.immediateEffects;
    for (const [metric, delta] of Object.entries(effects)) {
        // Lower corruption is a benefit, including on the harder difficulties.
        const direction = metric === 'corruption' ? -1 : 1;
        const scaledDelta = Math.round(delta * sevMul) * direction;
        const finalEffect = impactPoints(scaledDelta, state);
        // Only the actual change can cascade. A full meter cannot grant
        // extra rewards for raising that meter yet again.
        appliedDeltas[metric] = applyMetricDelta(newState, metric, finalEffect * direction);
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
            const change = applyMetricDelta(newState, metric, delta);
            appliedDeltas[metric] = (appliedDeltas[metric] ?? 0) + change;
        }
    }

    return appliedDeltas;
}

export function applyDecision(
    state: GameState,
    event: GameEvent,
    choiceId: string
): GameState {
    const choice = event.choices.find(c => c.id === choiceId);
    if (!choice || state.meta.gameOver || state.eventHistory.some(
        entry => entry.year === state.meta.currentYear && entry.eventId === event.id
    )) return state;
    const newState = structuredClone(state);
    for (const [metric, delta] of Object.entries(previewDecision(state, event, choiceId))) {
        applyMetricDelta(newState, metric, delta);
    }
    const sevMul = BALANCE.severityMultiplier[event.severity] ?? 1;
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

    for (let index = 0; index < choice.hiddenEffects.length; index++) {
        const effect = choice.hiddenEffects[index];
        const rawScaled = Math.round(effect.delta * sevMul);
        const cap = HIDDEN_CAPS[effect.metric] ?? DEFAULT_HIDDEN_CAP;
        const scaledHiddenDelta = clamp(rawScaled, -cap, cap);
        const queuedEffect: QueuedHiddenEffect = {
            ...effect,
            delta: scaledHiddenDelta,
            id: `hfx_${state.meta.currentYear}_${event.id}_${choiceId}_${index}`,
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

function applyMetricDelta(state: GameState, metric: string, delta: number): number {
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
    if (!mapping) return 0;
    const before = mapping.obj[mapping.key];
    mapping.obj[mapping.key] = clamp(before + delta, mapping.min, mapping.max);
    return mapping.obj[mapping.key] - before;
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
            warnings.push(`${effect.delay > 0 ? effect.delay + ' yıl sonra' : 'Bu yıl'} · ${effect.reason}`);
        }
    }
    return warnings;
}
