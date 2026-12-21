// ─────────────────────────────────────────
// Cumhur v2 — Central Bank Engine
// Interest rate effects, money printing,
// governor type impact, USD reserves
// ─────────────────────────────────────────

import { GameState, CentralBankType, clamp } from './types';

// ── Interest Rate → Economy Effects ──────

export function calcInterestRateEffects(state: GameState): {
    inflationDelta: number;
    growthDrag: number;
    unemploymentDelta: number;
    foreignCapitalFlow: number;
} {
    const rate = state.centralBank.interestRate;
    const neutralRate = 15; // equilibrium

    const spread = rate - neutralRate;

    return {
        // High rates → lower inflation, but slower growth
        inflationDelta: -spread * 0.22,
        growthDrag: spread > 0 ? -spread * 0.08 : -spread * 0.06,
        unemploymentDelta: spread > 0 ? spread * 0.12 : 0,
        // High rates attract foreign capital → strengthen currency
        foreignCapitalFlow: spread > 0 ? spread * 0.3 : -Math.abs(spread) * 0.2,
    };
}

// ── Money Printing Effects ───────────────

export function calcMoneyPrintingEffects(state: GameState): {
    inflationSpike: number;
    shortTermGrowth: number;
    currencyDevaluation: number;
    supportBump: number;
} {
    const printed = state.centralBank.moneyPrinted;

    return {
        // Each unit of money printed adds compound inflation
        inflationSpike: printed * 1.5,
        // Short-term stimulus
        shortTermGrowth: Math.min(printed * 0.3, 3),
        // Lira devaluation
        currencyDevaluation: printed * 0.8,
        // People feel richer temporarily
        supportBump: Math.min(printed * 0.2, 2),
    };
}

// ── Governor Type Impact ────────────────

export function calcGovernorImpact(state: GameState): {
    credibilityBonus: number;
    inflationExpectation: number;
    foreignTrustDelta: number;
} {
    const isIndependent = state.centralBank.governorType === CentralBankType.Independent;

    return {
        // Independent governors have higher credibility
        credibilityBonus: isIndependent ? 5 : -5,
        // Markets trust independent governors → lower inflation expectations
        inflationExpectation: isIndependent ? -0.8 : 3,
        // Foreign investors prefer independent central banks
        foreignTrustDelta: isIndependent ? 2 : -3,
    };
}

// ── Reserve Adequacy ────────────────────

export function calcReserveStatus(state: GameState): {
    isAdequate: boolean;
    currencyDefenseCapacity: number;
    warningLevel: 'safe' | 'low' | 'critical';
} {
    const reserves = state.centralBank.reservesUSD;

    return {
        isAdequate: reserves > 50,
        currencyDefenseCapacity: clamp(reserves / 2, 0, 100),
        warningLevel: reserves > 60 ? 'safe' : reserves > 30 ? 'low' : 'critical',
    };
}

// ── Master Central Bank Update ──────────
// Called each turn as part of economic phase

export function updateCentralBank(state: GameState): GameState {
    const s = structuredClone(state);

    const rateEffects = calcInterestRateEffects(s);
    const printEffects = calcMoneyPrintingEffects(s);
    const govImpact = calcGovernorImpact(s);

    // Apply inflation modifications
    s.economy.inflation = clamp(
        s.economy.inflation
        + rateEffects.inflationDelta
        + printEffects.inflationSpike
        + govImpact.inflationExpectation,
        0, 200
    );

    // Apply growth modifications
    s.economy.gdpGrowthRate = clamp(
        s.economy.gdpGrowthRate
        + rateEffects.growthDrag
        + printEffects.shortTermGrowth,
        -20, 20
    );
    // Reconcile the base GDP with the final growth reported in the cabinet.
    const growthChange = s.economy.gdpGrowthRate - state.economy.gdpGrowthRate;
    s.economy.gdp *= (100 + s.economy.gdpGrowthRate) / (100 + state.economy.gdpGrowthRate);
    s.economy.unemployment = clamp(state.economy.unemployment + rateEffects.unemploymentDelta, 2, 40);
    s.economy.score = clamp(state.economy.score + growthChange -
        (s.economy.inflation - state.economy.inflation) * 0.12, 0, 100);

    // Apply foreign relations / trust
    s.political.foreignRelations = clamp(
        s.political.foreignRelations
        + govImpact.foreignTrustDelta
        + rateEffects.foreignCapitalFlow * 0.1,
        0, 100
    );

    // Update reserves (drain from printing, gain from high rates)
    s.centralBank.reservesUSD = clamp(
        s.centralBank.reservesUSD
        - printEffects.currencyDevaluation * 0.5
        + rateEffects.foreignCapitalFlow * 0.2,
        0, 200
    );

    // Decay money printed each turn (natural absorption)
    s.centralBank.moneyPrinted = Math.max(0, s.centralBank.moneyPrinted - 1);

    return s;
}

// ── Warnings ────────────────────────────

export function getCentralBankWarnings(state: GameState): string[] {
    const warnings: string[] = [];
    const reserveStatus = calcReserveStatus(state);

    if (reserveStatus.warningLevel === 'critical') {
        warnings.push('⚠️ Döviz rezervleri kritik seviyede! ($' + state.centralBank.reservesUSD.toFixed(0) + 'B)');
    } else if (reserveStatus.warningLevel === 'low') {
        warnings.push('Döviz rezervleri düşüyor. ($' + state.centralBank.reservesUSD.toFixed(0) + 'B)');
    }

    if (state.centralBank.moneyPrinted > 5) {
        warnings.push('🖨️ Aşırı para basımı hiperenflasyona yol açabilir!');
    }

    if (state.centralBank.interestRate > 40) {
        warnings.push('📈 Aşırı yüksek faiz ekonomiyi boğuyor!');
    }

    return warnings;
}
