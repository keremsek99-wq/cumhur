// ─────────────────────────────────────────
// Cumhur v2 — Mafia Engine v2
// Boss AI, deal consequences, exposure,
// mafia state takeover check
// ─────────────────────────────────────────

import { GameState, MafiaBoss, clamp } from './types';
import { BALANCE } from './balanceConfig';

// ── Boss Power Drift ────────────────────

export function calcBossPowerDrift(boss: MafiaBoss, state: GameState): number {
    if (!boss.alive || boss.imprisoned) return -2; // power decays when inactive

    let drift = 0;

    // Bosses with deals grow stronger
    drift += boss.dealsCount * 0.5;

    // High corruption environment benefits mafia
    if (state.political.corruption > 50) drift += 1;

    // Low stability creates opportunities
    if (state.political.stability < 40) drift += 2;

    // Intelligence pressure weakens bosses
    drift -= state.hidden.intelligencePower * 0.03;

    // Natural power struggle between bosses
    drift += (Math.random() - 0.5) * 3;

    return clamp(drift, -5, 5);
}

// ── Boss Threat Behavior ────────────────
// Bosses threaten the player if relationship is bad

export function calcBossThreatChance(boss: MafiaBoss, state: GameState): number {
    if (!boss.alive || boss.imprisoned) return 0;

    let chance = 0;

    // Negative relationship increases threats
    if (boss.relationship < -20) chance += Math.abs(boss.relationship) * 0.5;

    // Powerful bosses are more dangerous
    chance += boss.power * 0.2;

    // Previous rejections increase aggression
    chance += boss.threatsCount * 5;

    return clamp(chance, 0, 100);
}

// ── Exposure Risk Calculation ───────────

export function calcExposureRisk(state: GameState): number {
    const mafia = state.mafia;
    const totalDeals = mafia.bosses.reduce((s, b) => s + b.dealsCount, 0);
    if (totalDeals === 0) return 0;

    let risk = mafia.exposureRisk;

    // Each deal increases base risk
    risk += totalDeals * 2;

    // Press freedom increases exposure risk (media investigations)
    risk += state.public.pressFreedom * 0.3;

    // Intelligence can uncover your deals
    risk += state.hidden.intelligencePower * 0.1;

    // Media control reduces exposure
    risk -= state.political.mediaControl * 0.2;

    return clamp(risk, 0, 100);
}

// ── Mafia Takeover Check ────────────────

export function isMafiaTakeover(state: GameState): boolean {
    return state.hidden.mafiaPower >= BALANCE.mafia.mafiaStateThreshold;
}

// ── Master Mafia Update ─────────────────

export function updateMafia(state: GameState): GameState {
    const s = structuredClone(state);

    // 1. Update each boss's power
    s.mafia.bosses = s.mafia.bosses.map(boss => ({
        ...boss,
        power: clamp(boss.power + calcBossPowerDrift(boss, state), 0, 100),
    }));

    // 2. Update global mafia power
    const alivePower = s.mafia.bosses
        .filter(b => b.alive && !b.imprisoned)
        .reduce((sum, b) => sum + b.power, 0);
    s.mafia.globalMafiaPower = clamp(Math.round(alivePower / 3), 0, 100);

    // 3. Update exposure risk
    s.mafia.exposureRisk = calcExposureRisk(s);

    // 4. Boss threats → assassination risk
    const totalThreatChance = s.mafia.bosses
        .filter(b => b.alive && !b.imprisoned && (b.relationship < -20 || b.threatsCount > 0))
        .reduce((sum, b) => sum + calcBossThreatChance(b, state), 0);

    s.hidden.assassinationRisk = clamp(
        s.hidden.assassinationRisk + totalThreatChance * 0.15,
        0, 100
    );

    // 5. Mafia power affects corruption
    if (s.mafia.globalMafiaPower > 50) {
        s.political.corruption = clamp(
            s.political.corruption + (s.mafia.globalMafiaPower - 50) * 0.1,
            0, 100
        );
    }

    // 6. Hidden metric: total mafia deals
    s.hidden.totalMafiaDeals = s.mafia.bosses.reduce((sum, b) => sum + b.dealsCount, 0);

    return s;
}

// ── Warnings ────────────────────────────

export function getMafiaWarnings(state: GameState): string[] {
    const warnings: string[] = [];

    if (state.mafia.globalMafiaPower > 70) {
        warnings.push('🕶️ Mafya gücü tehlikeli seviyede! Devlet ele geçirilme riski.');
    }

    if (state.mafia.exposureRisk > 60) {
        warnings.push('📰 Mafya bağlantılarınız ifşa edilme riski altında!');
    }

    const hostileBosses = state.mafia.bosses.filter(b => b.alive && !b.imprisoned && b.relationship < -30);
    if (hostileBosses.length > 0) {
        warnings.push(`☠️ ${hostileBosses.length} mafya patronu size düşman — suikast riski!`);
    }

    return warnings;
}
