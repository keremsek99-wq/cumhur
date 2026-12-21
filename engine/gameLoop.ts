// ─────────────────────────────────────────
// Cumhur — Game Loop Orchestrator
// Turn pipeline: Phases 1–7
// ─────────────────────────────────────────

import {
    GameState,
    GameEvent,
    EndingType,
    TurnResult,
    CrisisData,
    CrisisOption,
    CrisisType,
    PendingElection,
    ProtestSeverity,
    clamp,
} from './types';
import { secondTerm } from './secondTerm';
import { BALANCE } from './balanceConfig';
import { updateEconomy } from './economyEngine';
import { calcStability, calcCoupRisk, rollCoupAttempt, rollRevolutionAttempt, getCoupWarning, ignoredProtest } from './riskEngine';
import {
    processHiddenEffectQueue,
    decayHiddenVariables,
    calcAssassinationRisk,
    rollAssassinationAttempt,
    getMafiaWarning,
    getDeepStateWarning,
    getMafiaPhase,
    getDeepStatePhase,
} from './hiddenEngine';
import { selectEvent, applyDecision } from './eventEngine';
import { runElection, calcElectionScore, calcElectionContestChance } from './electionEngine';
import { updateCentralBank, getCentralBankWarnings } from './centralBankEngine';
import { updateDiplomacy, getDiplomacyWarnings } from './diplomacyEngine';
import { updateMafia, getMafiaWarnings } from './mafiaEngineV2';
import { updateLetters } from './letterEngine';

const CONSTS = BALANCE.constants;

// ── Phase 1: Economic Update ─────────────

function phase1_economicUpdate(state: GameState): GameState {
    let s = updateEconomy(state);
    // Central Bank effects applied after base economy
    s = updateCentralBank(s);
    return s;
}

// ── Phase 2: Instability Calculation ─────

function phase2_instabilityCalc(state: GameState): GameState {
    const newState = structuredClone(state);
    // Keep some of the previous decision's effect on stability.
    newState.political.stability = state.political.stability * 0.5 + calcStability(state) * 0.5;
    return newState;
}

// ── Phase 3: Event Generation ────────────

function phase3_eventGeneration(
    state: GameState,
    eventPool: GameEvent[]
): GameEvent | null {
    return selectEvent(state, eventPool);
}

// ── Phase 5: Consequence Application ─────

function phase5_applyDecision(
    state: GameState,
    event: GameEvent,
    choiceId: string
): GameState {
    return applyDecision(state, event, choiceId);
}

// ── Phase 6: End-of-Year Checks ──────────

interface EndOfYearResult {
    state: GameState;
    coupAttempted: boolean;
    coupSucceeded: boolean;
    revolutionAttempted: boolean;
    revolutionSucceeded: boolean;
    assassinationAttempted: boolean;
    assassinationSucceeded: boolean;
    electionResult: import('./types').ElectionResult | null;
    ending: EndingType | null;
}

function phase6_endOfYearChecks(
    state: GameState
): EndOfYearResult {
    let currentState = structuredClone(state);
    let ending: EndingType | null = null;

    // Process hidden effect queue
    currentState = processHiddenEffectQueue(currentState);

    // ── Election Check ──────────────────────
    let electionResult: import('./types').ElectionResult | null = null;
    const isElectionYear =
        currentState.meta.currentYear === currentState.meta.nextElectionYear;

    if (isElectionYear) {
        const outcome = runElection(currentState);
        electionResult = outcome.result;
        currentState.elections.push(outcome.result);

        if (outcome.result.won) {
            currentState.political.publicSupport = clamp(
                currentState.political.publicSupport + BALANCE.election.winSupportBoost,
                0,
                100
            );
            currentState.meta.termNumber += 1;
            currentState.meta.nextElectionYear += CONSTS.electionInterval;
        } else {
            ending = outcome.ending;
        }
    }

    // ── Coup Check ──────────────────────────
    let coupAttempted = false;
    let coupSucceeded = false;
    if (!ending) {
        const coupResult = rollCoupAttempt(currentState);
        coupAttempted = coupResult.attempted;
        coupSucceeded = coupResult.succeeded;

        if (coupResult.attempted) {
            currentState.crisisLog.coupAttempts += 1;
            if (coupResult.succeeded) {
                ending = EndingType.MilitaryCoup;
            } else {
                currentState.crisisLog.failedCoups += 1;
                currentState.political.militaryLoyalty = clamp(
                    currentState.political.militaryLoyalty + coupResult.loyaltyBoost,
                    0,
                    100
                );
                currentState.hidden.intelligencePower = clamp(
                    currentState.hidden.intelligencePower + coupResult.intelligenceBoost,
                    0,
                    100
                );
                currentState.political.publicSupport = clamp(
                    currentState.political.publicSupport + coupResult.supportBoost,
                    0,
                    100
                );
            }
        }
    }

    // ── Revolution Check ────────────────────
    let revolutionAttempted = false;
    let revolutionSucceeded = false;
    if (!ending) {
        const revResult = rollRevolutionAttempt(currentState);
        revolutionAttempted = revResult.attempted;
        revolutionSucceeded = revResult.succeeded;

        if (revResult.attempted) {
            currentState.crisisLog.revolutionAttempts += 1;
            if (revResult.succeeded) {
                ending = EndingType.PeoplesRevolution;
            } else {
                currentState.political.publicSupport = clamp(
                    currentState.political.publicSupport - revResult.supportCost,
                    0,
                    100
                );
                currentState.political.foreignRelations = clamp(
                    currentState.political.foreignRelations - revResult.foreignCost,
                    0,
                    100
                );
                currentState.political.militaryLoyalty = clamp(
                    currentState.political.militaryLoyalty - revResult.militaryCost,
                    0,
                    100
                );
                currentState.political.corruption = clamp(
                    currentState.political.corruption + revResult.corruptionGain,
                    0,
                    100
                );
            }
        }
    }

    // ── Assassination Check ─────────────────
    let assassinationAttempted = false;
    let assassinationSucceeded = false;
    if (!ending) {
        const assResult = rollAssassinationAttempt(currentState);
        assassinationAttempted = assResult.attempted;

        if (assResult.attempted) {
            currentState.crisisLog.assassinationAttempts += 1;
            if (!assResult.survived) {
                assassinationSucceeded = true;
                ending = EndingType.Assassinated;
            } else {
                currentState.political.publicSupport = clamp(
                    currentState.political.publicSupport + assResult.supportBoost,
                    0,
                    100
                );
                currentState.political.militaryLoyalty = clamp(
                    currentState.political.militaryLoyalty + assResult.militaryBoost,
                    0,
                    100
                );
            }
        }
    }

    return {
        state: currentState,
        coupAttempted,
        coupSucceeded,
        revolutionAttempted,
        revolutionSucceeded,
        assassinationAttempted,
        assassinationSucceeded,
        electionResult,
        ending,
    };
}

// ── Phase 7: Advance Year ────────────────

function recordYear(state: GameState): void {
    state.history.economyHistory.push(state.economy.score);
    state.history.supportHistory.push(state.political.publicSupport);
    state.history.stabilityHistory.push(state.political.stability);
    state.history.corruptionHistory.push(state.political.corruption);
    state.meta.yearsInPower += 1;
}

// Count the final year but never run next year's systems for a finished game.
export function finishGame(state: GameState, ending: EndingType): GameState {
    if (state.meta.gameOver) return state;
    const result = structuredClone(state);
    recordYear(result);
    result.meta.gameOver = true;
    result.meta.endingType = ending;
    return result;
}

function phase7_advanceYear(state: GameState): GameState {
    let newState = structuredClone(state);
    recordYear(newState);

    // Apply metric interaction drift
    newState = applyMetricInteractionDrift(newState);

    // ── v2 System Updates ────────────────
    // Diplomacy: relation drift, war effects, sanctions
    newState = updateDiplomacy(newState);
    // Mafia: boss power drift, exposure, corruption feedback
    newState = updateMafia(newState);
    // Letters: generate new diplomatic letters
    newState = updateLetters(newState);

    // Decay hidden variables
    newState = decayHiddenVariables(newState);

    // Advance year counter
    newState.meta.currentYear += 1;

    // Reset yearly modifiers
    newState.yearlyModifiers = {
        economyModifier: 0,
        supportModifier: 0,
        stabilityModifier: 0,
        corruptionModifier: 0,
        militaryModifier: 0,
        foreignModifier: 0,
    };

    return newState;
}

// ── Metric Interaction Drift ─────────────

function applyMetricInteractionDrift(state: GameState): GameState {
    const newState = structuredClone(state);
    const MI = BALANCE.metricInteraction;

    // Current values normalized to deviation from 50 (center)
    const metrics = {
        economy: (state.economy.score - 50) / 10,
        support: (state.political.publicSupport - 50) / 10,
        stability: (state.political.stability - 50) / 10,
        corruption: (state.political.corruption - 50) / 10,
        military: (state.political.militaryLoyalty - 50) / 10,
        foreign: (state.political.foreignRelations - 50) / 10,
    };

    // Apply cross-metric influence
    let economyDrift = 0,
        supportDrift = 0,
        stabilityDrift = 0,
        corruptionDrift = 0,
        militaryDrift = 0,
        foreignDrift = 0;

    for (const [source, deviation] of Object.entries(metrics)) {
        const interactions = MI[source as keyof typeof MI];
        economyDrift += deviation * interactions.economy;
        supportDrift += deviation * interactions.support;
        stabilityDrift += deviation * interactions.stability;
        corruptionDrift += deviation * interactions.corruption;
        militaryDrift += deviation * interactions.military;
        foreignDrift += deviation * interactions.foreign;
    }

    newState.economy.score = clamp(state.economy.score + economyDrift, 0, 100);
    newState.political.publicSupport = clamp(state.political.publicSupport + supportDrift, 0, 100);
    newState.political.stability = clamp(state.political.stability + stabilityDrift, 0, 100);
    newState.political.corruption = clamp(state.political.corruption + corruptionDrift, 0, 100);
    newState.political.militaryLoyalty = clamp(state.political.militaryLoyalty + militaryDrift, 0, 100);
    newState.political.foreignRelations = clamp(state.political.foreignRelations + foreignDrift, 0, 100);

    return newState;
}

// ── Check Positive Endings ───────────────

function reformStats(economy: number, stability: number, corruption: number): boolean {
    return economy > CONSTS.reformerMinEconomy && stability > CONSTS.reformerMinStability &&
        corruption < CONSTS.reformerMaxCorruption;
}

function awaitingRematch(state: GameState, completed: number, year: number): boolean {
    if (completed < 12 || completed > 14) return false;
    const arc = secondTerm(state.campaign);
    return !!arc?.legacy && year === arc.start + completed - 7 &&
        state.meta.nextElectionYear === arc.start + 8 && state.meta.termNumber >= 3;
}

// Offer the choice on the newspaper only. Read the same recorded end-of-year
// figures as the automatic ending, before between-year drift. No new save flag.
export function canRetireAsReformer(state: GameState): boolean {
    const { yearsInPower, currentYear, gameOver } = state.meta;
    if (gameOver || !awaitingRematch(state, yearsInPower, currentYear - 1)) return false;
    const h = state.history;
    const last = (values: number[]) => values[values.length - 1];
    return reformStats(last(h.economyHistory), last(h.stabilityHistory), last(h.corruptionHistory));
}

// The newspaper already recorded this year. finishGame would count it twice.
export function retireAsReformer(state: GameState): GameState | null {
    if (!canRetireAsReformer(state)) return null;
    const result = structuredClone(state);
    result.meta.currentYear -= 1;
    result.meta.gameOver = true;
    result.meta.endingType = EndingType.TheReformer;
    return result;
}

function checkPositiveEndings(state: GameState): EndingType | null {
    // Keep the debate's two promised follow-ups playable. Defeat and collapse
    // are resolved before this optional victory check and are never deferred.
    if (state.meta.yearsInPower === 9 || state.meta.yearsInPower === 10) {
        const arc = secondTerm(state.campaign);
        if (arc?.debate && (state.meta.yearsInPower === 9 || arc.council)) return null;
    }
    // The Reformer — 2+ terms, low corruption, high economy & stability
    if (
        state.meta.yearsInPower + 1 >= CONSTS.reformerMinTerms * CONSTS.electionInterval &&
        state.meta.termNumber >= CONSTS.reformerMinTerms &&
        !awaitingRematch(state, state.meta.yearsInPower + 1, state.meta.currentYear) &&
        reformStats(state.economy.score, state.political.stability, state.political.corruption)
    ) {
        return EndingType.TheReformer;
    }

    // The Eternal President — survive 20+ years with stability > 50
    if (
        state.meta.yearsInPower + 1 >= CONSTS.eternalPresidentThreshold &&
        state.political.stability > 50
    ) {
        return EndingType.EternalPresident;
    }

    // Max years reached
    if (state.meta.yearsInPower + 1 >= CONSTS.maxYears) {
        return EndingType.EternalPresident;
    }

    return null;
}

// ── Generate Warnings ────────────────────

export function generateWarnings(state: GameState): string[] {
    const warnings: string[] = [];
    if (ignoredProtest(state)) {
        warnings.push('Gösteriler sürüyor. Ayaklanma riski arttı. Kabineden halkla görüş.');
    } else if (state.public.activeProtests.some(p => p.isActive)) {
        warnings.push('Meydanda bir gösteri var. Kabineden halka yanıt verebilirsin.');
    }
    if (state.crisisLog.economicCrises > 0 && !state.meta.gameOver) {
        const left = CONSTS.economicCollapseConsecutiveYears - state.crisisLog.economicCrises;
        warnings.push(`Ekonomi ${left} yıl daha ${CONSTS.economicCollapseThreshold} puanın altında kalırsa hükümet düşecek.`);
    }

    const coupWarning = getCoupWarning(calcCoupRisk(state));
    if (coupWarning) warnings.push(coupWarning);

    const mafiaWarning = getMafiaWarning(state.hidden.mafiaPower);
    if (mafiaWarning) warnings.push(mafiaWarning);

    const deepStateWarning = getDeepStateWarning(state.hidden.deepStatePressure);
    if (deepStateWarning) warnings.push(deepStateWarning);

    // Assassination risk visual cue
    if (calcAssassinationRisk(state) >= 4) {
        warnings.push('Koruma ekibi tehdit bildirdi. İstihbarat bütçesini gözden geçir.');
    }

    // v2 System Warnings
    warnings.push(...getCentralBankWarnings(state));
    warnings.push(...getDiplomacyWarnings(state));
    warnings.push(...getMafiaWarnings(state));

    return warnings;
}

// ── Public API: Execute Turn Start ───────
// Runs Phases 1–3 and returns event for player

export function executeTurnStart(
    state: GameState,
    eventPool: GameEvent[]
): { state: GameState; event: GameEvent | null; warnings: string[] } {
    if (state.meta.gameOver) return { state, event: null, warnings: [] };
    let current = phase1_economicUpdate(state);
    current = phase2_instabilityCalc(current);
    const support = current.political.publicSupport;
    const people = current.public;
    people.activeProtests = people.activeProtests.filter(p => p.isActive && support < 45);
    if (support < 35 && !people.activeProtests.length) {
        people.totalProtests++;
        people.activeProtests.push({
            id: `protest_${current.meta.currentYear}`,
            title: 'Meydan doldu',
            reason: current.economy.score < 40 ? 'Geçim sıkıntısı' : 'Hükümete güvensizlik',
            participants: Math.round((45 - support) * 1000),
            severity: support < 20 ? ProtestSeverity.Major : ProtestSeverity.Minor,
            startYear: current.meta.currentYear,
            isActive: true, suppressedViolently: false,
        });
    }
    const event = phase3_eventGeneration(current, eventPool);
    const warnings = generateWarnings(current);

    return { state: current, event, warnings };
}

// ── Public API: Execute Decision (Phase 5) ─

export function executeDecision(
    state: GameState,
    event: GameEvent,
    choiceId: string
): GameState {
    return phase5_applyDecision(state, event, choiceId);
}

// ── Public API: Execute Turn End ─────────
// Runs Phases 6–7

export function executeTurnEnd(state: GameState): TurnResult {
    if (state.meta.gameOver) return finalizeTurnEnd(state);
    const eoyResult = phase6_endOfYearChecks(state);
    return {
        ...finalizeTurnEnd(eoyResult.state, eoyResult.ending),
        electionThisYear: eoyResult.electionResult !== null,
        electionResult: eoyResult.electionResult,
        coupAttempted: eoyResult.coupAttempted,
        coupSucceeded: eoyResult.coupSucceeded,
        revolutionAttempted: eoyResult.revolutionAttempted,
        revolutionSucceeded: eoyResult.revolutionSucceeded,
        assassinationAttempted: eoyResult.assassinationAttempted,
        assassinationSucceeded: eoyResult.assassinationSucceeded,
    };
}

// ── Public API: Calculate Final Score ────

export function calcFinalScore(state: GameState, endingType: EndingType): number {
    const S = BALANCE.scoring;
    const hist = state.history;

    const avg = (arr: number[]) =>
        arr.length > 0 ? arr.reduce((s, v) => s + v, 0) / arr.length : 50;

    const points =
        state.meta.yearsInPower * S.yearsMultiplier +
        avg(hist.economyHistory) * S.avgEconomyMultiplier +
        avg(hist.supportHistory) * S.avgSupportMultiplier +
        (100 - avg(hist.corruptionHistory)) * S.avgAntiCorruptionMultiplier +
        avg(hist.stabilityHistory) * S.avgStabilityMultiplier +
        (S.endingBonus[endingType] ?? 0) -
        state.crisisLog.failedCoups * S.failedCoupPenalty;
    return clamp(Math.round(points / 10), 0, 100);
}

// ═══════════════════════════════════════════════
// ═── INTERACTIVE ELECTION / CRISIS SYSTEM ═════
// ═══════════════════════════════════════════════

/**
 * Check if this turn ends in an election year.
 * Returns pending election data for the UI.
 */
export function checkPendingElection(state: GameState): PendingElection | null {
    const isElectionYear = state.meta.currentYear === state.meta.nextElectionYear;
    if (!isElectionYear) return null;

    const score = calcElectionScore(state);

    return {
        isElectionYear: true,
        electionScore: Math.round(score * 10) / 10,
        canUseFraud: state.hidden.electoralFraudCapacity > 10,
        fraudCapacity: state.hidden.electoralFraudCapacity,
        state: structuredClone(state),
    };
}

/**
 * Build crisis data for interactive crisis resolution.
 * Called after end-of-year checks detect coup/revolution/assassination.
 */
export function buildCrisisData(
    type: CrisisType,
    state: GameState
): CrisisData {
    const titles: Record<CrisisType, string> = {
        coup: '⚔️ DARBE GİRİŞİMİ!',
        revolution: '✊ HALK AYAKLANMASI!',
        assassination: '🎯 SUİKAST GİRİŞİMİ!',
    };

    const descriptions: Record<CrisisType, string> = {
        coup: 'Generaller darbe ilan etti! Tanklar sokakta. Başkanlık Sarayı kuşatma altında. Anında karar vermelisiniz.',
        revolution: 'Halk meydanları doldurdu! "Devrim!" sloganları gökyüzünü inletiyor. Başkent kontrolden çıkıyor.',
        assassination: 'İstihbarat bir suikast planı tespit etti! Hedef: siz. Saniyeler içinde karar vermelisiniz.',
    };

    const options = buildCrisisOptions(type, state);

    return {
        type,
        title: titles[type],
        description: descriptions[type],
        options,
        state: structuredClone(state),
    };
}

function buildCrisisOptions(type: CrisisType, state: GameState): CrisisOption[] {
    const ml = state.political.militaryLoyalty;
    const intel = state.hidden.intelligencePower;
    const support = state.political.publicSupport;
    const foreign = state.political.foreignRelations;

    switch (type) {
        case 'coup':
            return [
                {
                    id: 'resist',
                    label: 'Karşı Koy',
                    icon: '🛡️',
                    description: 'Sadık birlikleri topla ve darbecilere karşı direnişi örgütle',
                    successChance: clamp(ml * 0.6 + intel * 0.3 + support * 0.1, 5, 95),
                },
                {
                    id: 'negotiate',
                    label: 'Müzakere Et',
                    icon: '🤝',
                    description: 'Generallerle masaya otur — bazı güç paylaşımı kaçınılmaz',
                    successChance: clamp(ml * 0.3 + foreign * 0.3 + 20, 15, 85),
                },
                {
                    id: 'flee',
                    label: 'Ülkeyi Terk Et',
                    icon: '🛩️',
                    description: 'Önceden hazırlanan kaçış planını devreye sok',
                    successChance: 100, // Leaving office always ends the run.
                },
            ];

        case 'revolution':
            return [
                {
                    id: 'suppress',
                    label: 'Bastır',
                    icon: '🔫',
                    description: 'Güvenlik güçlerini sokağa çıkar — kanlı ama etkili',
                    successChance: clamp(ml * 0.5 + (100 - support) * 0.2 + 10, 5, 90),
                },
                {
                    id: 'reform',
                    label: 'Reform Yap',
                    icon: '📜',
                    description: 'Halkın taleplerini kabul et — iktidarını koru ama ödün ver',
                    successChance: clamp(support * 0.3 + foreign * 0.3 + 30, 20, 90),
                },
                {
                    id: 'resign',
                    label: 'İstifa Et',
                    icon: '🏳️',
                    description: 'Onurlu çıkış — kaos yerine barışçıl geçiş',
                    successChance: 100, // Always "succeeds" but it's game over
                },
            ];

        case 'assassination':
            return [
                {
                    id: 'intelligence',
                    label: 'İstihbaratı Kullan',
                    icon: '🔍',
                    description: 'Suikastçıyı önceden tespit et ve engelle',
                    successChance: clamp(intel * 0.7 + ml * 0.2, 5, 95),
                },
                {
                    id: 'announce',
                    label: 'Kamuoyuna Duyur',
                    icon: '📢',
                    description: 'Planı açıkla — sempati kazan ama panik riski',
                    successChance: clamp(support * 0.4 + intel * 0.3 + 20, 15, 85),
                },
                {
                    id: 'bunker',
                    label: 'Sığınağa Çekil',
                    icon: '🏥',
                    description: 'Güvenli bölgeye taşın — zayıf görünürsün ama yaşarsın',
                    successChance: clamp(50 + intel * 0.3, 40, 95),
                },
            ];
    }
}

/**
 * Resolve a crisis based on the player's choice.
 * Returns updated state and whether the crisis was survived.
 */
export function resolveCrisis(
    crisis: CrisisData,
    choiceId: string
): { state: GameState; survived: boolean; ending: EndingType | null; message: string } {
    let state = structuredClone(crisis.state);
    const option = crisis.options.find(o => o.id === choiceId)!;
    const roll = Math.random() * 100;
    const survived = roll < option.successChance;

    switch (crisis.type) {
        case 'coup': {
            state.crisisLog.coupAttempts += 1;
            if (choiceId === 'flee') {
                return {
                    state,
                    survived: false,
                    ending: EndingType.Escaped,
                    message: 'Ülkeyi terk ettiniz. Arkada kaos bıraktınız.',
                };
            }
            if (!survived) {
                return {
                    state,
                    survived: false,
                    ending: EndingType.MilitaryCoup,
                    message: 'Darbeciler başarılı oldu. İktidarınız sona erdi.',
                };
            }
            state.crisisLog.failedCoups += 1;
            if (choiceId === 'resist') {
                state.political.militaryLoyalty = clamp(state.political.militaryLoyalty + 10, 0, 100);
                state.political.publicSupport = clamp(state.political.publicSupport + 5, 0, 100);
                state.hidden.intelligencePower = clamp(state.hidden.intelligencePower + 5, 0, 100);
            } else { // negotiate
                state.political.militaryLoyalty = clamp(state.political.militaryLoyalty - 5, 0, 100);
                state.political.corruption = clamp(state.political.corruption + 10, 0, 100);
                state.political.publicSupport = clamp(state.political.publicSupport - 10, 0, 100);
            }
            return {
                state,
                survived: true,
                ending: null,
                message: choiceId === 'resist'
                    ? 'Darbe bastırıldı! Sadık güçler kontrolü sağladı.'
                    : 'Generallerle anlaşma sağlandı. Ama bedeli ağır oldu.',
            };
        }

        case 'revolution': {
            state.crisisLog.revolutionAttempts += 1;
            if (choiceId === 'resign') {
                return {
                    state,
                    survived: false,
                    ending: EndingType.PeacefulTransfer,
                    message: 'Halkın iradesi önünde eğildiniz. Barışçıl geçiş sağlandı.',
                };
            }
            if (!survived) {
                return {
                    state,
                    survived: false,
                    ending: EndingType.PeoplesRevolution,
                    message: 'Halk devrimi başarılı oldu. İktidar halkın eline geçti.',
                };
            }
            if (choiceId === 'suppress') {
                state.political.publicSupport = clamp(state.political.publicSupport - 25, 0, 100);
                state.political.foreignRelations = clamp(state.political.foreignRelations - 20, 0, 100);
                state.political.corruption = clamp(state.political.corruption + 10, 0, 100);
                state.political.militaryLoyalty = clamp(state.political.militaryLoyalty - 10, 0, 100);
            } else { // reform
                state.political.publicSupport = clamp(state.political.publicSupport + 10, 0, 100);
                state.political.corruption = clamp(state.political.corruption - 10, 0, 100);
                state.economy.score = clamp(state.economy.score - 5, 0, 100);
                state.political.stability = clamp(state.political.stability + 5, 0, 100);
            }
            return {
                state,
                survived: true,
                ending: null,
                message: choiceId === 'suppress'
                    ? 'Ayaklanma bastırıldı. Ama halk sizi asla affetmeyecek.'
                    : 'Reformlar kabul edildi. Halk geçici bir süre sakinleşti.',
            };
        }

        case 'assassination': {
            state.crisisLog.assassinationAttempts += 1;
            if (!survived) {
                return {
                    state,
                    survived: false,
                    ending: EndingType.Assassinated,
                    message: 'Suikast başarılı oldu. Tarih sayfalarında yerini aldınız.',
                };
            }
            if (choiceId === 'intelligence') {
                state.hidden.intelligencePower = clamp(state.hidden.intelligencePower + 10, 0, 100);
                state.political.publicSupport = clamp(state.political.publicSupport + 5, 0, 100);
            } else if (choiceId === 'announce') {
                state.political.publicSupport = clamp(state.political.publicSupport + 15, 0, 100);
                state.political.stability = clamp(state.political.stability - 10, 0, 100);
                state.political.foreignRelations = clamp(state.political.foreignRelations + 5, 0, 100);
            } else { // bunker
                state.political.publicSupport = clamp(state.political.publicSupport - 5, 0, 100);
                state.political.stability = clamp(state.political.stability - 5, 0, 100);
            }
            return {
                state,
                survived: true,
                ending: null,
                message: choiceId === 'intelligence'
                    ? 'İstihbarat suikastçıyı yakaladı. Güvenliğiniz sağlandı.'
                    : choiceId === 'announce'
                        ? 'Kamuoyu suikast planını kınadı. Desteğiniz arttı.'
                        : 'Güvenli bölgede kalarak suikast girişimini atlattınız.',
            };
        }
    }
}

/**
 * Resolve a contested election attempt.
 */
export function resolveElectionContest(
    state: GameState
): { state: GameState; succeeded: boolean; ending: EndingType | null; message: string } {
    let newState = structuredClone(state);
    const successChance = calcElectionContestChance(state);
    const succeeded = Math.random() * 100 < successChance;

    if (succeeded) {
        newState.political.publicSupport = clamp(newState.political.publicSupport - 20, 0, 100);
        newState.political.foreignRelations = clamp(newState.political.foreignRelations - 25, 0, 100);
        newState.political.stability = clamp(newState.political.stability - 15, 0, 100);
        newState.political.corruption = clamp(newState.political.corruption + 20, 0, 100);
        newState.meta.termNumber += 1;
        newState.meta.nextElectionYear += CONSTS.electionInterval;
        return {
            state: newState,
            succeeded: true,
            ending: null,
            message: 'Ordu desteğiyle seçim sonuçlarını değiştirdiniz. Ama demokratik meşruiyetiniz zedelendi.',
        };
    } else {
        return {
            state: newState,
            succeeded: false,
            ending: EndingType.MilitaryCoup,
            message: 'İtiraz girişiminiz darbe ile sonuçlandı. Generaller iktidarı ele geçirdi.',
        };
    }
}

/**
 * Finalize end of turn after all interactive resolutions.
 * Runs Phase 7 (advance year) and checks for non-interactive endings.
 */
export function finalizeTurnEnd(state: GameState, forcedEnding: EndingType | null = null): TurnResult {
    let currentState = state;
    let ending = state.meta.endingType ?? forcedEnding;
    if (!state.meta.gameOver) {
        currentState = processHiddenEffectQueue(state);
        if (!ending && getMafiaPhase(currentState.hidden.mafiaPower) === 'mafiaState') {
            ending = EndingType.MafiaState;
        }
        if (!ending && getDeepStatePhase(currentState.hidden.deepStatePressure) === 'softCoup') {
            ending = EndingType.DeepStatePuppet;
        }
        if (!ending) {
            const log = currentState.crisisLog;
            log.economicCrises = currentState.economy.score < CONSTS.economicCollapseThreshold
                ? log.economicCrises + 1 : 0;
            ending = log.economicCrises >= CONSTS.economicCollapseConsecutiveYears
                ? EndingType.EconomicCollapse : checkPositiveEndings(currentState);
        }
        currentState = ending ? finishGame(currentState, ending) : phase7_advanceYear(currentState);
    }

    return {
        state: currentState,
        event: null,
        gameOver: currentState.meta.gameOver,
        ending,
        electionThisYear: false,
        electionResult: null,
        coupAttempted: false,
        coupSucceeded: false,
        revolutionAttempted: false,
        revolutionSucceeded: false,
        assassinationAttempted: false,
        assassinationSucceeded: false,
        warnings: generateWarnings(currentState),
    };
}
