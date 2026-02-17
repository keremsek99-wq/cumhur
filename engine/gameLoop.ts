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
    clamp,
} from './types';
import { BALANCE } from './balanceConfig';
import { updateEconomy } from './economyEngine';
import { calcStability, calcCoupRisk, rollCoupAttempt, rollRevolutionAttempt, getCoupWarning } from './riskEngine';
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
import { runElection, calcElectionScore } from './electionEngine';
import { updateCentralBank, getCentralBankWarnings } from './centralBankEngine';
import { updateDiplomacy, getDiplomacyWarnings } from './diplomacyEngine';
import { updateMafia, getMafiaWarnings, isMafiaTakeover } from './mafiaEngineV2';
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
    newState.political.stability = calcStability(state);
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

    // ── Mafia Takeover Check ────────────────
    if (!ending && getMafiaPhase(currentState.hidden.mafiaPower) === 'mafiaState') {
        ending = EndingType.MafiaState;
    }

    // ── Deep State Soft Coup Check ──────────
    if (!ending && getDeepStatePhase(currentState.hidden.deepStatePressure) === 'softCoup') {
        ending = EndingType.DeepStatePuppet;
    }

    // ── Economic Collapse Check ─────────────
    if (!ending && currentState.economy.score < CONSTS.economicCollapseThreshold) {
        currentState.crisisLog.economicCrises += 1;
        if (currentState.crisisLog.economicCrises >= CONSTS.economicCollapseConsecutiveYears) {
            ending = EndingType.EconomicCollapse;
        }
    } else if (currentState.economy.score >= CONSTS.economicCollapseThreshold) {
        currentState.crisisLog.economicCrises = 0; // reset consecutive counter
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

function phase7_advanceYear(state: GameState): GameState {
    let newState = structuredClone(state);

    // Record history
    newState.history.economyHistory.push(newState.economy.score);
    newState.history.supportHistory.push(newState.political.publicSupport);
    newState.history.stabilityHistory.push(newState.political.stability);
    newState.history.corruptionHistory.push(newState.political.corruption);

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
    newState.meta.yearsInPower += 1;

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

function checkPositiveEndings(state: GameState): EndingType | null {
    // The Reformer — 2+ terms, low corruption, high economy & stability
    if (
        state.meta.termNumber >= CONSTS.reformerMinTerms &&
        state.political.corruption < CONSTS.reformerMaxCorruption &&
        state.economy.score > CONSTS.reformerMinEconomy &&
        state.political.stability > CONSTS.reformerMinStability
    ) {
        return EndingType.TheReformer;
    }

    // The Eternal President — survive 20+ years with stability > 50
    if (
        state.meta.yearsInPower >= CONSTS.eternalPresidentThreshold &&
        state.political.stability > 50
    ) {
        return EndingType.EternalPresident;
    }

    // Max years reached
    if (state.meta.yearsInPower >= CONSTS.maxYears) {
        return EndingType.EternalPresident;
    }

    return null;
}

// ── Generate Warnings ────────────────────

function generateWarnings(state: GameState): string[] {
    const warnings: string[] = [];

    const coupWarning = getCoupWarning(calcCoupRisk(state));
    if (coupWarning) warnings.push(coupWarning);

    const mafiaWarning = getMafiaWarning(state.hidden.mafiaPower);
    if (mafiaWarning) warnings.push(mafiaWarning);

    const deepStateWarning = getDeepStateWarning(state.hidden.deepStatePressure);
    if (deepStateWarning) warnings.push(deepStateWarning);

    // Assassination risk visual cue
    if (calcAssassinationRisk(state) > 30) {
        warnings.push('Tedirginlik hissediyorsunuz. Gölgeler izliyor gibi.');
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
    let current = phase1_economicUpdate(state);
    current = phase2_instabilityCalc(current);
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
    // Phase 6: End-of-year checks
    const eoyResult = phase6_endOfYearChecks(state);
    let currentState = eoyResult.state;
    let ending = eoyResult.ending;

    // Check positive endings
    if (!ending) {
        ending = checkPositiveEndings(currentState);
    }

    // Phase 7: Advance year
    if (!ending) {
        currentState = phase7_advanceYear(currentState);
    } else {
        currentState.meta.gameOver = true;
    }

    return {
        state: currentState,
        event: null, // Event was already processed
        gameOver: ending !== null,
        ending,
        electionThisYear: eoyResult.electionResult !== null,
        electionResult: eoyResult.electionResult,
        coupAttempted: eoyResult.coupAttempted,
        coupSucceeded: eoyResult.coupSucceeded,
        revolutionAttempted: eoyResult.revolutionAttempted,
        revolutionSucceeded: eoyResult.revolutionSucceeded,
        assassinationAttempted: eoyResult.assassinationAttempted,
        assassinationSucceeded: eoyResult.assassinationSucceeded,
        warnings: generateWarnings(currentState),
    };
}

// ── Public API: Calculate Final Score ────

export function calcFinalScore(state: GameState, endingType: EndingType): number {
    const S = BALANCE.scoring;
    const hist = state.history;

    const avg = (arr: number[]) =>
        arr.length > 0 ? arr.reduce((s, v) => s + v, 0) / arr.length : 50;

    return Math.round(
        state.meta.yearsInPower * S.yearsMultiplier +
        avg(hist.economyHistory) * S.avgEconomyMultiplier +
        avg(hist.supportHistory) * S.avgSupportMultiplier +
        (100 - avg(hist.corruptionHistory)) * S.avgAntiCorruptionMultiplier +
        avg(hist.stabilityHistory) * S.avgStabilityMultiplier +
        (S.endingBonus[endingType] ?? 0) -
        state.crisisLog.failedCoups * S.failedCoupPenalty
    );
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
                    successChance: clamp(foreign * 0.4 + intel * 0.3 + 30, 25, 95),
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
                    ending: EndingType.Exile,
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
    const ml = newState.political.militaryLoyalty;
    const fraud = newState.hidden.electoralFraudCapacity;

    const successChance = clamp(ml * 0.4 + fraud * 0.3, 5, 70);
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
export function finalizeTurnEnd(state: GameState): TurnResult {
    let currentState = structuredClone(state);

    // Process hidden effects
    currentState = processHiddenEffectQueue(currentState);

    // Mafia / Deep State non-interactive endings
    let ending: EndingType | null = null;

    if (getMafiaPhase(currentState.hidden.mafiaPower) === 'mafiaState') {
        ending = EndingType.MafiaState;
    }
    if (!ending && getDeepStatePhase(currentState.hidden.deepStatePressure) === 'softCoup') {
        ending = EndingType.DeepStatePuppet;
    }

    // Economic collapse
    if (!ending && currentState.economy.score < CONSTS.economicCollapseThreshold) {
        currentState.crisisLog.economicCrises += 1;
        if (currentState.crisisLog.economicCrises >= CONSTS.economicCollapseConsecutiveYears) {
            ending = EndingType.EconomicCollapse;
        }
    } else if (currentState.economy.score >= CONSTS.economicCollapseThreshold) {
        currentState.crisisLog.economicCrises = 0;
    }

    // Positive endings
    if (!ending) {
        ending = checkPositiveEndings(currentState);
    }

    // Advance year or game over
    if (!ending) {
        currentState = phase7_advanceYear(currentState);
    } else {
        currentState.meta.gameOver = true;
    }

    return {
        state: currentState,
        event: null,
        gameOver: ending !== null,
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

