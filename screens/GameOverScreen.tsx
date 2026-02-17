// ─────────────────────────────────────────
// Cumhur v6 — Oyun Bitti Ekranı (Deluxe)
// Regime summary, event timeline, achievements,
// metric comparison bars, animated score counter
// ─────────────────────────────────────────

import React, { useEffect, useRef, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    SafeAreaView,
    Animated,
    Alert,
    Dimensions,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import {
    COLORS, SPACING, RADIUS, getSeverityColor,
    CATEGORY_ICONS, CATEGORY_TR,
} from '../components/theme';
import { useGameStore } from '../store/gameStore';
import { calcFinalScore } from '../engine/gameLoop';
import { EndingType, EventCategory } from '../engine/types';
import { getTranslations } from '../i18n';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ── Ending Narrative Lookup ─────────────────
function getEndingNarrative(endingType?: EndingType) {
    if (!endingType) {
        return { emoji: '🏛️', title: 'Dönem Sona Erdi', sub: 'Görev süreniz doldu.', color: COLORS.text.muted };
    }
    const key = endingType as string;
    const narrative = getTranslations().endings[key];
    if (narrative) return narrative;
    return { emoji: '❓', title: 'Bilinmeyen Son', sub: 'Beklenmedik bir şekilde göreviniz sona erdi.', color: COLORS.text.muted };
}

// ── Regime Type Analysis ────────────────────
interface RegimeProfile {
    type: string;
    emoji: string;
    description: string;
    color: string;
}

function analyzeRegime(state: any): RegimeProfile {
    const sup = state.political.publicSupport;
    const eco = state.economy.score;
    const cor = state.political.corruption;
    const mil = state.political.militaryLoyalty;
    const media = state.political.mediaControl;
    const deals = state.hidden.totalMafiaDeals ?? 0;
    const years = state.meta.yearsInPower;

    if (cor > 70 && deals > 3) return {
        type: 'Mafya Devleti', emoji: '🎭',
        description: 'Organize suçla iç içe bir yönetim kurdunuz.',
        color: '#FF4444',
    };
    if (media > 70 && sup < 40) return {
        type: 'Diktatör', emoji: '👑',
        description: 'Medyayı kontrol altına alıp muhalefeti bastırdınız.',
        color: '#FF6B35',
    };
    if (mil > 75 && sup < 50) return {
        type: 'Askeri Vesayet', emoji: '⚔️',
        description: 'Orduya dayanarak iktidarınızı sürdürdünüz.',
        color: '#8B4513',
    };
    if (sup > 70 && eco > 65 && cor < 35) return {
        type: 'Halk Kahramanı', emoji: '🌟',
        description: 'Sevilen, başarılı ve dürüst bir lider oldunuz.',
        color: COLORS.accent.goldLight,
    };
    if (eco > 75 && sup > 50) return {
        type: 'Ekonomi Dahisi', emoji: '📈',
        description: 'Ekonomik kalkınmaya odaklanarak ülkeyi zenginleştirdiniz.',
        color: COLORS.metric.green,
    };
    if (sup > 65 && cor < 40) return {
        type: 'Reformcu', emoji: '🏛️',
        description: 'Demokratik reformlarla halkın güvenini kazandınız.',
        color: COLORS.accent.blue,
    };
    if (years > 15) return {
        type: 'Uzun Saltanat', emoji: '🏰',
        description: 'Uzun süre hayatta kaldınız — ama ne pahasına?',
        color: '#9B59B6',
    };
    if (cor > 50) return {
        type: 'Yolsuz Lider', emoji: '💰',
        description: 'Yolsuzluk rejimin temel taşı oldu.',
        color: COLORS.metric.yellow,
    };
    return {
        type: 'Kaotik Lider', emoji: '🌪️',
        description: 'Ne olduğunu tam olarak kendiniz bile anlamadınız.',
        color: COLORS.text.secondary,
    };
}

// ── Achievements ────────────────────────────
interface Achievement {
    id: string;
    emoji: string;
    title: string;
    description: string;
    color: string;
    unlocked: boolean;
}

function calcAchievements(state: any): Achievement[] {
    const all: Achievement[] = [
        {
            id: 'long_reign', emoji: '🏛️', title: 'Uzun Saltanat',
            description: '15+ yıl iktidarda kal',
            color: '#9B59B6',
            unlocked: state.meta.yearsInPower >= 15,
        },
        {
            id: 'democrat', emoji: '🗳️', title: 'Demokrat',
            description: '3+ seçim kazan',
            color: COLORS.accent.blue,
            unlocked: state.meta.termNumber >= 3,
        },
        {
            id: 'rich_nation', emoji: '💰', title: 'Zengin Ülke',
            description: 'Ekonomi %80+ ile bitir',
            color: COLORS.metric.green,
            unlocked: state.economy.score >= 80,
        },
        {
            id: 'popular', emoji: '❤️', title: 'Sevilen Lider',
            description: 'Halk desteği %75+ ile bitir',
            color: '#FF6B9D',
            unlocked: state.political.publicSupport >= 75,
        },
        {
            id: 'clean_politics', emoji: '🧹', title: 'Temiz Siyaset',
            description: 'Yolsuzluk %25 altında bitir',
            color: '#2ECC71',
            unlocked: state.political.corruption <= 25,
        },
        {
            id: 'mafia_boss', emoji: '🤝', title: 'Mafya Dostu',
            description: '5+ mafya anlaşması yap',
            color: '#E74C3C',
            unlocked: (state.hidden.totalMafiaDeals ?? 0) >= 5,
        },
        {
            id: 'survivor', emoji: '🛡️', title: 'Survivor',
            description: 'Darbe teşebbüsünden kurtul',
            color: COLORS.severity[3],
            unlocked: state.crisisLog.coupAttempts > 0 && !state.meta.gameOver,
        },
        {
            id: 'iron_fist', emoji: '✊', title: 'Demir Yumruk',
            description: 'Askeri sadakat %90+ ile bitir',
            color: '#8B4513',
            unlocked: state.political.militaryLoyalty >= 90,
        },
        {
            id: 'media_king', emoji: '📺', title: 'Medya Kralı',
            description: 'Medya kontrolü %80+ ile bitir',
            color: '#3498DB',
            unlocked: state.political.mediaControl >= 80,
        },
        {
            id: 'peaceful', emoji: '🕊️', title: 'Barışçı',
            description: 'Hiç askeri operasyon yapma',
            color: '#ECF0F1',
            unlocked: (state.military?.completedOperations ?? 0) === 0,
        },
    ];
    return all;
}

// ── Metric Bar Component ────────────────────
function MetricBar({ label, startValue, endValue, icon, maxVal = 100 }: {
    label: string; startValue: number; endValue: number; icon: string; maxVal?: number;
}) {
    const startPct = Math.min((startValue / maxVal) * 100, 100);
    const endPct = Math.min((endValue / maxVal) * 100, 100);
    const diff = endValue - startValue;
    const diffColor = diff > 0 ? COLORS.metric.green : diff < 0 ? COLORS.metric.red : COLORS.text.muted;

    return (
        <View style={metricStyles.container}>
            <View style={metricStyles.labelRow}>
                <Text style={metricStyles.icon}>{icon}</Text>
                <Text style={metricStyles.label}>{label}</Text>
                <Text style={[metricStyles.diff, { color: diffColor }]}>
                    {diff > 0 ? '+' : ''}{Math.round(diff)}
                </Text>
            </View>
            <View style={metricStyles.barBg}>
                {/* Start ghost bar */}
                <View style={[metricStyles.barStart, { width: `${startPct}%` }]} />
                {/* End bar */}
                <View style={[metricStyles.barEnd, {
                    width: `${endPct}%`,
                    backgroundColor: endPct > 60 ? COLORS.metric.green + '90' :
                        endPct > 35 ? COLORS.metric.yellow + '90' : COLORS.metric.red + '90',
                }]} />
            </View>
            <View style={metricStyles.valRow}>
                <Text style={metricStyles.valText}>{Math.round(startValue)}</Text>
                <Text style={metricStyles.arrow}>→</Text>
                <Text style={[metricStyles.valText, { color: diffColor, fontWeight: '900' }]}>
                    {Math.round(endValue)}
                </Text>
            </View>
        </View>
    );
}

const metricStyles = StyleSheet.create({
    container: { marginBottom: SPACING.md },
    labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
    icon: { fontSize: 13 },
    label: { color: COLORS.text.secondary, fontSize: 11, fontWeight: '700', flex: 1 },
    diff: { fontSize: 12, fontWeight: '900', fontVariant: ['tabular-nums'] as any },
    barBg: { height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden', position: 'relative' },
    barStart: { position: 'absolute', height: '100%', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 5 },
    barEnd: { height: '100%', borderRadius: 5, minWidth: 2 },
    valRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
    valText: { color: COLORS.text.muted, fontSize: 9, fontWeight: '700', fontVariant: ['tabular-nums'] as any },
    arrow: { color: COLORS.text.muted, fontSize: 8 },
});

// ═══════════════════════════════════════════
// ═── MAIN COMPONENT ─────────────────────
// ═══════════════════════════════════════════

export default function GameOverScreen() {
    const { gameState, resetGame, finalScore, turnResult } = useGameStore();
    const scaleAnim = useRef(new Animated.Value(0)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const statsAnim = useRef(new Animated.Value(0)).current;
    const narrativeAnim = useRef(new Animated.Value(0)).current;
    const shareAnim = useRef(new Animated.Value(0)).current;

    const [displayScore, setDisplayScore] = useState(0);
    const scoreTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    if (!gameState) return null;

    const state = gameState;
    const yearsInPower = state.meta.yearsInPower;
    const crisisLog = state.crisisLog;

    const endingType = state.meta.endingType ?? turnResult?.ending ?? undefined;
    const score = finalScore ?? (endingType ? calcFinalScore(state, endingType) : 0);
    const ending = getEndingNarrative(endingType);
    const endingColor = ending.color;

    const t = getTranslations();

    const getGrade = (s: number) => {
        if (s >= 90) return { grade: 'S', color: COLORS.accent.goldLight, ...t.gameOver.gradeS };
        if (s >= 75) return { grade: 'A', color: COLORS.metric.green, ...t.gameOver.gradeA };
        if (s >= 60) return { grade: 'B', color: COLORS.accent.blue, ...t.gameOver.gradeB };
        if (s >= 45) return { grade: 'C', color: COLORS.metric.yellow, ...t.gameOver.gradeC };
        if (s >= 30) return { grade: 'D', color: COLORS.severity[3], ...t.gameOver.gradeD };
        return { grade: 'F', color: COLORS.metric.red, ...t.gameOver.gradeF };
    };

    const { grade, color } = getGrade(score);
    const regime = analyzeRegime(state);
    const achievements = calcAchievements(state);
    const unlockedAchievements = achievements.filter(a => a.unlocked);
    const lockedAchievements = achievements.filter(a => !a.unlocked);

    // Event timeline — last 5 high-severity events
    const timeline = state.eventHistory
        .filter((e: any) => e.severity >= 2)
        .slice(-6)
        .reverse();

    // Animated score counter
    useEffect(() => {
        const duration = 2000;
        const target = Math.round(score);
        const start = Date.now();
        scoreTimerRef.current = setInterval(() => {
            const elapsed = Date.now() - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - (1 - progress) * (1 - progress);
            setDisplayScore(Math.round(eased * target));
            if (progress >= 1 && scoreTimerRef.current) clearInterval(scoreTimerRef.current);
        }, 16);
        return () => { if (scoreTimerRef.current) clearInterval(scoreTimerRef.current); };
    }, [score]);

    // Sequential animations
    useEffect(() => {
        Animated.sequence([
            Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, tension: 50, friction: 6 }),
            Animated.timing(narrativeAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
            Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
            Animated.spring(statsAnim, { toValue: 1, useNativeDriver: true, tension: 40, friction: 8 }),
            Animated.spring(shareAnim, { toValue: 1, useNativeDriver: true, tension: 30, friction: 8 }),
        ]).start();
    }, []);

    // Share handler
    const handleShare = async () => {
        const text = [
            `🏛️ CUMHUR — ${score}/100 (${grade})`,
            `👑 ${regime.emoji} ${regime.type}`,
            `📅 ${yearsInPower} yıl — 🗳️ ${state.meta.termNumber} dönem`,
            `🏆 ${unlockedAchievements.length}/${achievements.length} başarım`,
            `⚡ Son: ${ending.emoji} ${ending.title}`,
            '',
            '🎮 Sen de oyna! #CumhurGame',
        ].join('\n');

        try {
            await Clipboard.setStringAsync(text);
            Alert.alert('📋 Kopyalandı!', 'Skor kartı panoya kopyalandı!');
        } catch {
            Alert.alert('Hata', 'Kopyalama başarısız.');
        }
    };

    // Starting values for metric comparison (estimate)
    const initEco = 55, initSup = 60, initStab = 50, initCor = 30, initMil = 60, initFor = 50;

    return (
        <LinearGradient
            colors={[endingColor + '20', COLORS.bg.primary, COLORS.bg.primary]}
            style={styles.gradient}
        >
            <SafeAreaView style={styles.safeArea}>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

                    {/* ═══ SCORE + GRADE HERO ═══ */}
                    <Animated.View style={[styles.gradeSection, { transform: [{ scale: scaleAnim }] }]}>
                        <Text style={styles.endingEmoji}>{ending.emoji}</Text>
                        <View style={[styles.gradeCircle, {
                            borderColor: endingColor,
                            shadowColor: endingColor,
                            shadowOffset: { width: 0, height: 0 },
                            shadowOpacity: 0.6,
                            shadowRadius: 40,
                        }]}>
                            <Text style={[styles.gradeText, { color }]}>{grade}</Text>
                        </View>
                        <Text style={styles.finalScore}>{displayScore}</Text>
                        <Text style={styles.scoreLabel}>PUAN</Text>
                    </Animated.View>

                    {/* ═══ ENDING NARRATIVE ═══ */}
                    <Animated.View style={[styles.narrativeSection, { opacity: narrativeAnim }]}>
                        <Text style={[styles.endingTitle, { color: endingColor }]}>{ending.title}</Text>
                        <View style={[styles.narrativeLine, { backgroundColor: endingColor + '40' }]} />
                        <Text style={styles.endingSub}>{ending.sub}</Text>
                        {state.meta.endingReason && (
                            <Text style={styles.endingReason}>{state.meta.endingReason}</Text>
                        )}
                    </Animated.View>

                    {/* ═══ REGIME TYPE CARD ═══ */}
                    <Animated.View style={[styles.regimeCard, {
                        opacity: fadeAnim,
                        borderLeftColor: regime.color,
                    }]}>
                        <View style={styles.regimeHeader}>
                            <Text style={styles.regimeEmoji}>{regime.emoji}</Text>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.regimeSectionLabel}>REJİM PROFİLİ</Text>
                                <Text style={[styles.regimeType, { color: regime.color }]}>{regime.type}</Text>
                            </View>
                        </View>
                        <Text style={styles.regimeDesc}>{regime.description}</Text>

                        {/* Quick stats row */}
                        <View style={styles.quickStatsRow}>
                            <View style={styles.quickStat}>
                                <Text style={styles.quickStatVal}>{yearsInPower}</Text>
                                <Text style={styles.quickStatLabel}>Yıl</Text>
                            </View>
                            <View style={styles.quickStatDivider} />
                            <View style={styles.quickStat}>
                                <Text style={styles.quickStatVal}>{state.meta.termNumber}</Text>
                                <Text style={styles.quickStatLabel}>Dönem</Text>
                            </View>
                            <View style={styles.quickStatDivider} />
                            <View style={styles.quickStat}>
                                <Text style={styles.quickStatVal}>{crisisLog.coupAttempts}</Text>
                                <Text style={styles.quickStatLabel}>Darbe</Text>
                            </View>
                            <View style={styles.quickStatDivider} />
                            <View style={styles.quickStat}>
                                <Text style={styles.quickStatVal}>{state.hidden.totalMafiaDeals ?? 0}</Text>
                                <Text style={styles.quickStatLabel}>Mafya</Text>
                            </View>
                        </View>
                    </Animated.View>

                    {/* ═══ METRIC COMPARISON ═══ */}
                    <Animated.View style={[styles.sectionCard, {
                        opacity: statsAnim,
                        transform: [{ translateY: statsAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
                    }]}>
                        <Text style={styles.sectionLabel}>📊 METRİK KARŞILAŞTIRMA</Text>
                        <Text style={styles.sectionSub}>Başlangıç → Final</Text>

                        <MetricBar label="Ekonomi" icon="📈" startValue={initEco} endValue={state.economy.score} />
                        <MetricBar label="Halk Desteği" icon="👥" startValue={initSup} endValue={state.political.publicSupport} />
                        <MetricBar label="Stabilite" icon="⚖️" startValue={initStab} endValue={state.political.stability} />
                        <MetricBar label="Yolsuzluk" icon="🎭" startValue={initCor} endValue={state.political.corruption} />
                        <MetricBar label="Ordu Sadakati" icon="🛡️" startValue={initMil} endValue={state.political.militaryLoyalty} />
                        <MetricBar label="Dış İlişkiler" icon="🌍" startValue={initFor} endValue={state.political.foreignRelations} />
                    </Animated.View>

                    {/* ═══ ACHIEVEMENTS ═══ */}
                    <Animated.View style={[styles.sectionCard, {
                        opacity: statsAnim,
                        transform: [{ translateY: statsAnim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
                    }]}>
                        <View style={styles.achieveHeader}>
                            <Text style={styles.sectionLabel}>🏆 BAŞARIMLAR</Text>
                            <View style={styles.achieveCount}>
                                <Text style={styles.achieveCountText}>
                                    {unlockedAchievements.length}/{achievements.length}
                                </Text>
                            </View>
                        </View>

                        {/* Unlocked */}
                        {unlockedAchievements.map(a => (
                            <View key={a.id} style={[styles.achieveItem, { borderLeftColor: a.color }]}>
                                <Text style={styles.achieveEmoji}>{a.emoji}</Text>
                                <View style={{ flex: 1 }}>
                                    <Text style={[styles.achieveName, { color: a.color }]}>{a.title}</Text>
                                    <Text style={styles.achieveDesc}>{a.description}</Text>
                                </View>
                                <Text style={styles.achieveCheck}>✅</Text>
                            </View>
                        ))}

                        {/* Locked */}
                        {lockedAchievements.map(a => (
                            <View key={a.id} style={[styles.achieveItem, styles.achieveLocked]}>
                                <Text style={[styles.achieveEmoji, { opacity: 0.3 }]}>🔒</Text>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.achieveLockedName}>{a.title}</Text>
                                    <Text style={styles.achieveDesc}>{a.description}</Text>
                                </View>
                            </View>
                        ))}
                    </Animated.View>

                    {/* ═══ EVENT TIMELINE ═══ */}
                    {timeline.length > 0 && (
                        <Animated.View style={[styles.sectionCard, {
                            opacity: statsAnim,
                            transform: [{ translateY: statsAnim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }],
                        }]}>
                            <Text style={styles.sectionLabel}>📜 ÖNEMLİ OLAYLAR</Text>

                            {timeline.map((ev: any, i: number) => {
                                const sevColor = getSeverityColor(ev.severity);
                                const catIcon = CATEGORY_ICONS[ev.category] || '📰';

                                return (
                                    <View key={ev.eventId + i} style={styles.timelineItem}>
                                        <View style={styles.timelineDot}>
                                            <View style={[styles.timelineDotInner, { backgroundColor: sevColor }]} />
                                            {i < timeline.length - 1 && <View style={styles.timelineLine} />}
                                        </View>
                                        <View style={styles.timelineContent}>
                                            <View style={styles.timelineTopRow}>
                                                <Text style={styles.timelineYear}>{ev.year}</Text>
                                                <Text style={styles.timelineCatIcon}>{catIcon}</Text>
                                            </View>
                                            <Text style={styles.timelineTitle}>{ev.title}</Text>
                                            <Text style={styles.timelineChoice}>
                                                Karar: {ev.chosenLabel}
                                            </Text>
                                        </View>
                                    </View>
                                );
                            })}
                        </Animated.View>
                    )}

                    {/* ═══ PLAYER LEGACY ═══ */}
                    <Animated.View style={[styles.legacySection, { opacity: fadeAnim }]}>
                        <Text style={styles.playerLine}>
                            {t.gameOver.legacy(state.meta.playerName)}
                        </Text>
                    </Animated.View>

                    {/* ═══ ACTION BUTTONS ═══ */}
                    <Animated.View style={[styles.actionButtons, {
                        opacity: shareAnim,
                        transform: [{ translateY: shareAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
                    }]}>
                        <TouchableOpacity style={styles.shareButton} onPress={handleShare} activeOpacity={0.7}>
                            <Text style={styles.shareEmoji}>📤</Text>
                            <Text style={styles.shareText}>Sonucu Paylaş</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.replayButton} onPress={resetGame} activeOpacity={0.8}>
                            <LinearGradient
                                colors={[COLORS.gradient.goldStart, COLORS.gradient.goldEnd]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.gradientButton}
                            >
                                <Text style={styles.replayEmoji}>🔄</Text>
                                <Text style={styles.replayText}>{t.gameOver.playAgain}</Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </Animated.View>

                </ScrollView>
            </SafeAreaView>
        </LinearGradient>
    );
}

// ═══════════════════════════════════════════
// ═── STYLES ─────────────────────────────
// ═══════════════════════════════════════════

const styles = StyleSheet.create({
    gradient: { flex: 1 },
    safeArea: { flex: 1 },
    scrollContent: {
        paddingHorizontal: SPACING.lg,
        paddingTop: SPACING.giant,
        paddingBottom: SPACING.giant + 30,
    },

    // ── Grade Hero
    gradeSection: { alignItems: 'center', marginBottom: SPACING.lg },
    endingEmoji: { fontSize: 48, marginBottom: SPACING.sm },
    gradeCircle: {
        width: 110, height: 110, borderRadius: 55, borderWidth: 3,
        justifyContent: 'center', alignItems: 'center', marginBottom: SPACING.sm,
        backgroundColor: 'rgba(255,255,255,0.03)',
    },
    gradeText: { fontSize: 52, fontWeight: '900' },
    finalScore: {
        fontSize: 36, fontWeight: '900', color: COLORS.text.primary,
        fontVariant: ['tabular-nums'],
    },
    scoreLabel: {
        color: COLORS.text.muted, fontSize: 10, fontWeight: '800',
        letterSpacing: 3, marginTop: 2,
    },

    // ── Narrative
    narrativeSection: {
        alignItems: 'center', marginBottom: SPACING.xl,
        paddingHorizontal: SPACING.md,
    },
    endingTitle: {
        fontSize: 20, fontWeight: '900', letterSpacing: 2,
        textAlign: 'center', marginBottom: SPACING.sm,
    },
    narrativeLine: { width: 40, height: 2, borderRadius: 1, marginBottom: SPACING.md },
    endingSub: {
        fontSize: 13, color: COLORS.text.secondary, fontStyle: 'italic',
        textAlign: 'center', lineHeight: 20,
    },
    endingReason: {
        fontSize: 11, color: COLORS.text.muted, textAlign: 'center',
        marginTop: SPACING.sm, fontWeight: '600',
    },

    // ── Regime Card
    regimeCard: {
        backgroundColor: COLORS.bg.card,
        borderRadius: RADIUS.lg,
        borderLeftWidth: 4,
        padding: SPACING.lg,
        marginBottom: SPACING.lg,
    },
    regimeHeader: {
        flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
        marginBottom: SPACING.sm,
    },
    regimeEmoji: { fontSize: 32 },
    regimeSectionLabel: {
        color: COLORS.text.muted, fontSize: 9, fontWeight: '800',
        letterSpacing: 2, marginBottom: 2,
    },
    regimeType: { fontSize: 18, fontWeight: '900', letterSpacing: 1 },
    regimeDesc: {
        color: COLORS.text.secondary, fontSize: 12, lineHeight: 18,
        fontWeight: '500', marginBottom: SPACING.md,
    },
    quickStatsRow: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: RADIUS.md, padding: SPACING.sm,
    },
    quickStat: { flex: 1, alignItems: 'center' },
    quickStatVal: {
        color: COLORS.text.primary, fontSize: 18, fontWeight: '900',
        fontVariant: ['tabular-nums'],
    },
    quickStatLabel: { color: COLORS.text.muted, fontSize: 9, fontWeight: '700', marginTop: 2 },
    quickStatDivider: {
        width: 1, height: 24, backgroundColor: 'rgba(255,255,255,0.08)',
    },

    // ── Section Cards
    sectionCard: {
        backgroundColor: COLORS.bg.card,
        borderRadius: RADIUS.lg,
        padding: SPACING.lg,
        marginBottom: SPACING.lg,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.04)',
    },
    sectionLabel: {
        color: COLORS.accent.goldLight, fontSize: 12, fontWeight: '900',
        letterSpacing: 2, marginBottom: SPACING.sm,
    },
    sectionSub: {
        color: COLORS.text.muted, fontSize: 10, fontWeight: '600',
        marginBottom: SPACING.md,
    },

    // ── Achievements
    achieveHeader: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', marginBottom: SPACING.md,
    },
    achieveCount: {
        backgroundColor: COLORS.accent.gold + '15',
        paddingHorizontal: SPACING.sm, paddingVertical: 3,
        borderRadius: RADIUS.full,
    },
    achieveCountText: {
        color: COLORS.accent.goldLight, fontSize: 11, fontWeight: '900',
    },
    achieveItem: {
        flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
        paddingVertical: SPACING.sm, paddingHorizontal: SPACING.sm,
        borderLeftWidth: 3, borderRadius: RADIUS.sm,
        marginBottom: SPACING.xs, backgroundColor: 'rgba(255,255,255,0.02)',
    },
    achieveEmoji: { fontSize: 18 },
    achieveName: { fontSize: 12, fontWeight: '800' },
    achieveDesc: { color: COLORS.text.muted, fontSize: 10, fontWeight: '500' },
    achieveCheck: { fontSize: 14 },
    achieveLocked: { opacity: 0.4, borderLeftColor: 'rgba(255,255,255,0.1)' },
    achieveLockedName: { color: COLORS.text.muted, fontSize: 12, fontWeight: '700' },

    // ── Timeline
    timelineItem: { flexDirection: 'row', marginBottom: 0 },
    timelineDot: { width: 20, alignItems: 'center', paddingTop: 4 },
    timelineDotInner: { width: 8, height: 8, borderRadius: 4, zIndex: 1 },
    timelineLine: {
        width: 2, flex: 1, backgroundColor: 'rgba(255,255,255,0.08)',
        marginTop: 2,
    },
    timelineContent: {
        flex: 1, paddingLeft: SPACING.sm, paddingBottom: SPACING.md,
    },
    timelineTopRow: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        marginBottom: 2,
    },
    timelineYear: {
        color: COLORS.text.muted, fontSize: 10, fontWeight: '800',
        letterSpacing: 1,
    },
    timelineCatIcon: { fontSize: 11 },
    timelineTitle: {
        color: COLORS.text.primary, fontSize: 12, fontWeight: '700',
    },
    timelineChoice: {
        color: COLORS.text.muted, fontSize: 10, fontWeight: '500',
        fontStyle: 'italic', marginTop: 2,
    },

    // ── Legacy
    legacySection: { alignItems: 'center', marginBottom: SPACING.lg },
    playerLine: {
        color: COLORS.accent.gold, fontSize: 13, fontWeight: '600',
        textAlign: 'center', letterSpacing: 1,
    },

    // ── Action Buttons
    actionButtons: { gap: SPACING.md, marginBottom: SPACING.xl },
    shareButton: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: SPACING.md, borderRadius: RADIUS.lg,
        backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)', gap: SPACING.sm,
    },
    shareEmoji: { fontSize: 18 },
    shareText: { color: COLORS.text.secondary, fontSize: 14, fontWeight: '700', letterSpacing: 1 },
    replayButton: { borderRadius: RADIUS.lg, overflow: 'hidden' },
    gradientButton: {
        flexDirection: 'row', paddingVertical: SPACING.lg,
        alignItems: 'center', justifyContent: 'center',
        borderRadius: RADIUS.lg, gap: SPACING.sm,
    },
    replayEmoji: { fontSize: 18 },
    replayText: { color: COLORS.text.inverse, fontSize: 15, fontWeight: '900', letterSpacing: 2 },
});
