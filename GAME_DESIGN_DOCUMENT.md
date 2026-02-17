# CUMHUR — Political Strategy Simulation

## Game Design Document (GDD)

**Genre:** Turn-based Political Strategy Simulation  
**Platform:** Mobile-first (iOS + Android)  
**Inspiration:** BitLife simplicity × systemic simulation depth  
**Setting:** Fictional country "**Veridia**" — a mid-income republic with fragile democratic institutions  

---

# 1. CORE GAME LOOP

## Overview

The game operates on a **yearly-turn** cycle. Each year consists of a fixed pipeline of phases executed in order. The player never leaves a single screen — they see metrics at the top, an event in the center, and decision buttons at the bottom.

## Turn Pipeline (Per Year)

```
┌─────────────────────────────────────────────┐
│  YEAR START                                 │
│  ├── Phase 1: Economic Update               │
│  │   └── Recalculate GDP, inflation, budget │
│  ├── Phase 2: Instability Calculation        │
│  │   └── Aggregate risk from all metrics    │
│  ├── Phase 3: Event Generation               │
│  │   └── Select event based on state vector │
│  ├── Phase 4: Player Decision                │
│  │   └── Present 3-4 choices                │
│  ├── Phase 5: Consequence Application        │
│  │   └── Apply immediate + queue hidden fx  │
│  ├── Phase 6: End-of-Year Checks             │
│  │   ├── Election check (every 4 years)     │
│  │   ├── Coup probability roll              │
│  │   ├── Revolution probability roll        │
│  │   ├── Mafia takeover check               │
│  │   └── Economic collapse check            │
│  └── Phase 7: Advance Year Counter           │
│      └── Decay/grow hidden variables        │
│  YEAR END                                   │
└─────────────────────────────────────────────┘
```

## Phase Details

### Phase 1: Economic Update

```javascript
// Executed every turn before anything else
state.economy.gdp *= (1 + calcGDPGrowth(state));
state.economy.inflation = calcInflation(state);
state.economy.unemployment = calcUnemployment(state);
state.economy.budgetBalance = calcBudgetBalance(state);
```

### Phase 2: Instability Calculation

```javascript
state.political.stability = 100 - (
  (100 - state.political.publicSupport) * 0.30 +
  state.economy.unemployment * 0.20 +
  state.economy.inflation * 0.15 +
  state.political.corruption * 0.20 +
  (100 - state.political.militaryLoyalty) * 0.15
);
state.political.stability = clamp(state.political.stability, 0, 100);
```

### Phase 3: Event Generation

Select an event based on current state vector (see Section 4).

### Phase 4: Player Decision

Display 3-4 choices. Each choice has pre-computed effects stored in the event payload.

### Phase 5: Consequence Application

```javascript
function applyDecision(state, decision) {
  // Immediate visible effects
  for (const [metric, delta] of Object.entries(decision.immediateEffects)) {
    state[metric] = clamp(state[metric] + delta, 0, 100);
  }
  // Queue hidden delayed effects
  for (const effect of decision.hiddenEffects) {
    state.hiddenEffectQueue.push({
      ...effect,
      activateAtYear: state.currentYear + effect.delay,
    });
  }
}
```

### Phase 6: End-of-Year Checks

```javascript
// Process hidden effect queue
state.hiddenEffectQueue
  .filter(e => e.activateAtYear === state.currentYear)
  .forEach(e => applyHiddenEffect(state, e));

// Check terminal conditions
if (state.currentYear % 4 === 0) runElection(state);
if (calcCoupRisk(state) > threshold) triggerCoupCheck(state);
if (calcRevolutionRisk(state) > threshold) triggerRevolutionCheck(state);
if (state.hidden.mafiaPower > 80) triggerMafiaTakeover(state);
if (state.economy.gdp < collapseThreshold) triggerEconomicCollapse(state);
```

### Phase 7: Advance Year

```javascript
state.currentYear += 1;
decayHiddenVariables(state); // Mafia influence, deep state pressure slowly drift
```

---

# 2. CORE METRIC SYSTEM

## Visible Metrics (6)

| # | Metric | Range | Starting Value | Description |
|---|--------|-------|---------------|-------------|
| 1 | **Economy** | 0-100 | 55 | Composite economic health score |
| 2 | **Public Support** | 0-100 | 60 | Approval rating |
| 3 | **Stability** | 0-100 | 65 | Overall institutional stability |
| 4 | **Corruption** | 0-100 | 30 | Perceived corruption level |
| 5 | **Military Loyalty** | 0-100 | 60 | Armed forces allegiance to player |
| 6 | **Foreign Relations** | 0-100 | 50 | International standing |

## Derived / Background Metrics (visible in detail panel)

| Metric | Derived From |
|--------|-------------|
| GDP Growth | Economy, Corruption, Foreign Relations |
| Inflation | Budget balance, Corruption |
| Unemployment | Economy, GDP Growth |
| Media Control | Corruption, Public Support (player-influenced) |

## Hidden Metrics (never shown to player)

| Metric | Range | Starting | Purpose |
|--------|-------|----------|---------|
| Mafia Power | 0-100 | 15 | Shadow economy influence |
| Deep State Pressure | 0-100 | 20 | Institutional resistance |
| Intelligence Power | 0-100 | 40 | Ability to detect threats |
| Assassination Risk | 0-100 | 5 | Personal danger level |
| Electoral Fraud Capacity | 0-100 | 10 | Ability to rig elections |

---

## Mathematical Formulas

### GDP Growth Rate (% per year)

```
gdpGrowth = baseGrowth
           + (economy - 50) * 0.04            // economic health bonus/penalty
           - corruption * 0.03                  // corruption drag
           + foreignRelations * 0.02            // trade bonus
           - max(0, inflation - 5) * 0.02       // inflation drag
           + eventModifier                      // from decisions

baseGrowth = 2.0  (constant baseline %)

Result clamped to [-15, +15]
```

**Example:** Economy=60, Corruption=30, ForeignRelations=60, Inflation=3  
`gdpGrowth = 2.0 + (10*0.04) - (30*0.03) + (60*0.02) - 0 = 2.0 + 0.4 - 0.9 + 1.2 = 2.7%`

### Inflation (% per year)

```
inflation = baseInflation
           + max(0, -budgetBalance) * 0.05      // deficit spending
           + corruption * 0.02                   // rent-seeking markup
           - min(foreignRelations, 70) * 0.01   // import price stability
           + eventModifier

baseInflation = 3.0

Result clamped to [0, 50]
```

### Unemployment (%)

```
unemployment = baseUnemployment
              - gdpGrowth * 1.5                 // Okun's Law simplified
              + corruption * 0.1                // malinvestment
              - (economy - 50) * 0.15           // structural health
              + eventModifier

baseUnemployment = 8.0

Result clamped to [2, 40]
```

### Budget Balance (% of GDP)

```
budgetBalance = taxRevenue - spending

taxRevenue = economy * 0.3                      // simplified progressive
           - corruption * 0.15                   // tax evasion
           + foreignRelations * 0.05             // trade tariffs

spending = militarySpending                      // player-set 0-30
         + socialSpending                        // player-set 0-30
         + debtService                           // 2% + accumulated deficit
         + corruptionLeakage                     // corruption * 0.1

Result: positive = surplus, negative = deficit
```

### Composite Economy Score Update

```
economyDelta = (gdpGrowth * 2.0)
             - (inflation - 3.0) * 0.5
             - (unemployment - 8.0) * 0.5
             + (budgetBalance * 0.3)

economy = clamp(economy + economyDelta, 0, 100)
```

---

## Metric Interaction Matrix

```
                 Economy  Support  Stability  Corruption  Military  Foreign
Economy            —       +0.3      +0.2       -0.2        0        +0.1
Public Support    +0.1      —        +0.3       -0.3       +0.1       0
Stability         +0.2     +0.2       —         -0.3       +0.2      +0.1
Corruption        -0.3     -0.3      -0.3         —        -0.1      -0.2
Military Loyalty   0       -0.1      +0.2       +0.1        —        -0.1
Foreign Relations +0.2      0        +0.1       -0.1       -0.1        —
```

*Each cell represents how a 10-point change in the row metric affects the column metric per turn. Applied as passive drift.*

---

# 3. COUP RISK ALGORITHM

## Design Philosophy

Coup risk is **deterministic at its core** — it is calculated from game state, not random chance. A small random modifier adds unpredictability, but the player should always feel that coups are *earned* (or failed to be prevented).

## Coup Risk Score (0–100)

```
coupRisk = militaryDissatisfaction * 0.40
         + politicalInstability * 0.25
         + corruptionFactor * 0.15
         + foreignInterference * 0.10
         + deepStatePressure * 0.10
```

### Sub-Score: Military Dissatisfaction (0–100)

```
militaryDissatisfaction = (100 - militaryLoyalty)
                        + max(0, 15 - militarySpending) * 2.0   // underfunding penalty
                        + max(0, corruption - 60) * 0.5         // corruption in ranks
                        - intelligencePower * 0.3                // ability to purge plotters

Clamped to [0, 100]
```

### Sub-Score: Political Instability (0–100)

```
politicalInstability = (100 - stability)
                     + (100 - publicSupport) * 0.3
                     + max(0, unemployment - 15) * 1.5
```

### Sub-Score: Corruption Factor (0–100)

```
corruptionFactor = corruption * 0.7
                 + (corruption > 70 ? 20 : 0)     // threshold bonus for extreme corruption
```

### Sub-Score: Foreign Interference (0–100)

```
foreignInterference = max(0, 50 - foreignRelations) * 1.5
                    + (foreignRelations < 25 ? 15 : 0)  // hostile foreign powers
```

### Sub-Score: Deep State Pressure (0–100)

```
deepStateFactor = deepStatePressure * 0.8
                + (deepStatePressure > 60 ? 15 : 0)
```

## Threshold Logic

```
if (coupRisk < 30):     NO RISK        — "The military is loyal."
if (coupRisk 30-50):    LOW RISK       — "Whispers of discontent in the barracks."
if (coupRisk 50-65):    MODERATE RISK  — "Intelligence reports unusual military movements."
if (coupRisk 65-80):    HIGH RISK      — "Generals are meeting in secret."
if (coupRisk > 80):     CRITICAL       — "Tanks are moving toward the capital."
```

## Coup Execution Roll

When `coupRisk > 50`, a coup attempt is possible each year:

```
coupAttemptChance = (coupRisk - 50) * 2  // 0-100% scaled from 50-100 risk

roll = random(0, 100)

if (roll < coupAttemptChance):
    // Coup attempt triggered
    coupSuccess = coupRisk - intelligencePower * 0.5 - (publicSupport > 60 ? 15 : 0)
    
    if (coupSuccess > 50):
        // GAME OVER: Military Coup
    else:
        // Failed coup — boost loyalty temporarily, purge option
        militaryLoyalty += 10
        intelligencePower += 5
        publicSupport += 5  // rally-around-flag effect
```

## Defense Budget Impact

```
// Military spending directly maps to loyalty
loyaltyDelta = (militarySpending - 15) * 0.8   // 15% is "neutral"

// Overspending hurts economy but makes military happy
if (militarySpending > 25):
    economyPenalty = (militarySpending - 25) * 0.5
    publicSupport -= economyPenalty * 0.3  // "guns vs butter"
```

---

# 4. EVENT GENERATION ENGINE

## Architecture

The event engine uses a **weighted category selection** system that adapts to the current game state. Events are not random — they are statistically driven by the world simulation.

```
┌──────────────────┐     ┌───────────────────┐     ┌──────────────┐
│  State Vector    │────▶│  Category Weights │────▶│  Event Pool  │
│  (all metrics)   │     │  Calculator       │     │  Selection   │
└──────────────────┘     └───────────────────┘     └──────────────┘
                                                          │
                                                          ▼
                                                   ┌──────────────┐
                                                   │  AI Text Gen │
                                                   │  (flavor)    │
                                                   └──────────────┘
```

## Event Categories

| Category | Weight Trigger | Example |
|----------|---------------|---------|
| **Economic Crisis** | Economy < 35 OR Inflation > 20 | Currency collapse, bank run |
| **Military Unrest** | Military Loyalty < 40 | Barracks protest, arms deal leak |
| **Public Protest** | Public Support < 35 | Mass demonstrations, strike wave |
| **Corruption Scandal** | Corruption > 60 | Minister embezzlement exposed |
| **Foreign Pressure** | Foreign Relations < 30 | Trade embargo threat, sanctions |
| **Mafia Demand** | Mafia Power > 40 | Protection racket, drug corridor |
| **Deep State Move** | Deep State > 50 | Intelligence leak, judge blackmail |
| **Opportunity** | Stability > 60 AND Economy > 55 | Trade deal, infrastructure project |
| **Natural Disaster** | Random (5% base) | Earthquake, flood, pandemic |
| **Election Season** | Election year | Debate scandal, media war |

## Category Weight Calculation

```javascript
function calcCategoryWeights(state) {
  const weights = {};
  
  // Crisis events become more likely as metrics worsen
  weights.economicCrisis = Math.max(0, 60 - state.economy) * 2 
                         + Math.max(0, state.inflation - 10) * 3;
  
  weights.militaryUnrest = Math.max(0, 60 - state.militaryLoyalty) * 2.5;
  
  weights.publicProtest = Math.max(0, 60 - state.publicSupport) * 2 
                        + Math.max(0, state.unemployment - 12) * 2;
  
  weights.corruptionScandal = Math.max(0, state.corruption - 40) * 2
                            - state.mediaControl * 0.5; // media suppresses scandals
  
  weights.foreignPressure = Math.max(0, 50 - state.foreignRelations) * 2;
  
  weights.mafiaDemand = Math.max(0, state.hidden.mafiaPower - 25) * 2;
  
  weights.deepStateMove = Math.max(0, state.hidden.deepStatePressure - 30) * 2;
  
  weights.opportunity = Math.max(0, state.stability - 50) * 1.5
                      + Math.max(0, state.economy - 50) * 1;
  
  weights.naturalDisaster = 10; // constant low probability
  
  weights.electionSeason = (state.currentYear % 4 === 3) ? 50 : 0;
  
  return weights;
}
```

## Event Severity Scaling

```
severity = baseSeverity * (1 + instabilityMultiplier)

instabilityMultiplier = (100 - stability) / 100  // 0.0 to 1.0

// Severity levels:
// 1 = Minor (small metric shifts ±3-5)
// 2 = Moderate (metric shifts ±5-10)
// 3 = Major (metric shifts ±10-20, hidden effects)
// 4 = Critical (metric shifts ±15-30, potential game-ending)

severityLevel = floor(severity / 25) + 1   // maps 0-100 to 1-4
```

## Event Structure

```javascript
const exampleEvent = {
  id: "econ_crisis_003",
  category: "economicCrisis",
  severity: 3,
  title: "Currency in Freefall",
  description: "The Veridian Lira has lost 30% of its value overnight. Markets are in panic. Citizens are rushing to buy foreign currency.",
  
  choices: [
    {
      id: "a",
      label: "Impose capital controls",
      description: "Ban foreign currency purchases to stop the bleeding.",
      immediateEffects: {
        economy: -5,
        publicSupport: -8,
        foreignRelations: -10,
        stability: +5
      },
      hiddenEffects: [
        { metric: "mafiaPower", delta: +5, delay: 1, reason: "Black market currency trade" },
        { metric: "deepStatePressure", delta: +3, delay: 2, reason: "Oligarchs lose wealth" }
      ]
    },
    {
      id: "b",
      label: "Raise interest rates to 25%",
      description: "Attract foreign capital by making Veridian bonds irresistible.",
      immediateEffects: {
        economy: -10,
        publicSupport: -5,
        foreignRelations: +5,
        stability: +3
      },
      hiddenEffects: [
        { metric: "unemployment", delta: +5, delay: 1, reason: "Credit crunch" }
      ]
    },
    {
      id: "c",
      label: "Blame foreign speculators",
      description: "Rally nationalist sentiment and deflect responsibility.",
      immediateEffects: {
        publicSupport: +5,
        foreignRelations: -15,
        corruption: +3,
        stability: -5
      },
      hiddenEffects: [
        { metric: "economy", delta: -8, delay: 1, reason: "Investors flee" },
        { metric: "deepStatePressure", delta: +5, delay: 1, reason: "Establishment alarmed by populism" }
      ]
    }
  ]
};
```

## Decision Impact Calculation

```javascript
function calculateFinalImpact(baseEffect, state) {
  let modifier = 1.0;
  
  // Corruption amplifies negative outcomes
  if (baseEffect < 0) {
    modifier += state.corruption * 0.005; // up to 50% worse at max corruption
  }
  
  // High stability dampens volatility
  modifier *= 1.0 - (state.stability * 0.003); // up to 30% dampened
  
  // Intelligence power reveals hidden effects (shown as warnings)
  const revealChance = state.hidden.intelligencePower / 100;
  
  return {
    finalEffect: Math.round(baseEffect * modifier),
    hiddenRevealed: Math.random() < revealChance
  };
}
```

## AI Prompt Structure for Dynamic Event Text

The math engine determines **category, severity, and effects**. AI generates **narrative flavor only**.

```
SYSTEM PROMPT:
You are a narrative writer for a political simulation game set in the fictional 
country of Veridia. You write short, dramatic event descriptions.

Rules:
- Never reference real countries, people, or political parties
- Tone: news broadcast style, neutral but dramatic
- Maximum 2 sentences for the event description
- Each choice label: maximum 6 words
- Each choice description: maximum 1 sentence

DYNAMIC PROMPT:
Generate an event for category: {category}
Severity: {severity}/4
Current context:
- Economy is {"struggling" | "stable" | "booming"} ({economyScore})
- Public mood is {"hostile" | "restless" | "content"} ({publicSupport})
- Corruption is {"minimal" | "moderate" | "rampant"} ({corruption})
- Year: {currentYear} of player's rule

The event must fit these pre-calculated effects:
Choice A: {label_hint_a} → economy {effectA.economy:+/-}, support {effectA.support:+/-}
Choice B: {label_hint_b} → economy {effectB.economy:+/-}, support {effectB.support:+/-}  
Choice C: {label_hint_c} → economy {effectC.economy:+/-}, support {effectC.support:+/-}

Return JSON:
{
  "title": "...",
  "description": "...",
  "choices": [
    { "label": "...", "description": "..." },
    { "label": "...", "description": "..." },
    { "label": "...", "description": "..." }
  ]
}
```

---

# 5. ELECTION SYSTEM

## Election Cycle

Elections occur every **4 years** (Year 4, 8, 12, ...). The player can influence but not fully control outcomes.

## Election Score Formula (0–100)

```
electionScore = publicSupport * 0.35
              + economicPerformance * 0.25
              + mediaControl * 0.15
              - corruptionScandal * 0.15
              - instabilityPenalty * 0.10
              + electoralFraudBonus
```

### Sub-Score: Economic Performance (0–100)

```
// Average economic health over last 4 years
economicPerformance = avg(economyHistory[last4Years])
                    + (gdpGrowth > 3 ? 10 : 0)           // growth bonus
                    - (unemployment > 15 ? 15 : 0)         // unemployment penalty
                    - (inflation > 12 ? 10 : 0)            // inflation penalty
```

### Sub-Score: Media Control (0–100)

```
mediaControl = baseMediaControl
             + corruption * 0.2          // corrupt media is controllable
             - foreignRelations * 0.1    // foreign media exposes
             + (pressureFreedom ? 0 : 20)  // player choice to suppress press
```

### Sub-Score: Corruption Scandal Impact (0–100)

```
corruptionScandal = corruption * 0.5
                  + (scandalEventThisCycle ? 20 : 0)
                  - mediaControl * 0.3    // suppressed scandals hurt less
```

### Sub-Score: Instability Penalty (0–100)

```
instabilityPenalty = (100 - stability) * 0.5
                   + (failedCoupThisCycle ? 15 : 0)
                   + (protestsThisCycle * 5)
```

### Electoral Fraud Bonus

```
// Only available if player invested in fraud capacity
electoralFraudBonus = electoralFraudCapacity * 0.15   // max +15 points

// But fraud has hidden cost:
if (electoralFraudBonus > 5):
    // Risk of discovery
    discoveryChance = electoralFraudBonus * 2  // 0-30%
    if discovered:
        publicSupport -= 20
        foreignRelations -= 15
        // election invalidated → crisis event
```

## Election Outcome

```
if (electionScore >= 50):
    WIN — Player continues ruling
    publicSupport += 5   // mandate boost
    
if (electionScore 40-49):
    NARROW LOSS
    // Player can attempt to contest results
    if (electoralFraudCapacity > 30 AND militaryLoyalty > 60):
        option: Contest & stay (at cost)
    else:
        peacefulTransfer()

if (electionScore < 40):
    DECISIVE LOSS
    // Outcome depends on corruption and mafia ties
    outcomeRoll = random(0, 100)
    
    if (corruption > 60 AND outcomeRoll < 40):
        ENDING: Prison — "Prosecutors file charges within days."
    elif (mafiaPower > 50 AND outcomeRoll < 25):
        ENDING: Assassination — "You never made it to the airport."
    elif (foreignRelations > 50):
        ENDING: Exile — "A chartered plane waits on the tarmac."
    else:
        ENDING: Opposition Government — "Power transfers peacefully. For now."
```

---

# 6. MAFIA & DEEP STATE SYSTEM

## Hidden Variables

These two systems operate **entirely behind the scenes**. The player gets indirect signals through events but never sees exact numbers.

### Mafia Power (0–100)

```
Starting Value: 15
Passive Drift: +1 per year (organized crime always grows)
Decay: -2 per year if corruption < 20 AND stability > 70
```

**Increase triggers:**

| Action | Mafia Power Change |
|--------|--------------------|
| Accept illegal funding | +8 to +15 |
| Ignore drug trafficking event | +5 |
| Appoint connected minister | +10 |
| Cut deal to suppress investigation | +12 |
| Allow construction contract corruption | +7 |
| Reduce police funding | +5 |

**Decrease triggers:**

| Action | Mafia Power Change |
|--------|--------------------|
| Launch anti-mafia operation | -10 (but assassination risk +15) |
| Appoint independent prosecutor | -8 (deep state pressure +5) |
| Accept foreign anti-corruption aid | -5 (sovereignty perception -5) |

### Deep State Pressure (0–100)

```
Starting Value: 20
Passive Drift: +0.5 per year
Decay: -1 per year if publicSupport > 70 (popular mandate weakens them)
```

**Increase triggers:**

| Action | Deep State Change |
|--------|-------------------|
| Bypass judicial process | +8 |
| Threaten establishment institutions | +10 |
| Rapid economic reform (hurts oligarchs) | +7 |
| Populist policy against elite interests | +6 |
| Attempt to control intelligence services | +12 |

**Decrease triggers:**

| Action | Deep State Change |
|--------|-------------------|
| Maintain institutional status quo | -3 |
| Appoint establishment-friendly ministers | -5 |
| Increase intelligence budget (co-opt them) | -8 |
| Allow corruption (they benefit too) | -4 |

## Assassination Risk Calculation

```
assassinationRisk = (mafiaPower > 50 ? (mafiaPower - 50) * 0.8 : 0)
                  + (deepStatePressure > 60 ? (deepStatePressure - 60) * 0.6 : 0)
                  - intelligencePower * 0.4
                  + (refusedMafiaDeal ? 15 : 0)  // per recent refusal

// Check each year
if (random(0, 100) < assassinationRisk):
    // Assassination attempt
    survivalChance = intelligencePower * 0.5 + militaryLoyalty * 0.3
    if (random(0, 100) < survivalChance):
        // Survived
        publicSupport += 10    // sympathy boost
        militaryLoyalty += 5
        // Player gets "purge" option
    else:
        // GAME OVER: Assassination
```

## Mafia Threshold Consequences

When **Mafia Power > 60**, the game state shifts:

```
Phase 1 (Mafia 60-70): "Shadow Influence"
- All economic events have hidden mafia tax (economy -2 per year extra)
- Random "collection" events increase in frequency
- Player offered increasingly tempting deals

Phase 2 (Mafia 70-80): "Captured Economy"
- GDP growth permanently reduced by 2%
- Corruption cannot drop below 50
- Anti-mafia actions become 50% less effective

Phase 3 (Mafia > 80): "Mafia State" — GAME OVER TRIGGER
- Mafia takeover event fires
- Player becomes puppet or is eliminated
```

## Deep State Threshold Consequences

```
Phase 1 (DS 50-65): "Institutional Resistance"
- Reform policies have 30% chance of being "blocked"
- Unexplained leaks reduce public support periodically

Phase 2 (DS 65-80): "Shadow Government"
- Player's choices are modified (effects reduced by 25%)
- Foreign policy decisions sometimes "reversed"
- Military loyalty gains halved (officers answer to establishment)

Phase 3 (DS > 80): "Soft Coup" — GAME OVER TRIGGER
- Deep state forces resignation through manufactured crisis
```

---

# 7. GAME END CONDITIONS

## Endings Matrix

| # | Ending | Trigger | Tone |
|---|--------|---------|------|
| 1 | **The Eternal President** | Survive 20+ years with stability > 50 | Authoritarian |
| 2 | **Military Coup** | Coup risk succeeds | Tragic |
| 3 | **People's Revolution** | Revolution probability succeeds | Dramatic |
| 4 | **Economic Collapse** | Economy < 10 for 2 consecutive years | Bleak |
| 5 | **Mafia State** | Mafia Power > 80 | Dark |
| 6 | **The Reformer** | Complete 2+ terms with corruption < 20, economy > 70, stability > 70 | Heroic |
| 7 | **Exile** | Lose election with foreign relations > 50 | Bittersweet |
| 8 | **Prison** | Lose election with high corruption | Ironic |
| 9 | **Assassinated** | Assassination succeeds | Shocking |
| 10 | **Deep State Puppet** | Deep State > 80 | Chilling |

## Revolution Probability

```
revolutionRisk = (100 - publicSupport) * 0.30
               + (100 - economy) * 0.25
               + corruption * 0.20
               + unemployment * 0.15
               + (100 - stability) * 0.10

// Revolution requires sustained misery
if (revolutionRisk > 70 AND consecutiveBadYears >= 3):
    revolutionChance = (revolutionRisk - 70) * 3  // 0-90%
    
    if (random(0, 100) < revolutionChance):
        // Revolution attempt
        suppressionChance = militaryLoyalty * 0.4 + stability * 0.2
        
        if (random(0, 100) < suppressionChance):
            // Suppressed — but at enormous cost
            publicSupport -= 25
            foreignRelations -= 20
            militaryLoyalty -= 10
            corruption += 10
        else:
            // GAME OVER: Revolution
```

## Score Calculation (Post-Game)

```
finalScore = yearsSurvived * 10
           + avgEconomy * 2
           + avgPublicSupport * 2
           + (100 - avgCorruption) * 1.5
           + avgStability * 1.5
           + (endingBonus[endingType])     // Reformer: +200, Eternal President: +100, etc.
           - warsCaused * 50
           - failedCoups * 25
```

---

# 8. JSON GAME STATE STRUCTURE

```json
{
  "meta": {
    "version": "1.0.0",
    "saveId": "a1b2c3d4-e5f6-7890",
    "countryName": "Veridia",
    "playerName": "Leader",
    "currentYear": 2031,
    "yearsInPower": 6,
    "termNumber": 2,
    "nextElectionYear": 2034,
    "gameOver": false,
    "difficulty": "normal"
  },
  
  "economy": {
    "score": 58,
    "gdp": 245000000000,
    "gdpGrowthRate": 2.7,
    "inflation": 6.2,
    "unemployment": 9.8,
    "budgetBalance": -2.1,
    "militarySpending": 18,
    "socialSpending": 22,
    "debtToGdpRatio": 45.3,
    "tradeBalance": -1.8
  },
  
  "political": {
    "publicSupport": 52,
    "stability": 61,
    "corruption": 38,
    "militaryLoyalty": 64,
    "foreignRelations": 47,
    "mediaControl": 42
  },
  
  "hidden": {
    "mafiaPower": 28,
    "deepStatePressure": 35,
    "intelligencePower": 45,
    "assassinationRisk": 8,
    "electoralFraudCapacity": 12,
    "consecutiveBadYears": 0,
    "totalMafiaDeals": 2,
    "totalReformsBlocked": 1
  },
  
  "yearlyModifiers": {
    "economyModifier": 0,
    "supportModifier": 0,
    "stabilityModifier": 0,
    "corruptionModifier": -2,
    "militaryModifier": 0,
    "foreignModifier": 3
  },
  
  "hiddenEffectQueue": [
    {
      "id": "hfx_001",
      "metric": "mafiaPower",
      "delta": 5,
      "activateAtYear": 2032,
      "reason": "Construction contract kickback slowly empowers local bosses",
      "sourceEventId": "evt_2030_corruption_003"
    },
    {
      "id": "hfx_002",
      "metric": "economy",
      "delta": -8,
      "activateAtYear": 2033,
      "reason": "Foreign investors flee after nationalist rhetoric",
      "sourceEventId": "evt_2031_foreign_001"
    }
  ],
  
  "history": {
    "economyHistory": [50, 53, 55, 52, 57, 58],
    "supportHistory": [60, 58, 55, 49, 51, 52],
    "stabilityHistory": [65, 63, 60, 58, 60, 61],
    "corruptionHistory": [30, 32, 35, 40, 39, 38]
  },
  
  "eventHistory": [
    {
      "year": 2026,
      "eventId": "econ_opportunity_001",
      "title": "Foreign Investment Summit",
      "category": "opportunity",
      "severity": 2,
      "chosenOption": "b",
      "chosenLabel": "Accept with conditions"
    },
    {
      "year": 2027,
      "eventId": "corruption_scandal_002",
      "title": "Ministry Embezzlement Exposed",
      "category": "corruptionScandal",
      "severity": 3,
      "chosenOption": "a",
      "chosenLabel": "Fire the minister publicly"
    }
  ],
  
  "elections": [
    {
      "year": 2029,
      "score": 56.3,
      "won": true,
      "margin": 6.3,
      "fraudUsed": false,
      "opponentStrength": 44
    }
  ],
  
  "crisisLog": {
    "coupAttempts": 0,
    "revolutionAttempts": 0,
    "assassinationAttempts": 0,
    "failedCoups": 0,
    "economicCrises": 1
  },
  
  "settings": {
    "militarySpending": 18,
    "socialSpending": 22,
    "pressureFreedom": true,
    "intelligenceFunding": "medium"
  }
}
```

---

# 9. MOBILE-FIRST UI DESIGN

## Layout Architecture

```
┌─────────────────────────────────────┐
│  ▼ YEAR 2031  ·  Term 2  ·  ★ 58   │  ← Header Bar
├─────────────────────────────────────┤
│                                     │
│  ████████░░  Economy      58%       │  ← Metric Bars
│  █████░░░░░  Support      52%       │     (color-coded)
│  ██████░░░░  Stability    61%       │     Green > 60
│  ████░░░░░░  Corruption   38%       │     Yellow 40-60
│  ██████░░░░  Military     64%       │     Red < 40
│  █████░░░░░  Foreign      47%       │
│                                     │
├─────────────────────────────────────┤
│                                     │
│   ┌─────────────────────────────┐   │
│   │     📰 CURRENCY CRISIS      │   │  ← Event Card
│   │                             │   │
│   │  The Veridian Lira has      │   │
│   │  lost 30% of its value     │   │
│   │  overnight. Markets are    │   │
│   │  in panic.                 │   │
│   │                             │   │
│   │  ⚠ Severity: Major         │   │
│   └─────────────────────────────┘   │
│                                     │
├─────────────────────────────────────┤
│                                     │
│  ┌───────────────────────────────┐  │
│  │  🏦 Impose Capital Controls   │  │  ← Decision Buttons
│  │  Econ ↓  Support ↓  Stab ↑   │  │     (show key effects)
│  └───────────────────────────────┘  │
│  ┌───────────────────────────────┐  │
│  │  📈 Raise Interest Rates      │  │
│  │  Econ ↓↓  Foreign ↑          │  │
│  └───────────────────────────────┘  │
│  ┌───────────────────────────────┐  │
│  │  📢 Blame Foreign Speculators │  │
│  │  Support ↑  Foreign ↓↓       │  │
│  └───────────────────────────────┘  │
│                                     │
└─────────────────────────────────────┘
```

## Design Principles

### 1. Single Screen, Zero Navigation

The entire game happens on one screen. No menus, no tabs, no hidden screens. The player swipes through years like a card stack.

### 2. Progressive Disclosure

- **Tap a metric bar** → Expand to show sub-metrics (GDP growth, inflation, etc.)
- **Long-press a decision** → Show hidden effect warnings (if intelligence is high)
- **Swipe left on header** → Show historical chart

### 3. Color Language

```
Metric Color System:
  > 70  = #22c55e (Green)     — "Under control"
  40-70 = #eab308 (Yellow)    — "Watch carefully"
  < 40  = #ef4444 (Red)       — "Critical danger"

Corruption uses INVERTED colors:
  < 30  = Green (low corruption = good)
  > 60  = Red (high corruption = bad)
```

### 4. Cognitive Load Management

| Principle | Implementation |
|-----------|---------------|
| **Show only 6 metrics** | Derived metrics hidden behind tap |
| **3 choices max** | Never overwhelm with options |
| **Effects preview** | Arrow icons show direction, not exact numbers |
| **No number overload** | Percentages only, no raw values |
| **Hidden complexity** | Mafia/Deep State never shown numerically |
| **Visual storytelling** | Severity shown via card border color/glow |

### 5. Feedback Animation

```
After decision:
1. Selected card pulses and expands
2. Metric bars animate smoothly to new values
3. Changed metrics briefly flash their delta (↑3 or ↓5)
4. If approaching danger: metric bar throbs red
5. Year counter advances with a satisfying "click"
6. Next event card slides in from below
```

### 6. Warning System (Indirect)

The player should feel tension without seeing exact hidden scores:

```
Mafia Power > 50: "Shadowy figures are seen near parliament." (event flavor text)
Deep State > 50: "Intelligence briefings feel... incomplete." (event flavor text)
Assassination Risk > 30: Screen occasionally "glitches" subtly
Coup Risk > 60: Military-themed ambient sound intensifies
```

---

# 10. MVP DEVELOPMENT PLAN (30 DAYS)

## Tech Stack Recommendation

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Framework** | React Native (Expo) | Cross-platform, JS ecosystem, fast iteration |
| **Language** | TypeScript | Type safety for complex simulation |
| **State Management** | Zustand | Lightweight, perfect for game state |
| **Backend** | Firebase (Firestore + Functions) | Auth, saves, analytics — zero ops |
| **AI Events** | Google Gemini API via Cloud Functions | Event text generation |
| **Analytics** | Firebase Analytics | Player behavior tracking |
| **Storage** | AsyncStorage (local) + Firestore (cloud saves) | Offline-first |
| **Animations** | React Native Reanimated | Smooth metric bar transitions |
| **Sound** | expo-av | Ambient + feedback sounds |

## Alternative Stack (Flutter)

| Layer | Technology |
|-------|-----------|
| **Framework** | Flutter |
| **Language** | Dart |
| **State** | Riverpod |
| **Backend** | Firebase |
| **AI** | Vertex AI via Cloud Functions |

---

## Week-by-Week Plan

### WEEK 1: Foundation (Days 1–7)

**Goal:** Core simulation engine + basic UI shell

| Day | Task | Deliverable |
|-----|------|-------------|
| 1 | Project setup (Expo + TypeScript + Zustand) | Running app skeleton |
| 2 | Game state JSON structure + type definitions | `types.ts`, `initialState.ts` |
| 3 | Economic formulas engine | `economyEngine.ts` — all formulas from Section 2 |
| 4 | Instability + coup risk calculator | `riskEngine.ts` — all formulas from Section 3 |
| 5 | Hidden variables system (mafia, deep state) | `hiddenEngine.ts` — Section 6 mechanics |
| 6 | Turn pipeline orchestrator | `gameLoop.ts` — Phase 1-7 pipeline |
| 7 | Unit tests for all engines | 80%+ coverage on simulation core |

### WEEK 2: Event System + UI (Days 8–14)

**Goal:** Playable prototype with static events

| Day | Task | Deliverable |
|-----|------|-------------|
| 8 | Event data structure + 20 hand-crafted events | `events/` folder with JSON events |
| 9 | Event weight calculator + selection engine | `eventEngine.ts` |
| 10 | UI: Metric bars component | Top section of screen |
| 11 | UI: Event card component | Center section with severity styling |
| 12 | UI: Decision buttons with effect preview | Bottom section with animations |
| 13 | UI: Turn transition animations | Smooth year advancement |
| 14 | Integration: Full turn loop on device | Playable end-to-end prototype |

### WEEK 3: Elections + Endings + AI (Days 15–21)

**Goal:** Complete game loop with AI events

| Day | Task | Deliverable |
|-----|------|-------------|
| 15 | Election system implementation | `electionEngine.ts` |
| 16 | Election UI (results screen, outcome) | Election overlay component |
| 17 | Game over conditions + ending screens | 10 ending variations |
| 18 | Firebase setup (auth, saves, functions) | Cloud infrastructure |
| 19 | AI event generation Cloud Function | Gemini integration for event text |
| 20 | Integrate AI events with fallback to static pool | Hybrid event system |
| 21 | Expand event pool to 50 events | Broad scenario coverage |

### WEEK 4: Polish + Balance + Launch (Days 22–30)

**Goal:** Balanced, polished, release-ready MVP

| Day | Task | Deliverable |
|-----|------|-------------|
| 22 | Playtesting session #1 + balance data collection | Spreadsheet of run outcomes |
| 23 | Balance pass: adjust formula coefficients | Tuned simulation |
| 24 | Sound design: ambient + feedback SFX | Audio layer |
| 25 | Tutorial / onboarding flow (3 guided turns) | New player experience |
| 26 | Post-game score screen + share feature | Virality hook |
| 27 | Cloud save + resume functionality | Persistence layer |
| 28 | Playtesting session #2 + final balance | Final tuning |
| 29 | App Store assets, metadata, screenshots | Store listing |
| 30 | Build + submit to App Store + Play Store | MVP LAUNCH |

---

## Event Pool Strategy

| Phase | Count | Source |
|-------|-------|--------|
| MVP Launch | 50 hand-crafted events | Design team |
| Week 1 post-launch | +30 AI-generated, human-reviewed | Gemini + editorial |
| Month 2 | +50 community-suggested | Player feedback pipeline |
| Ongoing | Dynamic AI events | Real-time Gemini generation with fallback |

**Target:** 200+ curated events within 60 days.

## Balancing Strategy

### Simulation Tuning

```
1. Monte Carlo Testing
   - Run 10,000 automated games with random decisions
   - Target distribution:
     - 20% games end in coup
     - 15% in revolution
     - 10% in economic collapse
     - 10% in mafia capture
     - 5% in assassination
     - 15% survive full term (20 years)
     - 25% lose election
   
2. Coefficient Spreadsheet
   - Every formula coefficient stored in config JSON
   - Hot-reloadable via Firebase Remote Config
   - A/B test different balance profiles

3. Player Analytics
   - Track average game length
   - Track most common endings
   - Track least-chosen decisions (rewrite or rebalance)
   - Monitor player retention by difficulty curve
```

### Difficulty Levels

```
Easy:    All positive effects +20%, negative effects -20%
Normal:  Base coefficients
Hard:    All negative effects +20%, positive effects -20%
Realist: Hidden variables start higher, events more frequent
```

---

## AI Integration Architecture

```
┌──────────────┐     ┌───────────────────┐     ┌──────────────┐
│  Game Client │────▶│  Cloud Function   │────▶│  Gemini API  │
│  (Expo App)  │     │  (event-gen)      │     │  (text gen)  │
└──────────────┘     └───────────────────┘     └──────────────┘
       │                      │                        │
       │              ┌───────▼──────┐                 │
       │              │ Math Engine  │                 │
       │              │ (effects     │                 │
       │              │  pre-calc)   │                 │
       │              └──────────────┘                 │
       │                                               │
       │              ┌───────────────┐                │
       └──────────────│ Static Event  │────────────────┘
                      │ Pool (fallback)│   (if API fails)
                      └───────────────┘
```

**Key principle:** AI generates **text only**. Math engine always controls effects. This prevents AI hallucination from breaking game balance.

---

## File Structure (MVP)

```
cumhur/
├── app/                          # Expo Router screens
│   ├── index.tsx                 # Main game screen
│   ├── menu.tsx                  # Start menu
│   └── ending.tsx                # Game over screen
├── engine/                       # Pure simulation logic
│   ├── types.ts                  # All type definitions
│   ├── initialState.ts           # Starting game state
│   ├── gameLoop.ts               # Turn pipeline orchestrator
│   ├── economyEngine.ts          # GDP, inflation, unemployment
│   ├── riskEngine.ts             # Coup, revolution probability
│   ├── hiddenEngine.ts           # Mafia, deep state mechanics
│   ├── electionEngine.ts         # Election formula
│   ├── eventEngine.ts            # Event selection + weights
│   └── balanceConfig.json        # All tunable coefficients
├── events/                       # Static event pool
│   ├── economic.json
│   ├── military.json
│   ├── political.json
│   ├── mafia.json
│   ├── foreign.json
│   └── opportunity.json
├── components/                   # UI components
│   ├── MetricBar.tsx
│   ├── EventCard.tsx
│   ├── DecisionButton.tsx
│   ├── YearHeader.tsx
│   └── EndingScreen.tsx
├── store/                        # State management
│   └── gameStore.ts              # Zustand store
├── services/                     # External services
│   ├── firebase.ts               # Auth + Firestore
│   ├── aiEvents.ts               # Cloud Function calls
│   └── analytics.ts              # Event tracking
├── functions/                    # Firebase Cloud Functions
│   └── generateEvent.ts          # Gemini event text gen
├── assets/                       # Audio, images
│   ├── sounds/
│   └── images/
└── __tests__/                    # Test suite
    ├── economyEngine.test.ts
    ├── riskEngine.test.ts
    ├── hiddenEngine.test.ts
    └── gameLoop.test.ts
```

---

## Summary

**Cumhur** (working title) delivers a deceptively simple mobile experience with a deeply interconnected simulation underneath. Every metric feeds into every other metric. Every decision has visible effects *and* hidden delayed consequences. The player feels powerful but never safe — exactly the experience of political power.

The key design tension: **simplicity of interface vs. complexity of consequence.**

The player sees 6 bars, 1 card, 3 buttons.  
The system calculates 15+ variables, dozens of formulas, and queues hidden effects years into the future.

That gap between what the player sees and what the system knows — that's the game.
