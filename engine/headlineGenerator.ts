// ─────────────────────────────────────────
// Cumhur — Headline Generator Engine
// Generates news headlines from game state
// changes between turns
// ─────────────────────────────────────────

import { GameState, TurnResult } from './types';

export interface Headline {
    text: string;
    icon: string;
    tone: 'positive' | 'negative' | 'neutral' | 'dramatic';
}

// ── Turkish newspaper names for variety ───
const NEWSPAPERS = [
    'Cumhuriyet', 'Hürriyet', 'Milliyet', 'Sabah',
    'Sözcü', 'Yeni Şafak', 'Vatan', 'Star',
];

function pickPaper(): string {
    return NEWSPAPERS[Math.floor(Math.random() * NEWSPAPERS.length)];
}

/**
 * Generate headlines based on delta between turns.
 * Each headline captures a meaningful change for the player.
 */
export function generateHeadlines(
    currentState: GameState,
    previousState: GameState | undefined,
    turnResult: TurnResult
): Headline[] {
    const headlines: Headline[] = [];
    if (!previousState) return headlines;

    const curr = currentState;
    const prev = previousState;

    // ── Economy Headlines ───────────────────
    const econDelta = curr.economy.score - prev.economy.score;
    if (econDelta > 5) {
        headlines.push({
            text: `📰 ${pickPaper()}: "Ekonomi rüzgar gibi! Büyüme ivme kazandı"`,
            icon: '📈', tone: 'positive',
        });
    } else if (econDelta < -5) {
        headlines.push({
            text: `📰 ${pickPaper()}: "Ekonomik kriz derinleşiyor — halk tedirgin"`,
            icon: '📉', tone: 'negative',
        });
    }

    // Inflation shocks
    if (curr.economy.inflation > 80 && prev.economy.inflation <= 80) {
        headlines.push({
            text: '"Market rafları boşalıyor" — enflasyon kontrolden çıktı',
            icon: '🔥', tone: 'negative',
        });
    } else if (curr.economy.inflation < 15 && prev.economy.inflation >= 15) {
        headlines.push({
            text: '"Fiyat istikrarı sağlandı" — Merkez Bankası başarılı',
            icon: '✅', tone: 'positive',
        });
    }

    // Unemployment
    if (curr.economy.unemployment > 20 && prev.economy.unemployment <= 20) {
        headlines.push({
            text: `İşsizlik %${curr.economy.unemployment.toFixed(0)}'e çıktı — fabrikalar kapanıyor`,
            icon: '🏭', tone: 'negative',
        });
    }

    // ── Political Headlines ─────────────────
    const supportDelta = curr.political.publicSupport - prev.political.publicSupport;
    if (supportDelta > 8) {
        headlines.push({
            text: `"Cumhurbaşkanına destek rekor seviyede" — son anketler`,
            icon: '👥', tone: 'positive',
        });
    } else if (supportDelta < -8) {
        headlines.push({
            text: `"Kamuoyu desteği eriyor" — muhalefet güçleniyor`,
            icon: '📊', tone: 'negative',
        });
    }

    // Corruption scandals
    const corruptionDelta = curr.political.corruption - prev.political.corruption;
    if (corruptionDelta > 10) {
        headlines.push({
            text: `📰 ${pickPaper()}: "Yeni yolsuzluk iddiaları gündemde"`,
            icon: '💰', tone: 'negative',
        });
    } else if (corruptionDelta < -5) {
        headlines.push({
            text: '"Şeffaflık reformları meyvesini veriyor"',
            icon: '⚖️', tone: 'positive',
        });
    }

    // Military loyalty shifts
    const militaryDelta = curr.political.militaryLoyalty - prev.political.militaryLoyalty;
    if (militaryDelta < -10) {
        headlines.push({
            text: '"Orduda huzursuzluk" — generaller memnun değil',
            icon: '⚔️', tone: 'dramatic',
        });
    } else if (militaryDelta > 10) {
        headlines.push({
            text: '"TSK tam destek veriyor" — ordu-hükümet ilişkileri güçlü',
            icon: '🛡️', tone: 'positive',
        });
    }

    // Stability
    const stabilityDelta = curr.political.stability - prev.political.stability;
    if (stabilityDelta < -10) {
        headlines.push({
            text: '"Siyasi kriz endişesi" — istikrar sarsılıyor',
            icon: '⚠️', tone: 'negative',
        });
    }

    // Foreign relations
    const foreignDelta = curr.political.foreignRelations - prev.political.foreignRelations;
    if (foreignDelta > 8) {
        headlines.push({
            text: '"Dış politikada başarı" — uluslararası prestij artıyor',
            icon: '🌍', tone: 'positive',
        });
    } else if (foreignDelta < -8) {
        headlines.push({
            text: `📰 ${pickPaper()}: "Uluslararası izolasyon tehlikesi"`,
            icon: '🚫', tone: 'negative',
        });
    }

    // ── Crisis Headlines ────────────────────
    if (turnResult.coupAttempted) {
        if (turnResult.coupSucceeded) {
            headlines.push({
                text: '🚨 SON DAKİKA: Askeri darbe gerçekleşti — iktidar el değiştirdi!',
                icon: '⚔️', tone: 'dramatic',
            });
        } else {
            headlines.push({
                text: '🚨 SON DAKİKA: Darbe girişimi bastırıldı!',
                icon: '🛡️', tone: 'dramatic',
            });
        }
    }

    if (turnResult.revolutionAttempted) {
        headlines.push({
            text: '🚨 Halk meydanlara indi — devrim rüzgarları esiyor!',
            icon: '✊', tone: 'dramatic',
        });
    }

    if (turnResult.assassinationAttempted) {
        if (turnResult.assassinationSucceeded) {
            headlines.push({
                text: '🚨 SON DAKİKA: Cumhurbaşkanına silahlı saldırı — hayatını kaybetti',
                icon: '🎯', tone: 'dramatic',
            });
        } else {
            headlines.push({
                text: '🚨 Suikast girişimi engellendi — güvenlik alarm seviyesi yükseltildi',
                icon: '🔍', tone: 'dramatic',
            });
        }
    }

    // ── Election Headlines ──────────────────
    if (turnResult.electionThisYear && turnResult.electionResult) {
        const er = turnResult.electionResult;
        if (er.won) {
            headlines.push({
                text: `🗳️ SE⁠ÇİM SONUÇLARI: Cumhurbaşkanı %${er.score.toFixed(1)} oyla yeniden seçildi!`,
                icon: '🎉', tone: 'positive',
            });
        } else {
            headlines.push({
                text: `🗳️ SEÇİM SONUÇLARI: Muhalefet %${(100 - er.score).toFixed(1)} ile zafere ulaştı`,
                icon: '📊', tone: 'negative',
            });
        }
        if (er.fraudUsed) {
            headlines.push({
                text: `📰 ${pickPaper()}: "Seçimde usulsüzlük iddialar⁠ı" — uluslararası gözlemciler endişeli`,
                icon: '🎭', tone: 'dramatic',
            });
        }
    }

    // ── War Headlines ───────────────────────
    if (curr.military.activeWars.length > 0) {
        const war = curr.military.activeWars[0];
        headlines.push({
            text: `${war.opponentName} savaşı devam ediyor — ${war.turkishCasualties} şehit`,
            icon: '⚔️', tone: 'dramatic',
        });
    }

    // ── Protests ────────────────────────────
    if (curr.public.activeProtests.length > prev.public.activeProtests.length) {
        headlines.push({
            text: '"Sokaklar kaynıyor" — yeni protesto dalgası başladı',
            icon: '📢', tone: 'negative',
        });
    }

    // ── Mafia / Deep State ──────────────────
    if (curr.hidden.mafiaPower > 70 && prev.hidden.mafiaPower <= 70) {
        headlines.push({
            text: '"Organize suç örgütleri güçleniyor" — güvenlik güçleri yetersiz',
            icon: '🕶️', tone: 'negative',
        });
    }

    // ── Generic filler if no headlines ───────
    if (headlines.length === 0) {
        const fillers: Headline[] = [
            { text: `${curr.meta.currentYear} yılı sakin geçiyor — rutin gelişmeler`, icon: '🗞️', tone: 'neutral' },
            { text: '"Cumhurbaşkanlığı\'ndan açıklama bekleniyor"', icon: '🏛️', tone: 'neutral' },
            { text: `Ekonomi %${curr.economy.gdpGrowthRate.toFixed(1)} büyüdü — analistler değerlendiriyor`, icon: '📊', tone: 'neutral' },
        ];
        headlines.push(fillers[Math.floor(Math.random() * fillers.length)]);
    }

    // Return max 3 headlines, prioritizing dramatic ones
    return headlines
        .sort((a, b) => {
            const order = { dramatic: 0, negative: 1, positive: 2, neutral: 3 };
            return order[a.tone] - order[b.tone];
        })
        .slice(0, 3);
}
