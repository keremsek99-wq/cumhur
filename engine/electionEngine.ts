// ─────────────────────────────────────────
// Cumhur — Election Engine
// Election score, outcomes, fraud
// ─────────────────────────────────────────

import { GameState, ElectionResult, EndingType, clamp } from './types';
import { BALANCE } from './balanceConfig';

const E = BALANCE.election;

// ── Economic Performance Sub-Score ───────

export function calcEconomicPerformance(state: GameState): number {
    const hist = state.history.economyHistory;
    const last4 = hist.slice(-4);
    const avg = last4.reduce((sum, v) => sum + v, 0) / Math.max(last4.length, 1);

    let score = avg;
    if (state.economy.gdpGrowthRate > E.growthBonusThreshold) score += E.growthBonus;
    if (state.economy.unemployment > E.unemploymentPenaltyThreshold) score -= E.unemploymentPenalty;
    if (state.economy.inflation > E.inflationPenaltyThreshold) score -= E.inflationPenalty;

    return clamp(score, 0, 100);
}

// ── Media Control Sub-Score ──────────────

export function calcMediaControl(state: GameState): number {
    const raw =
        state.political.mediaControl +
        state.political.corruption * E.mediaCorruptionFactor -
        state.political.foreignRelations * E.mediaForeignExposure +
        (state.settings.pressureFreedom ? 0 : E.mediaPressSuppressionBonus);

    return clamp(raw, 0, 100);
}

// ── Corruption Scandal Impact ────────────

export function calcCorruptionScandalImpact(state: GameState): number {
    // Check if there was a corruption scandal event in the last 4 years
    const recentScandal = state.eventHistory.some(
        (e) =>
            e.category === 'corruptionScandal' as any &&
            e.year >= state.meta.currentYear - 4
    );

    const raw =
        state.political.corruption * E.scandalCorruptionFactor +
        (recentScandal ? E.scandalEventBonus : 0) -
        calcMediaControl(state) * E.scandalMediaSuppression;

    return clamp(raw, 0, 100);
}

// ── Instability Penalty ──────────────────

export function calcInstabilityPenalty(state: GameState): number {
    const failedCoup = state.crisisLog.failedCoups > 0;
    const protests = state.eventHistory.filter(
        (e) => e.category === 'publicProtest' as any && e.year >= state.meta.currentYear - 4
    ).length;

    const raw =
        (100 - state.political.stability) * E.instabilityFactor +
        (failedCoup ? E.instabilityFailedCoupBonus : 0) +
        protests * E.instabilityProtestFactor;

    return clamp(raw, 0, 100);
}

// ── Electoral Fraud Bonus ────────────────

export function calcElectoralFraudBonus(state: GameState): number {
    return state.hidden.electoralFraudCapacity * E.fraudMaxBonus;
}

// ── Composite Election Score ─────────────

export function calcElectionScore(state: GameState): number {
    const score =
        state.political.publicSupport * E.supportWeight +
        calcEconomicPerformance(state) * E.economicPerformanceWeight +
        calcMediaControl(state) * E.mediaControlWeight -
        calcCorruptionScandalImpact(state) * E.corruptionScandalWeight -
        calcInstabilityPenalty(state) * E.instabilityPenaltyWeight +
        calcElectoralFraudBonus(state);

    return clamp(score, 0, 100);
}

// ── Election Outcome ─────────────────────

export interface ElectionOutcome {
    result: ElectionResult;
    ending: EndingType | null;
    fraudDiscovered: boolean;
    canContest: boolean;
}

export function runElection(state: GameState, useFraud: boolean = false): ElectionOutcome {
    let electionScore = calcElectionScore(state);
    let fraudDiscovered = false;

    // Apply fraud if chosen
    const fraudBonus = useFraud ? calcElectoralFraudBonus(state) : 0;
    if (useFraud && fraudBonus > 5) {
        const discoveryChance = fraudBonus * E.fraudDiscoveryFactor;
        fraudDiscovered = Math.random() * 100 < discoveryChance;
    }

    if (fraudDiscovered) {
        // Election invalidated — massive penalties already applied
        electionScore = Math.max(0, electionScore - 25);
    }

    const opponentStrength = 100 - electionScore;
    const margin = electionScore - E.winThreshold;
    const won = electionScore >= E.winThreshold;

    const result: ElectionResult = {
        year: state.meta.currentYear,
        score: Math.round(electionScore * 10) / 10,
        won,
        margin: Math.round(margin * 10) / 10,
        fraudUsed: useFraud,
        opponentStrength: Math.round(opponentStrength),
    };

    let ending: EndingType | null = null;
    const canContest =
        !won &&
        electionScore >= E.narrowLossThreshold &&
        state.hidden.electoralFraudCapacity > E.contestFraudCapacityMin &&
        state.political.militaryLoyalty > E.contestMilitaryLoyaltyMin;

    // Decisive loss outcomes
    if (!won && electionScore < E.narrowLossThreshold) {
        const roll = Math.random() * 100;
        if (state.political.corruption > E.prisonCorruptionThreshold && roll < E.prisonChance) {
            ending = EndingType.Prison;
        } else if (
            state.hidden.mafiaPower > E.assassinationMafiaThreshold &&
            roll < E.assassinationLossChance
        ) {
            ending = EndingType.Assassinated;
        } else if (state.political.foreignRelations > E.exileForeignRelationsMin) {
            ending = EndingType.Exile;
        } else {
            ending = EndingType.Exile; // peaceful transfer (use Exile ending)
        }
    }

    return { result, ending, fraudDiscovered, canContest };
}
