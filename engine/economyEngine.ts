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

    return clamp(raw, B.inflationMin, B.inflationMax);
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
        economy.score * B.taxRevenueFactor -
        political.corruption * B.taxEvasionFactor +
        political.foreignRelations * B.tradeTariffFactor;

    const spending =
        economy.militarySpending +
        economy.socialSpending +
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

    return (
        gdpGrowth * B.gdpGrowthToEconomy -
        (inflation - B.inflationBaselineForDelta) * B.inflationDeltaWeight -
        (unemployment - B.unemploymentBaselineForDelta) * B.unemploymentDeltaWeight +
        budgetBalance * B.budgetBalanceWeight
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
    // BALANCE FIX: Borç dampening — tam açık yerine %30'u borç oranına eklenir
    // Gerçekte bütçe açığı otomatik olarak tam borç artışına yol açmaz
    newState.economy.debtToGdpRatio += Math.max(0, -budgetBalance) * 0.3;
    newState.economy.score = clamp(state.economy.score + economyDelta, 0, 100);

    // Military spending effects on loyalty
    const milEffects = calcMilitarySpendingEffects(state);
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
