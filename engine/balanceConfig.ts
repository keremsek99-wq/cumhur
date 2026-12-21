// ─────────────────────────────────────────
// Cumhur — Balance Configuration
// All tunable coefficients in one place
// ─────────────────────────────────────────

import { EndingType, Difficulty } from './types';

export const BALANCE = {
    // ── Economy ────────────────────────────
    economy: {
        baseGrowth: 2.0,
        economyHealthFactor: 0.04,
        corruptionDrag: 0.03,
        foreignTradeBonus: 0.02,
        inflationDrag: 0.02,
        inflationThreshold: 5,
        gdpGrowthMin: -15,
        gdpGrowthMax: 15,

        baseInflation: 6.0,
        inflationPersistence: 0.3,
        deficitInflationFactor: 0.05,
        corruptionInflationFactor: 0.02,
        foreignPriceStability: 0.01,
        foreignPriceStabilityCap: 70,
        inflationMin: 0,
        inflationMax: 50,

        baseUnemployment: 8.0,
        gdpGrowthImpact: 1.5, // Okun's Law
        corruptionMalinvestment: 0.1,
        structuralHealthFactor: 0.15,
        unemploymentMin: 2,
        unemploymentMax: 40,

        taxBase: 29,
        taxRevenueFactor: 0.12,
        taxEvasionFactor: 0.08,
        tradeTariffFactor: 0.05,
        debtServiceBase: 2,
        corruptionLeakageFactor: 0.08,

        gdpGrowthToEconomy: 1.15,
        recoveryFactor: 0.13,
        inflationBaselineForDelta: 3.0,
        inflationDeltaWeight: 0.12,
        unemploymentBaselineForDelta: 8.0,
        unemploymentDeltaWeight: 0.18,
        budgetBalanceWeight: 0.2,
    },

    // ── Stability ──────────────────────────
    stability: {
        publicSupportWeight: 0.30,
        unemploymentWeight: 0.20,
        inflationWeight: 0.15,
        corruptionWeight: 0.20,
        militaryDisloyaltyWeight: 0.15,
    },

    // ── Coup Risk ──────────────────────────
    coup: {
        militaryDissatisfactionWeight: 0.35,    // BALANCE: 0.40→0.35
        politicalInstabilityWeight: 0.20,        // BALANCE: 0.25→0.20
        corruptionFactorWeight: 0.15,
        foreignInterferenceWeight: 0.15,         // BALANCE: 0.10→0.15
        deepStatePressureWeight: 0.15,           // BALANCE: 0.10→0.15

        underfundingThreshold: 12,               // BALANCE: 15→12 (daha toleranslı)
        underfundingPenaltyFactor: 1.5,           // BALANCE: 2.0→1.5
        corruptionInRanksThreshold: 70,           // BALANCE: 60→70
        corruptionInRanksFactor: 0.4,             // BALANCE: 0.5→0.4
        intelligencePurge: 0.25,                  // BALANCE: 0.3→0.25

        instabilityPublicSupportFactor: 0.25,     // BALANCE: 0.3→0.25
        instabilityUnemploymentThreshold: 18,     // BALANCE: 15→18
        instabilityUnemploymentFactor: 1.2,       // BALANCE: 1.5→1.2

        corruptionBaseFactor: 0.5,                // BALANCE: 0.7→0.5
        corruptionThreshold: 75,                  // BALANCE: 70→75
        corruptionThresholdBonus: 15,              // BALANCE: 20→15

        foreignHostileThreshold: 40,              // BALANCE: 50→40
        foreignHostileFactor: 1.2,                // BALANCE: 1.5→1.2
        foreignCriticalThreshold: 20,             // BALANCE: 25→20
        foreignCriticalBonus: 10,                 // BALANCE: 15→10

        deepStateBaseFactor: 0.6,                 // BALANCE: 0.8→0.6
        deepStateThreshold: 70,                   // BALANCE: 60→70
        deepStateThresholdBonus: 10,               // BALANCE: 15→10

        attemptThreshold: 43,
        attemptScaleFactor: 2.5,
        successIntelligenceFactor: 0.6,            // BALANCE: 0.5→0.6 (istihbarat daha etkili)
        successPublicSupportThreshold: 50,         // BALANCE: 60→50
        successPublicSupportBonus: 20,             // BALANCE: 15→20 (destek daha koruyucu)

        failedCoupLoyaltyBoost: 15,               // BALANCE: 10→15
        failedCoupIntelligenceBoost: 8,            // BALANCE: 5→8
        failedCoupSupportBoost: 8,                 // BALANCE: 5→8
    },

    // ── Revolution ─────────────────────────
    revolution: {
        publicSupportWeight: 0.30,
        economyWeight: 0.25,
        corruptionWeight: 0.20,
        unemploymentWeight: 0.15,
        stabilityWeight: 0.10,

        triggerThreshold: 55,
        ignoredProtestPressure: 12,
        consecutiveYearsRequired: 2,
        chanceScaleFactor: 2.5,

        suppressionMilitaryFactor: 0.5,           // BALANCE: 0.4→0.5 (baskı daha etkili)
        suppressionStabilityFactor: 0.25,         // BALANCE: 0.2→0.25

        suppressionSupportCost: 20,               // BALANCE: 25→20
        suppressionForeignCost: 15,               // BALANCE: 20→15
        suppressionMilitaryCost: 8,               // BALANCE: 10→8
        suppressionCorruptionGain: 8,             // BALANCE: 10→8
    },

    // ── Hidden Systems ─────────────────────
    mafia: {
        startingValue: 10,                        // BALANCE: 15→10
        passiveDriftPerYear: 0.5,                 // BALANCE: 1→0.5 (yavaş büyüme)
        decayPerYear: 3,                          // BALANCE: 2→3 (daha güçlü bozunum)
        decayCorruptionThreshold: 50,             // BALANCE: 40→50
        decayStabilityThreshold: 40,              // BALANCE: 50→40
        shadowInfluenceThreshold: 65,             // BALANCE: 60→65
        capturedEconomyThreshold: 75,             // BALANCE: 70→75
        mafiaStateThreshold: 85,
        capturedEconomyGdpPenalty: 1.5,           // BALANCE: 2→1.5
        capturedCorruptionFloor: 55,              // BALANCE: 50→55
        shadowEconomyTax: 1.5,                    // BALANCE: 2→1.5
    },

    deepState: {
        startingValue: 15,                        // BALANCE: 20→15
        passiveDriftPerYear: 0.3,                 // BALANCE: 0.5→0.3
        decayPerYear: 2,                          // BALANCE: 1→2 (daha güçlü bozunum)
        decayPublicSupportThreshold: 50,          // BALANCE: 60→50
        resistanceThreshold: 55,                  // BALANCE: 50→55
        shadowGovThreshold: 70,                   // BALANCE: 65→70
        softCoupThreshold: 85,
        reformBlockChance: 0.20,                  // BALANCE: 0.30→0.20
        effectReduction: 0.20,                    // BALANCE: 0.25→0.20
        loyaltyGainReduction: 0.4,                // BALANCE: 0.5→0.4
    },

    assassination: {
        mafiaThreshold: 60,                       // BALANCE: 50→60
        mafiaFactor: 0.6,                         // BALANCE: 0.8→0.6
        deepStateThreshold: 70,                   // BALANCE: 60→70
        deepStateFactor: 0.4,                     // BALANCE: 0.6→0.4
        intelligenceDefense: 0.5,                 // BALANCE: 0.4→0.5 (istihbarat daha koruyucu)
        refusedDealBonus: 10,                     // BALANCE: 15→10
        survivalIntelligenceFactor: 0.6,           // BALANCE: 0.5→0.6
        survivalMilitaryFactor: 0.4,               // BALANCE: 0.3→0.4
        survivedSupportBoost: 15,                 // BALANCE: 10→15
        survivedMilitaryBoost: 8,                  // BALANCE: 5→8
    },

    // ── Elections ──────────────────────────
    election: {
        incumbencyBase: 35,
        supportWeight: 0.50,
        economicPerformanceWeight: 0.30,
        mediaControlWeight: 0.10,
        corruptionScandalWeight: 0.15,
        instabilityPenaltyWeight: 0.10,

        growthBonusThreshold: 3,
        growthBonus: 10,
        unemploymentPenaltyThreshold: 15,
        unemploymentPenalty: 15,
        inflationPenaltyThreshold: 12,
        inflationPenalty: 10,

        mediaCorruptionFactor: 0.2,
        mediaForeignExposure: 0.1,
        mediaPressSuppressionBonus: 20,

        scandalCorruptionFactor: 0.5,
        scandalEventBonus: 20,
        scandalMediaSuppression: 0.3,

        instabilityFactor: 0.5,
        instabilityFailedCoupBonus: 15,
        instabilityProtestFactor: 5,

        fraudMaxBonus: 0.15,
        fraudDiscoveryBase: 10,
        fraudDiscoveryFactor: 2,
        fraudDiscoveryPenalty: 25,

        winThreshold: 50,
        narrowLossThreshold: 40,
        winSupportBoost: 5,
        rival: {
            base: { [Difficulty.Easy]: 9, [Difficulty.Normal]: 15, [Difficulty.Hard]: 16, [Difficulty.Realist]: 17 },
            perTrust: 2,
            unresolved: 3,
            rematch: { [Difficulty.Easy]: 3, [Difficulty.Normal]: 7, [Difficulty.Hard]: 7, [Difficulty.Realist]: 7 },
            consistency: 2,
        },

        contestFraudCapacityMin: 30,
        contestMilitaryLoyaltyMin: 60,

        prisonCorruptionThreshold: 60,
        prisonChance: 40,
        assassinationMafiaThreshold: 50,
        assassinationLossChance: 25,
        exileForeignRelationsMin: 50,
    },

    // ── Event Weights ──────────────────────
    eventWeights: {
        economicCrisisBase: 60,
        economicCrisisFactor: 2,
        inflationCrisisThreshold: 10,
        inflationCrisisFactor: 3,

        militaryUnrestBase: 60,
        militaryUnrestFactor: 2.5,

        publicProtestBase: 60,
        publicProtestFactor: 2,
        publicProtestUnemploymentThreshold: 12,
        publicProtestUnemploymentFactor: 2,

        corruptionScandalBase: 40,
        corruptionScandalFactor: 2,
        corruptionMediaSuppression: 0.5,

        foreignPressureBase: 50,
        foreignPressureFactor: 2,

        mafiaDemandBase: 25,
        mafiaDemandFactor: 2,

        deepStateMoveBase: 30,
        deepStateMoveFactor: 2,

        opportunityStabilityBase: 50,
        opportunityStabilityFactor: 1.5,
        opportunityEconomyBase: 50,
        opportunityEconomyFactor: 1,

        naturalDisasterConstant: 10,
        electionSeasonWeight: 50,
    },

    // ── Impact Modifiers ───────────────────
    impact: {
        corruptionAmplifier: 0.005,               // BALANCE: 0.008→0.005 (yolsuzluk daha az katlayıcı)
        stabilityDampener: 0.005,                 // BALANCE: 0.004→0.005 (istikrar daha koruyucu)
    },

    // ── Severity Multipliers ──────────────
    severityMultiplier: {
        1: 1.0,
        2: 1.15,                                  // BALANCE: 1.2→1.15
        3: 1.3,                                   // BALANCE: 1.5→1.3
        4: 1.6,                                   // BALANCE: 2.0→1.6
    } as Record<number, number>,

    // ── Cascading Effects ─────────────────
    cascading: {
        threshold: 8,                             // BALANCE: 6→8 (daha az cascade tetikleme)
        economy_to_support: 0.2,                  // BALANCE: 0.3→0.2
        economy_to_stability: 0.15,               // BALANCE: 0.2→0.15
        support_to_stability: 0.25,               // BALANCE: 0.35→0.25
        support_to_coupRisk: 0.10,                // BALANCE: 0.15→0.10
        foreignRelations_to_economy: 0.15,        // BALANCE: 0.2→0.15
        corruption_to_support: -0.20,             // BALANCE: -0.25→-0.20
        militaryLoyalty_to_stability: 0.15,        // BALANCE: 0.2→0.15
    },

    // ── Military Spending ──────────────────
    military: {
        neutralSpending: 15,
        loyaltyFactor: 0.8,
        overspendThreshold: 25,
        overspendEconomyPenalty: 0.5,
        overspendSupportPenalty: 0.3,
    },

    // ── Metric Interaction Matrix ──────────
    // How a 10-point change in row affects column per turn
    // NERFED: ~50% weaker to prevent snowball death spirals
    metricInteraction: {
        economy: { economy: 0, support: 0.25, stability: 0.15, corruption: -0.15, military: 0, foreign: 0.10 },
        support: { economy: 0.10, support: 0, stability: 0.25, corruption: -0.20, military: 0.10, foreign: 0 },
        stability: { economy: 0.15, support: 0.15, stability: 0, corruption: -0.20, military: 0.15, foreign: 0.10 },
        corruption: { economy: -0.25, support: -0.25, stability: -0.25, corruption: 0, military: -0.10, foreign: -0.15 },
        military: { economy: 0, support: -0.10, stability: 0.15, corruption: 0.10, military: 0, foreign: -0.10 },
        foreign: { economy: 0.15, support: 0, stability: 0.10, corruption: -0.10, military: -0.10, foreign: 0 },
    },

    // ── Scoring ────────────────────────────
    scoring: {
        yearsMultiplier: 10,
        avgEconomyMultiplier: 2,
        avgSupportMultiplier: 2,
        avgAntiCorruptionMultiplier: 1.5,
        avgStabilityMultiplier: 1.5,
        warPenalty: 50,
        failedCoupPenalty: 25,
        endingBonus: {
            [EndingType.TheReformer]: 200,
            [EndingType.EternalPresident]: 100,
            [EndingType.PeacefulTransfer]: 50,
            [EndingType.Exile]: 0,
            [EndingType.Escaped]: 25,
            [EndingType.PeoplesRevolution]: -50,
            [EndingType.MilitaryCoup]: -100,
            [EndingType.EconomicCollapse]: -100,
            [EndingType.Prison]: -75,
            [EndingType.Assassinated]: -150,
            [EndingType.MafiaState]: -200,
            [EndingType.DeepStatePuppet]: -100,
            [EndingType.WarDefeat]: -125,
        },
    },

    // ── Difficulty Multipliers ─────────────
    difficulty: {
        [Difficulty.Easy]: { positiveMul: 1.2, negativeMul: 0.8 },
        [Difficulty.Normal]: { positiveMul: 1.0, negativeMul: 1.0 },
        [Difficulty.Hard]: { positiveMul: 0.8, negativeMul: 1.2 },
        [Difficulty.Realist]: { positiveMul: 0.9, negativeMul: 1.1 },
    },

    // ── Game Constants ─────────────────────
    constants: {
        electionInterval: 5,                      // BALANCE: 4→5 (daha uzun dönemler)
        maxYears: 40,                             // BALANCE: 30→40 (daha uzun oyun)
        eternalPresidentThreshold: 25,            // BALANCE: 20→25
        reformerMinTerms: 2,
        reformerMaxCorruption: 25,                // BALANCE: 20→25 (daha ulaşılır hedef)
        reformerMinEconomy: 65,                   // BALANCE: 70→65
        reformerMinStability: 65,                 // BALANCE: 70→65
        economicCollapseThreshold: 10,            // BALANCE: 15→10 (daha düşük eşik)
        economicCollapseConsecutiveYears: 3,      // BALANCE: 2→3 (daha sabırlı)
        startingYear: 2024,
    },
} as const;
