// ─────────────────────────────────────────
// Cumhur — Economy Engine
// GDP, inflation, unemployment, budget
// ─────────────────────────────────────────

import { GameState, clamp } from './types';
import { BALANCE } from './balanceConfig';

const B = BALANCE.economy;

// ── GDP Growth Rate (% per year) ─────────

export function calcGDPGrowth(state: GameState): number {
    const { economy, political } = state;
    const raw =
        B.baseGrowth +
        (economy.score - 50) * B.economyHealthFactor -
        political.corruption * B.corruptionDrag +
        political.foreignRelations * B.foreignTradeBonus -
        Math.max(0, economy.inflation - B.inflationThreshold) * B.inflationDrag +
        state.yearlyModifiers.economyModifier;

    return clamp(raw, B.gdpGrowthMin, B.gdpGrowthMax);
}

// ── Inflation (% per year) ───────────────

export function calcInflation(state: GameState): number {
    const { economy, political } = state;
    const raw =
        B.baseInflation +
        Math.max(0, -economy.budgetBalance) * B.deficitInflationFactor +
        political.corruption * B.corruptionInflationFactor -
        Math.min(political.foreignRelations, B.foreignPriceStabilityCap) *
        B.foreignPriceStability;

    return clamp(raw + (economy.inflation - raw) * B.inflationPersistence, B.inflationMin, B.inflationMax);
}

// ── Unemployment (%) ─────────────────────

export function calcUnemployment(state: GameState): number {
    const { economy, political } = state;
    const gdpGrowth = calcGDPGrowth(state);
    const raw =
        B.baseUnemployment -
        gdpGrowth * B.gdpGrowthImpact +
        political.corruption * B.corruptionMalinvestment -
        (economy.score - 50) * B.structuralHealthFactor;

    return clamp(raw, B.unemploymentMin, B.unemploymentMax);
}

// ── Budget Balance (% of GDP) ────────────

export function calcBudgetBalance(state: GameState): number {
    const { economy, political } = state;

    const taxRevenue =
        B.taxBase + (economy.score - 50) * B.taxRevenueFactor -
        political.corruption * B.taxEvasionFactor +
        political.foreignRelations * B.tradeTariffFactor;

    const spending =
        economy.militarySpending +
        economy.socialSpending +
        ({ low: 0, medium: 1, high: 3 })[state.settings.intelligenceFunding] +
        B.debtServiceBase +
        economy.debtToGdpRatio * 0.02 +
        political.corruption * B.corruptionLeakageFactor;

    return taxRevenue - spending;
}

// ── Composite Economy Score Update ───────

export function calcEconomyDelta(state: GameState): number {
    const gdpGrowth = calcGDPGrowth(state);
    const inflation = calcInflation(state);
    const unemployment = calcUnemployment(state);
    const budgetBalance = calcBudgetBalance(state);

    // Convergence leaves room to recover after a bad year. Avoid a runaway
    // feedback loop where low GDP alone forces a collapse in just a few turns.
    return clamp(
        (50 - state.economy.score) * B.recoveryFactor +
        gdpGrowth * B.gdpGrowthToEconomy -
        (inflation - B.inflationBaselineForDelta) * B.inflationDeltaWeight -
        (unemployment - B.unemploymentBaselineForDelta) * B.unemploymentDeltaWeight +
        budgetBalance * B.budgetBalanceWeight +
        clamp(state.economy.tradeBalance * 0.1, -2, 2),
        -9, 6
    );
}

// ── Military Spending Effects ────────────

export function calcMilitarySpendingEffects(state: GameState): {
    loyaltyDelta: number;
    economyPenalty: number;
    supportPenalty: number;
} {
    const mil = BALANCE.military;
    const spending = state.economy.militarySpending;

    const loyaltyDelta = (spending - mil.neutralSpending) * mil.loyaltyFactor;

    let economyPenalty = 0;
    let supportPenalty = 0;
    if (spending > mil.overspendThreshold) {
        economyPenalty = (spending - mil.overspendThreshold) * mil.overspendEconomyPenalty;
        supportPenalty = economyPenalty * mil.overspendSupportPenalty;
    }

    return { loyaltyDelta, economyPenalty, supportPenalty };
}

// ── Master Economy Update ────────────────

export function updateEconomy(state: GameState): GameState {
    const newState = structuredClone(state);

    // Calculate derived values
    const gdpGrowth = calcGDPGrowth(state);
    const inflation = calcInflation(state);
    const unemployment = calcUnemployment(state);
    const budgetBalance = calcBudgetBalance(state);
    const economyDelta = calcEconomyDelta(state);

    // Update economy sub-state
    newState.economy.gdpGrowthRate = gdpGrowth;
    newState.economy.gdp *= 1 + gdpGrowth / 100;
    newState.economy.inflation = inflation;
    newState.economy.unemployment = unemployment;
    newState.economy.budgetBalance = budgetBalance;
    // Borrowing and repayments flow in both directions.
    newState.economy.debtToGdpRatio = Math.max(0, state.economy.debtToGdpRatio - budgetBalance * 0.3);

    // Military spending effects on loyalty
    const milEffects = calcMilitarySpendingEffects(state);
    newState.economy.score = clamp(state.economy.score + economyDelta - milEffects.economyPenalty, 0, 100);
    newState.political.militaryLoyalty = clamp(
        state.political.militaryLoyalty + milEffects.loyaltyDelta,
        0,
        100
    );
    if (milEffects.supportPenalty > 0) {
        newState.political.publicSupport = clamp(
            state.political.publicSupport - milEffects.supportPenalty,
            0,
            100
        );
    }

    return newState;
}
