// ─────────────────────────────────────────
// Cumhur v2 — Diplomacy & War Engine
// Country relations, org standings,
// war management, sanctions
// ─────────────────────────────────────────

import { GameState, CountryRelation, WarStatus, clamp } from './types';

// ── Relation Drift (per turn) ────────────
// Relations naturally drift toward a baseline

export function calcRelationDrift(country: CountryRelation, state: GameState): number {
    // Allies drift slowly toward 0 (neutral), enemies drift faster
    const baseline = 0;
    const diff = country.relation - baseline;
    let drift = -diff * 0.05; // 5% toward neutral per turn

    // Sanctions worsen relations
    if (country.hasSanctions) drift -= 3;

    // War massively damages relations
    if (country.isAtWar) drift -= 10;

    // Trade agreements improve relations
    if (country.hasTradeAgreement) drift += 1;

    // Alliance stabilizes
    if (country.hasAlliance) drift += 2;

    return drift;
}

// ── EU Membership Progress ──────────────

export function calcEUProgress(state: GameState): number {
    const d = state.diplomacy;
    let delta = 0;

    // Positive factors
    if (state.political.corruption < 30) delta += 1;
    if (state.political.foreignRelations > 60) delta += 0.5;
    if (state.political.stability > 60) delta += 0.5;
    if (state.public.pressFreedom > 60) delta += 1;

    // Negative factors
    if (state.political.corruption > 60) delta -= 2;
    if (state.public.pressFreedom < 30) delta -= 2;
    if (state.political.stability < 30) delta -= 1;

    // Active wars block progress
    const atWar = d.countries.some(c => c.isAtWar);
    if (atWar) delta -= 5;

    return delta;
}

// ── NATO Standing ───────────────────────

export function calcNATOStanding(state: GameState): number {
    let delta = 0;

    // Military spending boosts NATO standing
    if (state.economy.militarySpending > 20) delta += 1;

    // Foreign relations with NATO allies
    const natoAllies = ['usa', 'uk', 'germany', 'france'];
    const allyRelations = state.diplomacy.countries
        .filter(c => natoAllies.includes(c.countryId))
        .map(c => c.relation);

    const avgRelation = allyRelations.reduce((s, r) => s + r, 0) / Math.max(allyRelations.length, 1);
    if (avgRelation > 30) delta += 1;
    if (avgRelation < -20) delta -= 2;

    // Buying Russian weapons hurts NATO
    const russiaRelation = state.diplomacy.countries.find(c => c.countryId === 'russia');
    if (russiaRelation && russiaRelation.hasTradeAgreement) delta -= 1;

    return delta;
}

// ── War Effects (per turn) ──────────────

export interface WarTurnResult {
    casualtiesDelta: number;
    economyDrag: number;
    supportDelta: number;
    militaryLoyaltyDelta: number;
    warProgression: number; // positive = winning
}

export function calcWarEffects(state: GameState): WarTurnResult {
    const wars = state.diplomacy.countries.filter(c => c.isAtWar);
    if (wars.length === 0) {
        return { casualtiesDelta: 0, economyDrag: 0, supportDelta: 0, militaryLoyaltyDelta: 0, warProgression: 0 };
    }

    const spending = state.economy.militarySpending;
    const loyalty = state.political.militaryLoyalty;

    const result: WarTurnResult = {
        // Casualties per war front
        casualtiesDelta: wars.length * (150 + Math.random() * 200),
        // Each war drains economy
        economyDrag: -wars.length * 3,
        // Public opinion shifts based on war duration
        supportDelta: wars.length > 1 ? -5 : -2,
        // Military happy if well-funded in wartime
        militaryLoyaltyDelta: spending > 20 ? 2 : -3,
        // War progression: higher spending + loyalty = better odds
        warProgression: (spending - 15) * 0.5 + (loyalty - 50) * 0.3 + (Math.random() - 0.5) * 20,
    };

    return result;
}

// ── Sanctions Impact ────────────────────

export function calcSanctionsImpact(state: GameState): {
    economyDrag: number;
    tradeReduction: number;
    foreignRelationsDelta: number;
} {
    const sanctioning = state.diplomacy.countries.filter(c => c.hasSanctions);
    if (sanctioning.length === 0) {
        return { economyDrag: 0, tradeReduction: 0, foreignRelationsDelta: 0 };
    }

    // Major power sanctions hurt more
    const majorPowers = ['usa', 'china', 'germany', 'uk', 'france'];
    const majorSanctions = sanctioning.filter(c => majorPowers.includes(c.countryId)).length;

    return {
        economyDrag: -(sanctioning.length * 1.5 + majorSanctions * 3),
        tradeReduction: sanctioning.length * 5 + majorSanctions * 10,
        foreignRelationsDelta: -sanctioning.length * 2,
    };
}

// ── Master Diplomacy Update ─────────────

export function updateDiplomacy(state: GameState): GameState {
    const s = structuredClone(state);

    // 1. Update country relations drift
    s.diplomacy.countries = s.diplomacy.countries.map(c => ({
        ...c,
        relation: clamp(c.relation + calcRelationDrift(c, state), -100, 100),
    }));

    // 2. Update org standings
    s.diplomacy.euMembership = clamp(s.diplomacy.euMembership + calcEUProgress(state), 0, 100);
    s.diplomacy.natoStanding = clamp(s.diplomacy.natoStanding + calcNATOStanding(state), 0, 100);

    // 3. UN reputation follows aggregate relations
    const avgRelation = s.diplomacy.countries.reduce((sum, c) => sum + c.relation, 0) / s.diplomacy.countries.length;
    s.diplomacy.unReputation = clamp(50 + avgRelation * 0.5, 0, 100);

    // 4. Apply war effects
    const warEffects = calcWarEffects(state);
    s.economy.score = clamp(s.economy.score + warEffects.economyDrag, 0, 100);
    s.political.publicSupport = clamp(s.political.publicSupport + warEffects.supportDelta, 0, 100);
    s.political.militaryLoyalty = clamp(s.political.militaryLoyalty + warEffects.militaryLoyaltyDelta, 0, 100);
    s.military.totalCasualties += warEffects.casualtiesDelta;

    // 5. Apply sanctions impact
    const sanctionEffects = calcSanctionsImpact(state);
    s.economy.score = clamp(s.economy.score + sanctionEffects.economyDrag, 0, 100);
    s.political.foreignRelations = clamp(s.political.foreignRelations + sanctionEffects.foreignRelationsDelta, 0, 100);

    // 6. Composite foreign relations from avg country relations
    s.political.foreignRelations = clamp(
        s.political.foreignRelations * 0.7 + (50 + avgRelation * 0.5) * 0.3,
        0, 100
    );

    return s;
}

// ── Warnings ────────────────────────────

export function getDiplomacyWarnings(state: GameState): string[] {
    const warnings: string[] = [];

    const wars = state.diplomacy.countries.filter(c => c.isAtWar);
    if (wars.length > 0) {
        warnings.push(`⚔️ ${wars.length} aktif savaş cephesi! Kayıplar artıyor.`);
    }

    const sanctions = state.diplomacy.countries.filter(c => c.hasSanctions);
    if (sanctions.length >= 3) {
        warnings.push(`🚫 ${sanctions.length} ülkeden yaptırım! Ekonomi ciddi baskı altında.`);
    }

    if (state.diplomacy.natoStanding < 20) {
        warnings.push('🛡️ NATO duruşu kritik — ittifaktan atılma riski!');
    }

    const hostileCount = state.diplomacy.countries.filter(c => c.relation < -50).length;
    if (hostileCount >= 5) {
        warnings.push('🌍 Uluslararası izolasyon riski — çok sayıda düşman ülke!');
    }

    return warnings;
}
