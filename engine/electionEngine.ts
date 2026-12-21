// ─────────────────────────────────────────
// Cumhur — Election Engine
// Election score, outcomes, fraud
// ─────────────────────────────────────────

import { GameState, ElectionResult, EndingType, EventCategory, clamp } from './types';
import { secondTerm } from './secondTerm';
import { BALANCE } from './balanceConfig';

const E = BALANCE.election;

// ── Economic Performance Sub-Score ───────

export function calcEconomicPerformance(state: GameState): number {
    // The current decision has already been made but has not reached history.
    const term = state.history.economyHistory.slice(1 - BALANCE.constants.electionInterval);
    term.push(state.economy.score);
    const avg = term.reduce((sum, v) => sum + v, 0) / term.length;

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
        (state.public.pressFreedom > 50 ? 0 : E.mediaPressSuppressionBonus);

    return clamp(raw, 0, 100);
}

// ── Corruption Scandal Impact ────────────

export function calcCorruptionScandalImpact(state: GameState): number {
    // A scandal from the previous term cannot count against the player twice.
    const recentScandal = state.eventHistory.some(
        (e) =>
            e.category === EventCategory.CorruptionScandal &&
            e.year > state.meta.currentYear - BALANCE.constants.electionInterval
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
        (e) => e.category === EventCategory.PublicProtest &&
            e.year > state.meta.currentYear - BALANCE.constants.electionInterval
    ).length;

    const raw =
        (100 - state.political.stability) * E.instabilityFactor +
        (failedCoup ? E.instabilityFailedCoupBonus : 0) +
        protests * E.instabilityProtestFactor;

    return clamp(raw, 0, 100);
}

// ── Electoral Fraud Bonus ────────────────

export function calcElectoralFraudBonus(state: GameState): number {
    return Math.round(clamp(state.hidden.electoralFraudCapacity, 0, 100) * E.fraudMaxBonus * 10) / 10;
}

export function calcFraudDiscoveryChance(state: GameState): number {
    return Math.round(E.fraudDiscoveryBase + calcElectoralFraudBonus(state) * E.fraudDiscoveryFactor);
}

export function calcElectionContestChance(state: GameState): number {
    return Math.round(clamp(
        state.political.militaryLoyalty * 0.4 + state.hidden.electoralFraudCapacity * 0.3,
        5, 70
    ));
}

// ── Composite Election Score ─────────────

// Forecast and ballot must use the same campaign strength. The first election
// and non-story saves never face Sarp. A historical verdict is never rerolled.
export function consistencyCredit(state: GameState, answer: string | undefined): number {
    const arc = secondTerm(state.campaign);
    if (!arc?.legacy || state.meta.currentYear !== arc.start + 8 ||
        state.meta.nextElectionYear !== state.meta.currentYear) return 0;
    return ((arc.council === 'council' && answer === 'local') ||
        (arc.council === 'office' && answer === 'central')) ? E.rival.consistency : 0;
}

export function rivalPressure(state: GameState): number {
    const arc = secondTerm(state.campaign);
    if (!arc) return 0;
    const year = state.meta.currentYear - arc.start + 7;
    const base = E.rival.base[state.meta.difficulty];
    if (state.meta.nextElectionYear === arc.start + 3 && year >= 8 && year <= 10) {
        if ((year >= 9 && !arc.first) || (year >= 10 && !arc.second)) return 0;
        return base - E.rival.perTrust * arc.trust;
    }
    if (state.meta.nextElectionYear === arc.start + 8 && year >= 13 && year <= 15 && arc.legacy) {
        const earned = Number(arc.council === 'council') + Number(arc.verdict === 'stay');
        return base + E.rival.rematch[state.meta.difficulty] - E.rival.perTrust * earned +
            (arc.verdict === 'expand' ? E.rival.unresolved : 0) - consistencyCredit(state, arc.later);
    }
    return 0;
}

// Signed vote points, in ballot calculation order. Round only the final projection.
function pollContributions(state: GameState): Record<string, number> {
    return {
        'Halk desteği': state.political.publicSupport * E.supportWeight,
        'Ekonomi': calcEconomicPerformance(state) * E.economicPerformanceWeight,
        'Medya kontrolü': calcMediaControl(state) * E.mediaControlWeight,
        'Yolsuzluk': -calcCorruptionScandalImpact(state) * E.corruptionScandalWeight,
        'İstikrar': (E.incumbencyBase - calcInstabilityPenalty(state)) * E.instabilityPenaltyWeight,
        'Rakip baskısı': -rivalPressure(state),
    };
}

function projectedScore(parts: Record<string, number>): number {
    const score = Object.values(parts).reduce((sum, points) => sum + points, 0);
    return Math.round(clamp(score, 0, 100) * 10) / 10;
}

export function calcElectionScore(state: GameState): number {
    return projectedScore(pollContributions(state));
}

export function pollChange(before: GameState, after: GameState) {
    const from = pollContributions(before);
    const to = pollContributions(after);
    const previous = projectedScore(from);
    const current = projectedScore(to);
    const factors = Object.keys(from).map(label => {
        const change = to[label] - from[label];
        // Keep half-tenths symmetric even when subtracting two floating point scores.
        const magnitude = Math.round((Math.abs(change) + Number.EPSILON * 100) * 10) / 10;
        return { label, delta: Math.sign(change) * magnitude };
    }).filter(factor => factor.delta !== 0)
        .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

    // The headline compares the displayed polls. Individually rounded contributions
    // need not sum to it, particularly when the projection hits its lower bound.
    return { before: previous, after: current, delta: Math.round((current - previous) * 10) / 10, factors };
}

// ── Election Outcome ─────────────────────

export interface ElectionOutcome {
    result: ElectionResult;
    ending: EndingType | null;
    fraudDiscovered: boolean;
    canContest: boolean;
}

export function runElection(state: GameState, useFraud: boolean = false): ElectionOutcome {
    const fraudUsed = useFraud && state.hidden.electoralFraudCapacity > 10;
    const fraudDiscovered = fraudUsed && Math.random() * 100 < calcFraudDiscoveryChance(state);
    const change = fraudDiscovered ? -E.fraudDiscoveryPenalty
        : fraudUsed ? calcElectoralFraudBonus(state) : 0;
    const electionScore = Math.round(clamp(calcElectionScore(state) + change, 0, 100) * 10) / 10;

    const opponentStrength = 100 - electionScore;
    const margin = electionScore - E.winThreshold;
    const won = electionScore >= E.winThreshold;

    const result: ElectionResult = {
        year: state.meta.currentYear,
        score: Math.round(electionScore * 10) / 10,
        won,
        margin: Math.round(margin * 10) / 10,
        fraudUsed,
        fraudDiscovered,
        opponentStrength: Math.round(opponentStrength * 10) / 10,
    };

    // Accepting any defeat must end the mandate, including a narrow defeat.
    let ending: EndingType | null = won ? null :
        fraudUsed ? EndingType.Exile : EndingType.PeacefulTransfer;
    const canContest =
        !won && !fraudDiscovered &&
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
        }
    }

    return { result, ending, fraudDiscovered, canContest };
}
