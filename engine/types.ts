// ─────────────────────────────────────────
// Cumhur v2 — Genişletilmiş Tip Sistemi
// Tüm oyun state interface'leri & enum'ları
// ─────────────────────────────────────────

// ── Enum'lar ───────────────────────────────

export enum Difficulty {
  Easy = 'easy',
  Normal = 'normal',
  Hard = 'hard',
  Realist = 'realist',
}

export enum EndingType {
  PeacefulTransfer = 'peaceful_transfer',
  EternalPresident = 'eternal_president',
  MilitaryCoup = 'military_coup',
  PeoplesRevolution = 'peoples_revolution',
  EconomicCollapse = 'economic_collapse',
  MafiaState = 'mafia_state',
  TheReformer = 'the_reformer',
  Exile = 'exile',
  Prison = 'prison',
  Assassinated = 'assassinated',
  DeepStatePuppet = 'deep_state_puppet',
  Escaped = 'escaped',
  WarDefeat = 'war_defeat',
}

export enum EventCategory {
  EconomicCrisis = 'economicCrisis',
  MilitaryUnrest = 'militaryUnrest',
  PublicProtest = 'publicProtest',
  CorruptionScandal = 'corruptionScandal',
  ForeignPressure = 'foreignPressure',
  MafiaDemand = 'mafiaDemand',
  DeepStateMove = 'deepStateMove',
  Opportunity = 'opportunity',
  NaturalDisaster = 'naturalDisaster',
  ElectionSeason = 'electionSeason',
  War = 'war',
  DiplomaticCrisis = 'diplomaticCrisis',
}

export enum ThreatLevel {
  None = 'none',
  Low = 'low',
  Moderate = 'moderate',
  High = 'high',
  Critical = 'critical',
}

export enum CentralBankType {
  Independent = 'independent',
  Puppet = 'puppet',
}

export enum WarStatus {
  Peace = 'peace',
  Tension = 'tension',
  ActiveWar = 'active_war',
  Ceasefire = 'ceasefire',
}

export enum ProtestSeverity {
  None = 'none',
  Minor = 'minor',
  Major = 'major',
  Revolt = 'revolt',
}

export enum LetterType {
  Threat = 'threat',
  TradeOffer = 'trade_offer',
  Alliance = 'alliance',
  Warning = 'warning',
  Request = 'request',
  Congratulation = 'congratulation',
  Sanction = 'sanction',
}

// ── Ekonomi Sub-State ──────────────────────

export interface EconomyState {
  score: number;          // 0–100 bileşik
  gdp: number;            // mutlak GSYİH ($)
  gdpGrowthRate: number;  // % yıllık
  inflation: number;      // % yıllık
  unemployment: number;   // %
  budgetBalance: number;  // GSYİH % (pozitif = fazla)
  militarySpending: number; // 0–30
  socialSpending: number; // 0–30
  debtToGdpRatio: number;
  tradeBalance: number;
}

// ── Merkez Bankası ─────────────────────────

export interface CentralBankState {
  interestRate: number;        // % (1-50)
  moneyPrinted: number;        // toplam basılan para (birikimli)
  governorType: CentralBankType;
  governorName: string;
  lastRateChange: number;      // en son değişiklik yılı
  reservesUSD: number;         // döviz rezervleri (milyar $)
}

// ── Offshore Hesaplar ──────────────────────

export interface OffshoreAccount {
  id: string;
  country: string; // 'switzerland' | 'cayman' | 'dubai'
  label: string;
  balance: number;        // $ cinsinden
  discoveryRisk: number;  // 0-100, yakalanma riski
}

export interface OffshoreState {
  accounts: OffshoreAccount[];
  totalTransferred: number;
  timesInvestigated: number;
  isUnderInvestigation: boolean;
}

// ── Siyasi Sub-State ───────────────────────

export interface PoliticalState {
  publicSupport: number;    // 0–100
  stability: number;        // 0–100
  corruption: number;       // 0–100
  militaryLoyalty: number;  // 0–100
  foreignRelations: number; // 0–100
  mediaControl: number;     // 0–100
  pressFreedom: number;     // 0–100
}

// ── Gizli Sub-State ────────────────────────

export interface HiddenState {
  mafiaPower: number;           // 0–100
  deepStatePressure: number;    // 0–100
  intelligencePower: number;    // 0–100
  assassinationRisk: number;    // 0–100
  electoralFraudCapacity: number; // 0–100
  consecutiveBadYears: number;
  totalMafiaDeals: number;
  totalReformsBlocked: number;
}

// ── Mafya Sistemi ──────────────────────────

export interface MafiaBoss {
  id: string;
  name: string;
  title: string;
  domain: string;
  power: number;         // 0-100
  relationship: number;  // -100 to +100 (negatif = düşman)
  alive: boolean;
  imprisoned: boolean;
  lastMeeting: number | null; // yıl
  dealsCount: number;
  threatsCount: number;
}

export interface MafiaState {
  bosses: MafiaBoss[];
  globalMafiaPower: number;   // 0-100
  lastDealYear: number | null;
  exposureRisk: number;       // 0-100 (ifşa riski)
}

// ── Diplomasi Sistemi ──────────────────────

export interface CountryRelation {
  countryId: string;
  name: string;
  flag: string;
  relation: number;      // -100 to +100
  tradeVolume: number;   // milyar $
  hasAlliance: boolean;
  hasSanctions: boolean;
  hasTradeAgreement: boolean;
  isAtWar: boolean;
  warStatus: WarStatus;
}

export interface DiplomacyState {
  countries: CountryRelation[];
  euMembership: number;      // 0-100 ilerleme
  natoStanding: number;      // 0-100
  unReputation: number;      // 0-100
  activeSanctions: number;   // kaç ülkeden yaptırım
}

// ── Savaş Sistemi ──────────────────────────

export interface War {
  id: string;
  opponentCountryId: string;
  opponentName: string;
  startYear: number;
  status: WarStatus;
  turkishCasualties: number;
  opponentCasualties: number;
  militaryAdvantage: number;  // -100 to +100 (pozitif = Türkiye avantajlı)
  publicOpinion: number;      // -100 to +100
  internationalPressure: number; // 0-100
}

export interface MilitaryState {
  armyStrength: number;     // 0-100
  armyLoyalty: number;      // 0-100
  coupRisk: number;         // 0-100
  activeWars: War[];
  completedOperations: number;
  totalCasualties: number;
}

// ── Halk & Protestolar ─────────────────────

export interface Protest {
  id: string;
  title: string;
  reason: string;
  severity: ProtestSeverity;
  participants: number;   // tahmini katılımcı
  startYear: number;
  isActive: boolean;
  suppressedViolently: boolean;
}

export interface PublicState {
  support: number;        // 0-100
  mood: string;           // 'mutlu' | 'nötr' | 'öfkeli' | 'isyankar'
  activeProtests: Protest[];
  revoltRisk: number;     // 0-100
  totalProtests: number;
  pressFreedom: number;   // 0-100
  electionConfidence: number; // 0-100
}

// ── Mektup Sistemi ─────────────────────────

export interface DiplomaticLetter {
  id: string;
  fromCountryId: string;
  fromCountryName: string;
  fromFlag: string;
  type: LetterType;
  title: string;
  content: string;
  year: number;
  isRead: boolean;
  isReplied: boolean;
  options: LetterOption[];
  expiresInYears?: number; // kaç yıl sonra geçerliliğini kaybeder
}

export interface LetterOption {
  id: string;
  label: string;
  description: string;
  effects: Record<string, number>;
}

export interface LetterState {
  inbox: DiplomaticLetter[];
  archived: DiplomaticLetter[];
  unreadCount: number;
}

// ── Kaçış Planı ────────────────────────────

export interface EscapePlan {
  isPreparado: boolean;     // plan hazır mı?
  targetCountry: string;    // hedef ülke ID
  preparationLevel: number; // 0-100
  interpolRisk: number;     // 0-100
  estimatedWealth: number;  // kaçışta yanına alacağı servet
  lastAttemptResult?: {     // son kaçış girişimi sonucu
    attempted: boolean;
    succeeded: boolean;
    destination: string;
    interpolCaught: boolean;
    offshoreSeized: boolean;
  };
}

// ── Gizli Efekt ────────────────────────────

export interface HiddenEffect {
  id: string;
  metric: string;
  delta: number;
  delay: number;
  reason: string;
}

export interface QueuedHiddenEffect extends HiddenEffect {
  activateAtYear: number;
  sourceEventId: string;
}

// ── Olay Sistemi ───────────────────────────

export interface EventChoice {
  id: string;
  label: string;
  description: string;
  immediateEffects: Record<string, number>;
  hiddenEffects: HiddenEffect[];
  consequence?: string;
}

export interface GameEvent {
  id: string;
  category: EventCategory;
  severity: number;
  title: string;
  description: string;
  choices: EventChoice[];
  followUp?: { campaign: import('./campaign').CampaignId; outcome: 'kept' | 'broken'; yearInOffice: number };
  minYear?: number;
  maxOccurrences?: number;
}

// ── Seçim ──────────────────────────────────

export interface ElectionResult {
  year: number;
  score: number;
  won: boolean;
  margin: number;
  fraudUsed: boolean;
  fraudDiscovered?: boolean;
  opponentStrength: number;
}

// ── Olay Geçmişi ──────────────────────────

export interface EventHistoryEntry {
  year: number;
  eventId: string;
  title: string;
  category: EventCategory;
  severity: number;
  chosenOption: string;
  chosenLabel: string;
}

// ── Kriz Kaydı ─────────────────────────────

export interface CrisisLog {
  coupAttempts: number;
  revolutionAttempts: number;
  assassinationAttempts: number;
  failedCoups: number;
  economicCrises: number;
  warsStarted: number;
  warsCurrent: number;
  protestsSuppressed: number;
}

// ── Oyun Ayarları ──────────────────────────

export interface GameSettings {
  militarySpending: number;
  socialSpending: number;
  pressureFreedom: boolean;
  intelligenceFunding: 'low' | 'medium' | 'high';
}

// ── Yıllık Modifierlar ─────────────────────

export interface YearlyModifiers {
  economyModifier: number;
  supportModifier: number;
  stabilityModifier: number;
  corruptionModifier: number;
  militaryModifier: number;
  foreignModifier: number;
}

// ── Metrik Geçmişi ─────────────────────────

export interface MetricHistory {
  economyHistory: number[];
  supportHistory: number[];
  stabilityHistory: number[];
  corruptionHistory: number[];
}

// ── Oyun Meta ──────────────────────────────

export interface GameMeta {
  version: string;
  saveId: string;
  countryName: string;   // 'Türkiye Cumhuriyeti'
  playerName: string;
  currentYear: number;
  yearsInPower: number;
  termNumber: number;
  nextElectionYear: number;
  gameOver: boolean;
  difficulty: Difficulty;
  partyId: string;
  advisorIds: string[];
  endingType?: EndingType;   // oyun sonu türü
  endingReason?: string;     // oyun sonu açıklaması
}

// ── Ana Oyun State ─────────────────────────

export interface GameState {
  campaign?: import('./campaign').CampaignProgress;
  privateAnswers?: import('./privateLife').PrivateAnswers;
  backstage?: import('./backstage').BackstageRecord[];
  meta: GameMeta;
  economy: EconomyState;
  centralBank: CentralBankState;
  offshore: OffshoreState;
  political: PoliticalState;
  hidden: HiddenState;
  mafia: MafiaState;
  diplomacy: DiplomacyState;
  military: MilitaryState;
  public: PublicState;
  letters: LetterState;
  escapePlan: EscapePlan;
  yearlyModifiers: YearlyModifiers;
  hiddenEffectQueue: QueuedHiddenEffect[];
  history: MetricHistory;
  eventHistory: EventHistoryEntry[];
  elections: ElectionResult[];
  crisisLog: CrisisLog;
  settings: GameSettings;
  actionPoints: ActionPointsState;
}

// ── Tur Sonucu ─────────────────────────────

export interface TurnResult {
  state: GameState;
  event: GameEvent | null;
  gameOver: boolean;
  ending: EndingType | null;
  electionThisYear: boolean;
  electionResult: ElectionResult | null;
  coupAttempted: boolean;
  coupSucceeded: boolean;
  revolutionAttempted: boolean;
  revolutionSucceeded: boolean;
  assassinationAttempted: boolean;
  assassinationSucceeded: boolean;
  warnings: string[];
}

// ── Kriz Müdahale Sistemi ──────────────────

export type CrisisType = 'coup' | 'revolution' | 'assassination';

export interface CrisisOption {
  id: string;
  label: string;
  icon: string;
  description: string;
  successChance: number; // 0-100
}

export interface CrisisData {
  type: CrisisType;
  title: string;
  description: string;
  options: CrisisOption[];
  state: GameState; // state at crisis point
}

export interface PendingElection {
  isElectionYear: boolean;
  electionScore: number; // pre-fraud score
  canUseFraud: boolean;
  fraudCapacity: number;
  state: GameState; // state at election point
}

// ── Kategori Ağırlıkları ───────────────────

export type CategoryWeights = Record<EventCategory, number>;

// ── Aksiyon Noktası Sistemi ────────────────

export interface ActionPointsState {
  current: number;          // Kalan AP (her tur 3)
  max: number;              // Tur başına max AP
  cooldowns: Record<string, number>; // aksiyon_id → kalan tur
}

export interface ActionResult {
  success: boolean;
  title: string;
  effects: { label: string; value: string; positive: boolean }[];
  warning?: string;
}

// ── AP Maliyetleri ─────────────────────────

export const AP_COSTS: Record<string, number> = {
  prepareEscape: 1,
  changeIntelligenceFunding: 1,
  changeInterestRate: 1,
  printMoney: 2,
  appointGovernor: 2,
  transferOffshore: 1,
  improveRelation: 1,
  signTradeAgreement: 2,
  imposeSanctions: 2,
  changeMilitarySpending: 1,
  launchOperation: 2,
  makeMafiaDeal: 2,
  rejectMafiaBoss: 2,
  exposeMafiaBoss: 2,
  suppressProtest: 1,
  negotiateProtest: 1,
  togglePressFreedom: 1,
  changeSocialSpending: 1,
};

export const COOLDOWNS: Record<string, number> = {
  prepareEscape: 1,
  changeIntelligenceFunding: 1,
  printMoney: 2,
  appointGovernor: 3,
  launchOperation: 2,
  togglePressFreedom: 2,
  changeInterestRate: 1,       // Her tur 1 kez
  changeMilitarySpending: 1,   // Her tur 1 kez
  improveRelation: 1,          // Her tur 1 ülke
  signTradeAgreement: 2,       // 2 turda 1
  imposeSanctions: 2,          // 2 turda 1
  makeMafiaDeal: 2,            // 2 turda 1
  rejectMafiaBoss: 1,          // Her tur 1
  exposeMafiaBoss: 3,          // 3 turda 1
  suppressProtest: 1,          // Her tur 1
  negotiateProtest: 1,         // Her tur 1
  transferOffshore: 2,         // 2 turda 1
  changeSocialSpending: 1,     // Her tur 1 kez
};

// ── Utility ────────────────────────────────

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
