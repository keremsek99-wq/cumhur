// ─────────────────────────────────────────
// Cumhur v2 — Escape Engine
// Preparation, execution, risk calculation
// for the leader's escape plan
// ─────────────────────────────────────────

import { GameState, clamp } from './types';

// ── Best Escape Country ─────────────────

interface EscapeDestination {
    country: string;
    label: string;
    flag: string;
    successBonus: number;
    requiresRelation: number; // min relation to accept you
}

const ESCAPE_DESTINATIONS: EscapeDestination[] = [
    { country: 'uae', label: 'BAE', flag: '🇦🇪', successBonus: 15, requiresRelation: 10 },
    { country: 'azerbaijan', label: 'Azerbaycan', flag: '🇦🇿', successBonus: 10, requiresRelation: 0 },
    { country: 'russia', label: 'Rusya', flag: '🇷🇺', successBonus: 5, requiresRelation: -10 },
    { country: 'uk', label: 'İngiltere', flag: '🇬🇧', successBonus: 20, requiresRelation: 30 },
    { country: 'usa', label: 'ABD', flag: '🇺🇸', successBonus: 25, requiresRelation: 40 },
];

export function getBestEscapeCountry(state: GameState): {
    country: string;
    label: string;
    flag: string;
    chance: number;
} {
    let best: { country: string; label: string; flag: string; chance: number } = {
        country: 'none',
        label: 'Yok',
        flag: '🚫',
        chance: 0,
    };

    for (const dest of ESCAPE_DESTINATIONS) {
        const countryRelation = state.diplomacy.countries.find(c => c.countryId === dest.country);
        if (!countryRelation || countryRelation.isAtWar || countryRelation.hasSanctions) continue;
        const relation = countryRelation.relation;

        if (relation < dest.requiresRelation) continue;

        const baseChance = 30 + dest.successBonus + (relation - dest.requiresRelation) * 0.5;
        const chance = clamp(baseChance, 0, 95);

        if (chance > best.chance) {
            best = { country: dest.country, label: dest.label, flag: dest.flag, chance };
        }
    }

    return best;
}

// ── Interpol Risk ───────────────────────

export function calcInterpolRisk(state: GameState): number {
    let risk = 10; // base risk

    // Offshore accounts massively increase Interpol interest
    risk += state.offshore.totalTransferred * 0.5;

    // Corruption investigations
    if (state.offshore.isUnderInvestigation) risk += 20;
    risk += state.offshore.timesInvestigated * 5;

    // High corruption widely known
    if (state.political.corruption > 70) risk += 15;

    // Mafia connections
    risk += state.mafia.bosses.reduce((s, b) => s + b.dealsCount, 0) * 3;

    // Press freedom: higher means scandals are more public → Interpol notices
    risk += state.public.pressFreedom * 0.2;

    // Western relations: strong relations mean more oversight
    const westernCountries = ['usa', 'uk', 'germany', 'france'];
    const westernRelations = state.diplomacy.countries
        .filter(c => westernCountries.includes(c.countryId))
        .map(c => c.relation);
    const avgWestern = westernRelations.reduce((s, r) => s + r, 0) / Math.max(westernRelations.length, 1);
    // Paradox: good Western relations = more legal pressure
    if (avgWestern > 30) risk += 10;

    return clamp(risk, 0, 100);
}

// ── Escape Preparation Level ────────────

export function calcPreparationLevel(state: GameState): number {
    let prep = state.escapePlan.preparationLevel;

    // Each offshore dollar helps preparation
    prep += state.offshore.totalTransferred * 0.3;

    // Intelligence helps plan routes
    prep += state.hidden.intelligencePower * 0.2;

    // Military loyalty helps — loyal military won't block you
    prep += (state.political.militaryLoyalty - 50) * 0.1;

    return clamp(prep, 0, 100);
}

// ── Escape Success Calculation ──────────

export interface EscapeResult {
    attempted: boolean;
    succeeded: boolean;
    destination: string;
    interpolCaught: boolean;
    offshoreSeized: boolean;
}

export function calcEscapeChance(state: GameState): number {
    const preparation = calcPreparationLevel(state);
    const interpolRisk = calcInterpolRisk(state);
    const bestDest = getBestEscapeCountry(state);

    if (bestDest.country === 'none') return 0;

    // Base success chance from destination + preparation
    let successChance = bestDest.chance * 0.5 + preparation * 0.5;

    // Interpol risk reduces success
    successChance -= interpolRisk * 0.3;

    // Military: loyal forces won't stop you
    if (state.political.militaryLoyalty > 60) successChance += 10;
    if (state.political.militaryLoyalty < 30) successChance -= 20;

    // Chaos helps escape (nobody watching)
    if (state.political.stability < 20) successChance += 10;

    return Math.round(clamp(successChance, 5, 95));
}

export function attemptEscape(state: GameState): EscapeResult {
    const successChance = calcEscapeChance(state);
    if (!successChance) {
        return {
            attempted: true,
            succeeded: false,
            destination: 'Hiçbir ülke kabul etmedi',
            interpolCaught: false,
            offshoreSeized: false,
        };
    }
    const bestDest = getBestEscapeCountry(state);
    const interpolRisk = calcInterpolRisk(state);

    const roll = Math.random() * 100;
    const succeeded = roll < successChance;
    const interpolCaught = !succeeded && roll > 100 - interpolRisk * 0.5;
    const offshoreSeized = interpolCaught || (Math.random() * 100 < interpolRisk * 0.3);

    return {
        attempted: true,
        succeeded,
        destination: bestDest.label,
        interpolCaught,
        offshoreSeized,
    };
}

// ── Warnings ────────────────────────────

export function getEscapeWarnings(state: GameState): string[] {
    const warnings: string[] = [];

    const interpol = calcInterpolRisk(state);
    if (interpol > 60) {
        warnings.push('🚨 Interpol risk çok yüksek — kaçış zorlaşıyor!');
    }

    const bestDest = getBestEscapeCountry(state);
    if (bestDest.country === 'none') {
        warnings.push('🚫 Hiçbir ülke sizi kabul etmiyor — ilişkileri düzeltin!');
    }

    const prep = calcPreparationLevel(state);
    if (prep < 30) {
        warnings.push('📋 Kaçış planı yetersiz — hazırlık yapın!');
    }

    return warnings;
}
