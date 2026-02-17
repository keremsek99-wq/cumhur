// ─────────────────────────────────────────
// Cumhur — Cumhurbaşkanlığı Design System v3
// Navy-gold-red presidential palette
// Turkish state aesthetic with glassmorphism
// ─────────────────────────────────────────

export const COLORS = {
    // Background tones (deep navy — Cumhurbaşkanlığı Külliyesi gecesi)
    bg: {
        primary: '#060810',
        secondary: '#0a0f1a',
        card: 'rgba(15,25,50,0.55)',
        cardElevated: 'rgba(20,35,65,0.65)',
        cardSolid: '#101828',
        overlay: 'rgba(4,6,14,0.92)',
        glass: 'rgba(15,25,50,0.35)',
        glassBorder: 'rgba(201,168,76,0.12)',
    },

    // Gradient stops (navy — devlet lacivert)
    gradient: {
        primaryStart: '#0d1525',
        primaryMid: '#1a2540',
        primaryEnd: '#101828',
        goldStart: '#c9a84c',
        goldEnd: '#e8d48b',
        dangerStart: '#e30a17',
        dangerEnd: '#8b0000',
        successStart: '#1a6b4a',
        successEnd: '#2dd47b',
    },

    // Metric color system — muted, official
    metric: {
        green: '#2dd47b',
        yellow: '#e8b839',
        red: '#e3302b',
        greenDark: 'rgba(45,212,123,0.12)',
        yellowDark: 'rgba(232,184,57,0.12)',
        redDark: 'rgba(227,48,43,0.12)',
        greenGlow: 'rgba(45,212,123,0.35)',
        yellowGlow: 'rgba(232,184,57,0.35)',
        redGlow: 'rgba(227,48,43,0.35)',
    },

    // Accent colors — Cumhurbaşkanlığı protokolü
    accent: {
        gold: '#c9a84c',            // Cumhurbaşkanlığı forsu altını
        goldLight: '#e8d48b',       // Açık altın
        navy: '#1a2540',            // Devlet laciverti
        navyLight: '#2a3a5c',       // Açık lacivert
        red: '#e30a17',             // Bayrak kırmızısı
        redLight: '#ff3b3b',        // Açık kırmızı
        purple: '#6b5b8a',          // Saray moru (secondary)
        purpleLight: '#9b8bb5',
        blue: '#3567a6',            // Devlet mavisi
        cyan: '#4a8fa8',
        emerald: '#2a8a5c',
        rose: '#c94040',
    },

    // Text — krem-beyaz tonları
    text: {
        primary: '#f0ece4',         // Krem beyaz (saray duvarı)
        secondary: '#a8a4a0',       // Taş grisi
        muted: '#6b6860',           // Koyu kum
        gold: '#c9a84c',            // Altın vurgu
        accent: '#9b8bb5',          // Mor vurgu
        inverse: '#060810',         // Koyu zemin üstü
    },

    // Severity borders — resmi tehdit seviyeleri
    severity: {
        1: '#3567a6',     // Mavi — düşük
        2: '#e8b839',     // Altın — orta
        3: '#d4740a',     // Turuncu — ciddi
        4: '#e30a17',     // Kırmızı — kritik
        5: '#8b0000',     // Koyu kırmızı — felaket
    } as Record<number, string>,

    // Category theme colors — resmi sınıflandırma
    category: {
        economicCrisis: '#c94040',
        militaryUnrest: '#d4740a',
        publicProtest: '#e8b839',
        corruptionScandal: '#6b5b8a',
        foreignPressure: '#3567a6',
        mafiaDemand: '#5a5a6a',
        deepStateMove: '#4a3d6b',
        opportunity: '#2a8a5c',
        naturalDisaster: '#5c6a7a',
        electionSeason: '#c9a84c',
    },
} as const;

export const SPACING = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 28,
    xxxl: 40,
    giant: 60,
} as const;

export const RADIUS = {
    sm: 6,
    md: 10,
    lg: 14,
    xl: 20,
    xxl: 28,
    full: 9999,
} as const;

// ── Metric Color Helper ─────────────────────
export function getMetricColor(value: number, inverted: boolean = false): string {
    const v = inverted ? 100 - value : value;
    if (v > 70) return COLORS.metric.green;
    if (v >= 40) return COLORS.metric.yellow;
    return COLORS.metric.red;
}

export function getMetricBgColor(value: number, inverted: boolean = false): string {
    const v = inverted ? 100 - value : value;
    if (v > 70) return COLORS.metric.greenDark;
    if (v >= 40) return COLORS.metric.yellowDark;
    return COLORS.metric.redDark;
}

export function getMetricGlow(value: number, inverted: boolean = false): string {
    const v = inverted ? 100 - value : value;
    if (v > 70) return COLORS.metric.greenGlow;
    if (v >= 40) return COLORS.metric.yellowGlow;
    return COLORS.metric.redGlow;
}

export function getSeverityColor(severity: number): string {
    return COLORS.severity[severity] || COLORS.severity[2];
}

// ── Risk seviyesi hesaplama (DecisionButton & Confirmation) ──
export function getRiskLevel(effects: Record<string, number>): 'low' | 'medium' | 'high' | 'critical' {
    const values = Object.entries(effects);
    let maxNeg = 0;
    let totalNeg = 0;
    for (const [key, val] of values) {
        const effective = key === 'corruption' ? -val : val; // corruption inverted
        if (effective < 0) {
            maxNeg = Math.max(maxNeg, Math.abs(effective));
            totalNeg += Math.abs(effective);
        }
    }
    if (maxNeg >= 12 || totalNeg >= 20) return 'critical';
    if (maxNeg >= 8 || totalNeg >= 14) return 'high';
    if (maxNeg >= 5 || totalNeg >= 8) return 'medium';
    return 'low';
}

export const RISK_COLORS: Record<string, string> = {
    low: COLORS.metric.green,
    medium: COLORS.metric.yellow,
    high: '#d4740a',
    critical: COLORS.metric.red,
};

export const RISK_LABELS: Record<string, string> = {
    low: 'DÜŞÜK RİSK',
    medium: 'ORTA RİSK',
    high: 'YÜKSEK RİSK',
    critical: 'KRİTİK RİSK',
};

// ── Turkish Category Map ─────────────────────
export const CATEGORY_TR: Record<string, string> = {
    economicCrisis: 'EKONOMİK KRİZ',
    militaryUnrest: 'ASKERİ HUZURSUZLUK',
    publicProtest: 'HALK PROTESTOSU',
    corruptionScandal: 'YOLSUZLUK SKANDALI',
    foreignPressure: 'DIŞ BASKI',
    mafiaDemand: 'MAFYA TALEBİ',
    deepStateMove: 'DERİN DEVLET HAMLESİ',
    opportunity: 'FIRSAT',
    naturalDisaster: 'DOĞAL AFET',
    electionSeason: 'SEÇİM DÖNEMİ',
};

// ── Turkish Severity Labels ──────────────────
export const SEVERITY_TR: Record<number, string> = {
    1: 'Önemsiz',
    2: 'Orta',
    3: 'Ciddi',
    4: 'Kritik',
    5: 'Felaket',
};

// ── Metric Icons ─────────────────────────────
export const METRIC_ICONS: Record<string, string> = {
    economy: '📊',
    publicSupport: '👥',
    stability: '🏛️',
    corruption: '💰',
    militaryLoyalty: '⚔️',
    foreignRelations: '🌍',
};

// ── Metric Turkish Names ─────────────────────
export const METRIC_TR: Record<string, string> = {
    economy: 'Ekonomi',
    publicSupport: 'Destek',
    stability: 'İstikrar',
    corruption: 'Yolsuzluk',
    militaryLoyalty: 'Ordu',
    foreignRelations: 'Dış İlişkiler',
};

// ── Category Descriptions ────────────────────
export const CATEGORY_DESC_TR: Record<string, string> = {
    economicCrisis: 'Mali denge tehdit altında',
    militaryUnrest: 'Askeri güçler huzursuz',
    publicProtest: 'Halk sokaklarda',
    corruptionScandal: 'Yolsuzluk ifşa edildi',
    foreignPressure: 'Uluslararası baskı artıyor',
    mafiaDemand: 'Yeraltı dünyası kapıda',
    deepStateMove: 'Gölge güçler harekette',
    opportunity: 'Yeni bir fırsat doğuyor',
    naturalDisaster: 'Doğa felaketi yaşanıyor',
    electionSeason: 'Seçim yaklaşıyor',
};

// ── Category Icon Map ────────────────────────
export const CATEGORY_ICONS: Record<string, string> = {
    economicCrisis: '📉',
    militaryUnrest: '⚔️',
    publicProtest: '📢',
    corruptionScandal: '💰',
    foreignPressure: '🌍',
    mafiaDemand: '🕶️',
    deepStateMove: '🕵️',
    opportunity: '🌟',
    naturalDisaster: '🌪️',
    electionSeason: '🗳️',
};

// ═══════════════════════════════════════════
// GOLD THEME — Premium Altın Cumhurbaşkanlığı
// ═══════════════════════════════════════════

export const GOLD_COLORS = {
    // Background — deep warm bronze-black
    bg: {
        primary: '#0a0806',
        secondary: '#14100a',
        card: 'rgba(30,22,10,0.65)',
        cardElevated: 'rgba(45,32,12,0.70)',
        cardSolid: '#1a1208',
        overlay: 'rgba(10,8,4,0.94)',
        glass: 'rgba(30,22,10,0.40)',
        glassBorder: 'rgba(218,186,96,0.18)',
    },

    // Gradient — rich gold tones
    gradient: {
        primaryStart: '#1a1408',
        primaryMid: '#2a2010',
        primaryEnd: '#181008',
        goldStart: '#daba60',
        goldEnd: '#f0e0a0',
        dangerStart: '#e30a17',
        dangerEnd: '#8b0000',
        successStart: '#1a6b4a',
        successEnd: '#2dd47b',
    },

    // Metrics — same for consistency
    metric: COLORS.metric,

    // Accent — warmer gold palette
    accent: {
        gold: '#daba60',
        goldLight: '#f0e0a0',
        navy: '#2a2010',
        navyLight: '#3a3020',
        red: '#e30a17',
        redLight: '#ff3b3b',
        purple: '#8a7050',
        purpleLight: '#b09870',
        blue: '#6a8540',
        cyan: '#7a9558',
        emerald: '#2a8a5c',
        rose: '#c94040',
    },

    // Text — warm cream
    text: {
        primary: '#f5ecd8',
        secondary: '#b8a888',
        muted: '#7a6a50',
        gold: '#daba60',
        accent: '#b09870',
        inverse: '#0a0806',
    },

    // Same severity/category systems
    severity: COLORS.severity,
    category: COLORS.category,
} as const;

/** Get the active theme colors based on premium gold theme unlock */
export function getThemeColors(): typeof COLORS {
    try {
        // Dynamic import to avoid circular deps — check premiumStore if available
        const { usePremiumStore } = require('../store/premiumStore');
        const goldUnlocked = usePremiumStore.getState().goldThemeUnlocked;
        return goldUnlocked ? (GOLD_COLORS as any) : COLORS;
    } catch {
        return COLORS;
    }
}

