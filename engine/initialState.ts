// ─────────────────────────────────────────
// Cumhur v2 — Başlangıç State (Türkiye)
// Tüm sistemlerin başlangıç değerleri
// ─────────────────────────────────────────

import {
    GameState,
    Difficulty,
    CentralBankType,
    WarStatus,
    ProtestSeverity,
    CentralBankState,
    OffshoreState,
    MafiaState,
    DiplomacyState,
    MilitaryState,
    PublicState,
    LetterState,
    EscapePlan,
} from './types';
import { BALANCE } from './balanceConfig';

// ── Merkez Bankası Başlangıç ────────────────

function createCentralBank(): CentralBankState {
    return {
        interestRate: 25,
        moneyPrinted: 0,
        governorType: CentralBankType.Independent,
        governorName: 'Mehmet Yılmaz',
        lastRateChange: 2024,
        reservesUSD: 95,
    };
}

// ── Offshore Başlangıç ──────────────────────

function createOffshore(): OffshoreState {
    return {
        accounts: [
            { id: 'swiss', country: 'switzerland', label: 'İsviçre Hesabı', balance: 0, discoveryRisk: 5 },
            { id: 'cayman', country: 'cayman', label: 'Cayman Hesabı', balance: 0, discoveryRisk: 3 },
            { id: 'dubai', country: 'dubai', label: 'Dubai Hesabı', balance: 0, discoveryRisk: 8 },
        ],
        totalTransferred: 0,
        timesInvestigated: 0,
        isUnderInvestigation: false,
    };
}

// ── Mafya Başlangıç ─────────────────────────

function createMafia(): MafiaState {
    return {
        bosses: [
            {
                id: 'sedat',
                name: 'Sedat Bey',
                title: 'İstanbul Baronu',
                domain: 'İnşaat & Uyuşturucu',
                power: 60,
                relationship: 0,
                alive: true,
                imprisoned: false,
                lastMeeting: null,
                dealsCount: 0,
                threatsCount: 0,
            },
            {
                id: 'alaattin',
                name: 'Alaattin Abi',
                title: 'Güneydoğu Kralı',
                domain: 'Silah Kaçakçılığı',
                power: 45,
                relationship: 0,
                alive: true,
                imprisoned: false,
                lastMeeting: null,
                dealsCount: 0,
                threatsCount: 0,
            },
            {
                id: 'haluk',
                name: 'Haluk Paşa',
                title: 'Emekli General',
                domain: 'Devlet İhaleleri',
                power: 35,
                relationship: 10,
                alive: true,
                imprisoned: false,
                lastMeeting: null,
                dealsCount: 0,
                threatsCount: 0,
            },
        ],
        globalMafiaPower: 40,
        lastDealYear: null,
        exposureRisk: 10,
    };
}

// ── Diplomasi Başlangıç ─────────────────────

function createDiplomacy(): DiplomacyState {
    return {
        countries: [
            { countryId: 'usa', name: 'ABD', flag: '🇺🇸', relation: 55, tradeVolume: 20, hasAlliance: true, hasSanctions: false, hasTradeAgreement: true, isAtWar: false, warStatus: WarStatus.Peace },
            { countryId: 'russia', name: 'Rusya', flag: '🇷🇺', relation: 40, tradeVolume: 35, hasAlliance: false, hasSanctions: false, hasTradeAgreement: true, isAtWar: false, warStatus: WarStatus.Peace },
            { countryId: 'china', name: 'Çin', flag: '🇨🇳', relation: 45, tradeVolume: 25, hasAlliance: false, hasSanctions: false, hasTradeAgreement: true, isAtWar: false, warStatus: WarStatus.Peace },
            { countryId: 'germany', name: 'Almanya', flag: '🇩🇪', relation: 60, tradeVolume: 40, hasAlliance: true, hasSanctions: false, hasTradeAgreement: true, isAtWar: false, warStatus: WarStatus.Peace },
            { countryId: 'france', name: 'Fransa', flag: '🇫🇷', relation: 45, tradeVolume: 15, hasAlliance: true, hasSanctions: false, hasTradeAgreement: true, isAtWar: false, warStatus: WarStatus.Peace },
            { countryId: 'uk', name: 'Birleşik Krallık', flag: '🇬🇧', relation: 50, tradeVolume: 12, hasAlliance: true, hasSanctions: false, hasTradeAgreement: true, isAtWar: false, warStatus: WarStatus.Peace },
            { countryId: 'iran', name: 'İran', flag: '🇮🇷', relation: 35, tradeVolume: 10, hasAlliance: false, hasSanctions: false, hasTradeAgreement: false, isAtWar: false, warStatus: WarStatus.Peace },
            { countryId: 'syria', name: 'Suriye', flag: '🇸🇾', relation: -20, tradeVolume: 1, hasAlliance: false, hasSanctions: false, hasTradeAgreement: false, isAtWar: false, warStatus: WarStatus.Tension },
            { countryId: 'greece', name: 'Yunanistan', flag: '🇬🇷', relation: 15, tradeVolume: 5, hasAlliance: true, hasSanctions: false, hasTradeAgreement: true, isAtWar: false, warStatus: WarStatus.Peace },
            { countryId: 'egypt', name: 'Mısır', flag: '🇪🇬', relation: 30, tradeVolume: 8, hasAlliance: false, hasSanctions: false, hasTradeAgreement: false, isAtWar: false, warStatus: WarStatus.Peace },
            { countryId: 'israel', name: 'İsrail', flag: '🇮🇱', relation: -10, tradeVolume: 5, hasAlliance: false, hasSanctions: false, hasTradeAgreement: false, isAtWar: false, warStatus: WarStatus.Peace },
            { countryId: 'saudiArabia', name: 'Suudi Arabistan', flag: '🇸🇦', relation: 40, tradeVolume: 12, hasAlliance: false, hasSanctions: false, hasTradeAgreement: true, isAtWar: false, warStatus: WarStatus.Peace },
            { countryId: 'uae', name: 'BAE', flag: '🇦🇪', relation: 45, tradeVolume: 15, hasAlliance: false, hasSanctions: false, hasTradeAgreement: true, isAtWar: false, warStatus: WarStatus.Peace },
            { countryId: 'azerbaijan', name: 'Azerbaycan', flag: '🇦🇿', relation: 85, tradeVolume: 8, hasAlliance: true, hasSanctions: false, hasTradeAgreement: true, isAtWar: false, warStatus: WarStatus.Peace },
            { countryId: 'ukraine', name: 'Ukrayna', flag: '🇺🇦', relation: 55, tradeVolume: 6, hasAlliance: false, hasSanctions: false, hasTradeAgreement: true, isAtWar: false, warStatus: WarStatus.Peace },
        ],
        euMembership: 15,
        natoStanding: 70,
        unReputation: 55,
        activeSanctions: 0,
    };
}

// ── Ordu Başlangıç ──────────────────────────

function createMilitary(): MilitaryState {
    return {
        armyStrength: 75,
        armyLoyalty: 65,
        coupRisk: 15,
        activeWars: [],
        completedOperations: 0,
        totalCasualties: 0,
    };
}

// ── Halk Başlangıç ──────────────────────────

function createPublic(): PublicState {
    return {
        support: 55,
        mood: 'nötr',
        activeProtests: [],
        revoltRisk: 10,
        totalProtests: 0,
        pressFreedom: 40,
        electionConfidence: 50,
    };
}

// ── Mektup Başlangıç ────────────────────────

function createLetters(): LetterState {
    return {
        inbox: [
            {
                id: 'welcome_usa',
                fromCountryId: 'usa',
                fromCountryName: 'ABD',
                fromFlag: '🇺🇸',
                type: 'congratulation' as any,
                title: 'Tebrikler Sayın Cumhurbaşkanı',
                content: 'ABD Başkanı olarak yeni göreviniz için tebriklerimi sunarım. İlişkilerimizin güçlenmesini umuyoruz. NATO ittifakımız önemini korumaktadır.',
                year: 2024,
                isRead: false,
                isReplied: false,
                options: [
                    { id: 'warm', label: 'Sıcak karşıla', description: 'İlişkileri güçlendir', effects: { foreignRelations: 5 } },
                    { id: 'formal', label: 'Resmi cevap', description: 'Protokol gereği', effects: {} },
                    { id: 'cold', label: 'Soğuk karşıla', description: 'Bağımsızlığı vurgula', effects: { foreignRelations: -3 } },
                ],
            },
            {
                id: 'welcome_russia',
                fromCountryId: 'russia',
                fromCountryName: 'Rusya',
                fromFlag: '🇷🇺',
                type: 'trade_offer' as any,
                title: 'Enerji İşbirliği Teklifi',
                content: 'Sayın Cumhurbaşkanı, doğalgaz tedarikinde özel fiyat teklifimiz bulunmaktadır. Karşılığında S-400 anlaşmasının devamını bekliyoruz.',
                year: 2024,
                isRead: false,
                isReplied: false,
                options: [
                    { id: 'accept', label: 'Kabul et', description: 'Ucuz enerji ama NATO gerilimi', effects: { economy: 5, foreignRelations: -8 } },
                    { id: 'negotiate', label: 'Müzakere et', description: 'Daha iyi şartlar iste', effects: { economy: 2, foreignRelations: -3 } },
                    { id: 'decline', label: 'Reddet', description: 'NATO\'ya sadık kal', effects: { foreignRelations: 5 } },
                ],
            },
        ],
        archived: [],
        unreadCount: 2,
    };
}

// ── Kaçış Planı Başlangıç ───────────────────

function createEscapePlan(): EscapePlan {
    return {
        isPreparado: false,
        targetCountry: 'uae',
        preparationLevel: 0,
        interpolRisk: 5,
        estimatedWealth: 0,
    };
}

// ── Zorluk Modifierleri ─────────────────────

function getDifficultyModifiers(difficulty: Difficulty) {
    switch (difficulty) {
        case Difficulty.Easy:
            return { econ: 6, support: 6, military: 6, corruption: -4 };
        case Difficulty.Hard:
            return { econ: -2, support: -2, military: -4, corruption: 3 };
        case Difficulty.Realist:
            return { econ: -6, support: -7, military: -7, corruption: 6 };
        default:
            return { econ: 0, support: 0, military: 0, corruption: 0 };
    }
}

// ── Ana createInitialState ──────────────────

export function createInitialState(
    difficulty: Difficulty = Difficulty.Normal,
    playerName: string = 'Lider',
    partyId: string = 'pragmatist',
    advisorIds: string[] = [],
): GameState {
    const mods = getDifficultyModifiers(difficulty);

    const state: GameState = {
        meta: {
            version: '2.0.0',
            saveId: `save_${Date.now()}`,
            countryName: 'Türkiye Cumhuriyeti',
            playerName,
            currentYear: BALANCE.constants.startingYear,
            yearsInPower: 0,
            termNumber: 1,
            nextElectionYear: BALANCE.constants.startingYear + BALANCE.constants.electionInterval - 1,
            gameOver: false,
            difficulty,
            partyId,
            advisorIds,
        },
        economy: {
            score: 50 + mods.econ,
            gdp: 905_000_000_000,  // ~905 milyar $ (Türkiye GSYİH)
            gdpGrowthRate: 4.0,
            inflation: 65.0,  // Gerçekçi Türkiye enflasyonu
            unemployment: 10.5,
            budgetBalance: -3.5,
            militarySpending: 15,
            socialSpending: 12,
            debtToGdpRatio: 35,
            tradeBalance: -5.2,
        },
        centralBank: createCentralBank(),
        offshore: createOffshore(),
        political: {
            publicSupport: 55 + mods.support,
            stability: 55,                           // BALANCE: 50→55
            corruption: 35 + mods.corruption,         // BALANCE: 45→35
            militaryLoyalty: 65 + mods.military,
            foreignRelations: 55,                     // BALANCE: 50→55
            mediaControl: 55,
            pressFreedom: 45,                          // BALANCE: 40→45
        },
        hidden: {
            mafiaPower: 20,                           // BALANCE: 40→20
            deepStatePressure: 15,                    // BALANCE: 35→15
            intelligencePower: 55,                    // BALANCE: 50→55
            assassinationRisk: 0, // Earned threat, added to structural risk
            electoralFraudCapacity: 15,               // BALANCE: 25→15
            consecutiveBadYears: 0,
            totalMafiaDeals: 0,
            totalReformsBlocked: 0,
        },
        mafia: createMafia(),
        diplomacy: createDiplomacy(),
        military: createMilitary(),
        public: createPublic(),
        letters: createLetters(),
        escapePlan: createEscapePlan(),
        yearlyModifiers: {
            economyModifier: 0,
            supportModifier: 0,
            stabilityModifier: 0,
            corruptionModifier: 0,
            militaryModifier: 0,
            foreignModifier: 0,
        },
        hiddenEffectQueue: [],
        history: {
            economyHistory: [50 + mods.econ],
            supportHistory: [55 + mods.support],
            stabilityHistory: [55],                  // BALANCE: match new starting stability
            corruptionHistory: [35 + mods.corruption], // BALANCE: match new starting corruption
        },
        eventHistory: [],
        elections: [],
        crisisLog: {
            coupAttempts: 0,
            revolutionAttempts: 0,
            assassinationAttempts: 0,
            failedCoups: 0,
            economicCrises: 0,
            warsStarted: 0,
            warsCurrent: 0,
            protestsSuppressed: 0,
        },
        settings: {
            militarySpending: 15,
            socialSpending: 12,
            pressureFreedom: false,
            intelligenceFunding: 'medium',
        },
        actionPoints: {
            current: 3,
            max: 3,
            cooldowns: {},
        },
    };

    // Parti bonusları
    switch (partyId) {
        case 'reform':
            state.political.foreignRelations += 10;
            break;
        case 'populist':
            state.political.publicSupport += 10;
            break;
        case 'nationalist':
            state.political.militaryLoyalty += 10;
            break;
        case 'pragmatist':
            state.economy.score += 5;
            state.political.stability += 5;
            break;
    }

    state.history.economyHistory[0] = state.economy.score;
    state.history.supportHistory[0] = state.political.publicSupport;
    state.history.stabilityHistory[0] = state.political.stability;
    state.public.support = state.political.publicSupport;
    state.military.armyLoyalty = state.political.militaryLoyalty;
    return state;
}
