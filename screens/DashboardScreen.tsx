// ─────────────────────────────────────────
// Cumhur v4 — Dashboard (Pano) Ekranı
// Progressive Disclosure: expandable metrics,
// sparkline trends, intel hints
// ─────────────────────────────────────────

import React, { useEffect, useRef, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    SafeAreaView,
    Animated,
    TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS, getThemeColors } from '../components/theme';
import MetricBar from '../components/MetricBar';
import Sparkline from '../components/Sparkline';
import HeaderBar from '../components/HeaderBar';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n';

export default function DashboardScreen() {
    const { t } = useTranslation();
    const { gameState, advanceTurn } = useGameStore();
    const phase = useGameStore(s => s.phase);
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const [expandedMetric, setExpandedMetric] = useState<string | null>(null);

    if (!gameState) return null;
    const s = gameState;
    const h = s.history;
    const theme = getThemeColors();

    const toggleMetric = (id: string) => setExpandedMetric(prev => prev === id ? null : id);

    // Pulse animation for danger indicators
    useEffect(() => {
        const hasDirectDanger = s.military.coupRisk > 50 || s.public.revoltRisk > 50;
        if (hasDirectDanger) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 0.5, duration: 1000, useNativeDriver: true }),
                    Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
                ])
            ).start();
        }
    }, [s.military.coupRisk, s.public.revoltRisk]);

    // Warnings with severity
    const warnings: { text: string; icon: string; severity: 'critical' | 'high' | 'medium' }[] = [];
    if (s.military.coupRisk > 70) warnings.push({ text: 'Darbe girişimi kapıda!', icon: '⚔️', severity: 'critical' });
    else if (s.military.coupRisk > 50) warnings.push({ text: 'Darbe riski yüksek', icon: '⚔️', severity: 'high' });
    if (s.public.revoltRisk > 70) warnings.push({ text: 'Halk ayaklanması başlıyor!', icon: '✊', severity: 'critical' });
    else if (s.public.revoltRisk > 50) warnings.push({ text: 'Halk huzursuz', icon: '✊', severity: 'high' });
    if (s.economy.inflation > 100) warnings.push({ text: 'Hiperenflasyon!', icon: '📈', severity: 'critical' });
    else if (s.economy.inflation > 50) warnings.push({ text: 'Enflasyon tehlikeli', icon: '📈', severity: 'high' });
    if (s.hidden.assassinationRisk > 50) warnings.push({ text: 'Suikast istihbaratı', icon: '🎯', severity: 'high' });
    if (s.offshore.isUnderInvestigation) warnings.push({ text: 'Offshore soruşturma aktif', icon: '🔍', severity: 'medium' });
    if (s.hidden.mafiaPower > 60) warnings.push({ text: 'Mafya gücü tehlikeli seviyede', icon: '🕶️', severity: 'high' });
    if (s.hidden.deepStatePressure > 50) warnings.push({ text: 'Derin devlet baskısı artıyor', icon: '👁️', severity: 'high' });
    if (s.economy.debtToGdpRatio > 80) warnings.push({ text: `Borç/GSYİH %${s.economy.debtToGdpRatio.toFixed(0)} — sürdürülemez`, icon: '💳', severity: 'high' });
    if (s.economy.budgetBalance < -5) warnings.push({ text: `Bütçe açığı %${Math.abs(s.economy.budgetBalance).toFixed(1)}`, icon: '📉', severity: 'medium' });
    if (s.meta.nextElectionYear - s.meta.currentYear <= 1) warnings.push({ text: `Seçim ${s.meta.nextElectionYear} — hazırlıkları başlatın`, icon: '🗳️', severity: 'medium' });

    // News items
    const news: { text: string; icon: string; color: string }[] = [];
    if (s.letters.unreadCount > 0) news.push({ text: `${s.letters.unreadCount} okunmamış diplomatik mektup`, icon: '📬', color: COLORS.accent.blue });
    if (s.military.activeWars.length > 0) news.push({ text: `${s.military.activeWars.length} aktif savaş devam ediyor`, icon: '⚔️', color: COLORS.metric.red });
    if (s.public.activeProtests.length > 0) news.push({ text: `${s.public.activeProtests.length} aktif protesto`, icon: '📢', color: COLORS.metric.yellow });
    if (s.centralBank.interestRate > 30) news.push({ text: `Faiz %${s.centralBank.interestRate} — ekonomi baskıda`, icon: '🏦', color: COLORS.metric.yellow });
    if (s.economy.inflation > 50) news.push({ text: `Enflasyon %${s.economy.inflation.toFixed(0)} — halk tedirgin`, icon: '📊', color: COLORS.metric.red });
    if (s.political.corruption > 60) news.push({ text: `Yolsuzluk algısı yüksek`, icon: '💰', color: COLORS.metric.yellow });
    if (s.political.foreignRelations < 30) news.push({ text: `Uluslararası izolasyon riski`, icon: '🌍', color: COLORS.metric.red });

    const sevColor = (sev: string) => sev === 'critical' ? COLORS.metric.red : sev === 'high' ? COLORS.severity[3] : COLORS.metric.yellow;

    return (
        <LinearGradient colors={[theme.gradient.primaryStart, theme.bg.primary, theme.bg.primary]} style={styles.gradient}>
            <SafeAreaView style={{ flex: 1 }}>
                <HeaderBar
                    year={s.meta.currentYear}
                    termNumber={s.meta.termNumber}
                    economyScore={s.economy.score}
                    publicSupport={s.political.publicSupport}
                    playerName={s.meta.playerName}
                    gameOver={s.meta.gameOver}
                />
                <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

                    {/* ── Yeni Tur Butonu ── */}
                    {phase === 'playing' && (
                        <TouchableOpacity onPress={advanceTurn} activeOpacity={0.8}>
                            <LinearGradient
                                colors={[COLORS.gradient.goldStart, COLORS.gradient.goldEnd]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.turnButton}
                            >
                                <Text style={styles.turnButtonIcon}>⏩</Text>
                                <View>
                                    <Text style={styles.turnButtonText}>SONRAKI TUR</Text>
                                    <Text style={styles.turnButtonSub}>{s.meta.currentYear} — Dönem {s.meta.termNumber}</Text>
                                </View>
                            </LinearGradient>
                        </TouchableOpacity>
                    )}

                    {/* ── Uyarılar ── */}
                    {warnings.length > 0 && (
                        <View style={styles.warningsSection}>
                            <View style={styles.sectionHeader}>
                                <Animated.Text style={[styles.warningHeaderIcon, { opacity: pulseAnim }]}>🚨</Animated.Text>
                                <Text style={styles.sectionLabel}>{t.dashboard.alertsTitle}</Text>
                            </View>
                            {warnings.map((w, i) => {
                                const c = sevColor(w.severity);
                                return (
                                    <View key={i} style={[styles.warningCard, { borderLeftColor: c }]}>
                                        <Text style={styles.warningIcon}>{w.icon}</Text>
                                        <Text style={[styles.warningText, { color: c }]}>{w.text}</Text>
                                        <View style={[styles.severityBadge, { backgroundColor: c + '15' }]}>
                                            <Text style={[styles.severityText, { color: c }]}>
                                                {w.severity === 'critical' ? 'KRİTİK' : w.severity === 'high' ? 'YÜKSEK' : 'ORTA'}
                                            </Text>
                                        </View>
                                    </View>
                                );
                            })}
                        </View>
                    )}

                    {/* ── Metrikler (Expandable) ── */}
                    <View style={styles.card}>
                        <Text style={styles.sectionLabel}>{t.dashboard.stateOfNation}</Text>

                        <View style={styles.metricRow}>
                            <View style={{ flex: 1 }}>
                                <MetricBar label={t.metrics.economy} icon="📊" value={s.economy.score}
                                    onPress={() => toggleMetric('economy')}
                                    showSubMetrics={expandedMetric === 'economy'}
                                    subMetrics={[
                                        { label: 'GSYİH Büyüme', value: `${s.economy.gdpGrowthRate.toFixed(1)}%` },
                                        { label: 'Enflasyon', value: `${s.economy.inflation.toFixed(1)}%` },
                                        { label: 'İşsizlik', value: `${s.economy.unemployment.toFixed(1)}%` },
                                        { label: 'Borç/GSYİH', value: `${s.economy.debtToGdpRatio.toFixed(0)}%` },
                                    ]}
                                />
                            </View>
                            {h.economyHistory.length >= 2 && <Sparkline data={h.economyHistory.slice(-8)} color={COLORS.metric.green} />}
                        </View>

                        <View style={styles.metricRow}>
                            <View style={{ flex: 1 }}>
                                <MetricBar label={t.metrics.publicSupport} icon="👥" value={s.political.publicSupport}
                                    onPress={() => toggleMetric('support')}
                                    showSubMetrics={expandedMetric === 'support'}
                                    subMetrics={[
                                        { label: 'Devrim Riski', value: `${s.public.revoltRisk.toFixed(0)}%` },
                                        { label: 'Aktif Protesto', value: `${s.public.activeProtests.length}` },
                                        { label: 'Medya Özgürlüğü', value: s.political.pressFreedom ? '✅' : '❌' },
                                    ]}
                                />
                            </View>
                            {h.supportHistory.length >= 2 && <Sparkline data={h.supportHistory.slice(-8)} color={COLORS.accent.blue} />}
                        </View>

                        <View style={styles.metricRow}>
                            <View style={{ flex: 1 }}>
                                <MetricBar label={t.metrics.stability} icon="🏛️" value={s.political.stability}
                                    onPress={() => toggleMetric('stability')}
                                    showSubMetrics={expandedMetric === 'stability'}
                                    subMetrics={[
                                        { label: 'Darbe Riski', value: `${s.military.coupRisk.toFixed(0)}%` },
                                        { label: 'Suikast Riski', value: `${s.hidden.assassinationRisk.toFixed(0)}%` },
                                        { label: 'Aktif Savaş', value: `${s.military.activeWars.length}` },
                                    ]}
                                />
                            </View>
                            {h.stabilityHistory.length >= 2 && <Sparkline data={h.stabilityHistory.slice(-8)} color={COLORS.metric.yellow} />}
                        </View>

                        <View style={styles.metricRow}>
                            <View style={{ flex: 1 }}>
                                <MetricBar label={t.metrics.corruption} icon="💰" value={s.political.corruption} inverted
                                    onPress={() => toggleMetric('corruption')}
                                    showSubMetrics={expandedMetric === 'corruption'}
                                    subMetrics={[
                                        { label: 'Mafya Gücü', value: `${s.hidden.mafiaPower.toFixed(0)}%` },
                                        { label: 'Derin Devlet', value: `${s.hidden.deepStatePressure.toFixed(0)}%` },
                                        { label: 'Offshore Soruşturma', value: s.offshore.isUnderInvestigation ? '⚠️ Aktif' : '—' },
                                    ]}
                                />
                            </View>
                            {h.corruptionHistory.length >= 2 && <Sparkline data={h.corruptionHistory.slice(-8)} color={COLORS.metric.red} />}
                        </View>

                        <MetricBar label={t.metrics.militaryLoyalty} icon="⚔️" value={s.political.militaryLoyalty}
                            onPress={() => toggleMetric('military')}
                            showSubMetrics={expandedMetric === 'military'}
                            subMetrics={[
                                { label: 'Ordu Sadakati', value: `${s.political.militaryLoyalty}%` },
                                { label: 'Darbe Riski', value: `${s.military.coupRisk.toFixed(0)}%` },
                                { label: 'Savaş', value: `${s.military.activeWars.length}` },
                            ]}
                        />
                        <MetricBar label={t.metrics.foreignRelations} icon="🌍" value={s.political.foreignRelations}
                            onPress={() => toggleMetric('foreign')}
                            showSubMetrics={expandedMetric === 'foreign'}
                            subMetrics={[
                                { label: 'Dış Borç', value: `$${s.economy.debtToGdpRatio.toFixed(0)}%` },
                                { label: 'Diplomatik Mektup', value: `${s.letters.unreadCount}` },
                                { label: 'Faiz', value: `%${s.centralBank.interestRate}` },
                            ]}
                        />
                    </View>

                    {/* ── İstihbarat İpuçları ── */}
                    {(s.hidden.mafiaPower > 50 || s.hidden.deepStatePressure > 50 || s.hidden.assassinationRisk > 30) && (
                        <View style={styles.intelCard}>
                            <Text style={styles.intelTitle}>🕵️ İSTİHBARAT BRİFİNGİ</Text>
                            {s.hidden.mafiaPower > 50 && (
                                <Text style={styles.intelText}>
                                    "Parlamento çevresinde tanınmayan siluetler görülüyor..."
                                </Text>
                            )}
                            {s.hidden.deepStatePressure > 50 && (
                                <Text style={styles.intelText}>
                                    "İstihbarat raporları... eksik geliyor."
                                </Text>
                            )}
                            {s.hidden.assassinationRisk > 30 && (
                                <Text style={styles.intelText}>
                                    "Güvenlik seviyesi artırılması öneriliyor."
                                </Text>
                            )}
                            {s.military.coupRisk > 60 && (
                                <Text style={styles.intelText}>
                                    "Kışlalardan olağandışı hareketlilik raporları geliyor."
                                </Text>
                            )}
                        </View>
                    )}

                    {/* ── Ekonomik Göstergeler ── */}
                    <View style={styles.card}>
                        <Text style={styles.sectionLabel}>EKONOMİK GÖSTERGELER</Text>
                        <View style={styles.econGrid}>
                            <View style={styles.econItem}>
                                <Text style={styles.econIcon}>📈</Text>
                                <Text style={styles.econValue}>{s.economy.gdpGrowthRate.toFixed(1)}%</Text>
                                <Text style={styles.econLabel}>GSYİH Büyüme</Text>
                            </View>
                            <View style={styles.econItem}>
                                <Text style={styles.econIcon}>💹</Text>
                                <Text style={[styles.econValue, s.economy.inflation > 50 && { color: COLORS.metric.red }]}>
                                    {s.economy.inflation.toFixed(1)}%
                                </Text>
                                <Text style={styles.econLabel}>Enflasyon</Text>
                            </View>
                            <View style={styles.econItem}>
                                <Text style={styles.econIcon}>👷</Text>
                                <Text style={styles.econValue}>{s.economy.unemployment.toFixed(1)}%</Text>
                                <Text style={styles.econLabel}>İşsizlik</Text>
                            </View>
                            <View style={styles.econItem}>
                                <Text style={styles.econIcon}>🏦</Text>
                                <Text style={styles.econValue}>%{s.centralBank.interestRate}</Text>
                                <Text style={styles.econLabel}>Faiz</Text>
                            </View>
                            <View style={styles.econItem}>
                                <Text style={styles.econIcon}>📊</Text>
                                <Text style={styles.econValue}>{s.economy.debtToGdpRatio.toFixed(0)}%</Text>
                                <Text style={styles.econLabel}>Borç/GSYİH</Text>
                            </View>
                            <View style={styles.econItem}>
                                <Text style={styles.econIcon}>💰</Text>
                                <Text style={styles.econValue}>${s.centralBank.reservesUSD.toFixed(0)}B</Text>
                                <Text style={styles.econLabel}>Döviz Res.</Text>
                            </View>
                        </View>
                    </View>

                    {/* ── Haberler ── */}
                    {news.length > 0 && (
                        <View style={styles.card}>
                            <Text style={styles.sectionLabel}>{t.dashboard.newsTitle}</Text>
                            {news.map((n, i) => (
                                <View key={i} style={styles.newsItem}>
                                    <View style={[styles.newsDot, { backgroundColor: n.color }]} />
                                    <Text style={styles.newsIcon}>{n.icon}</Text>
                                    <Text style={styles.newsText}>{n.text}</Text>
                                </View>
                            ))}
                        </View>
                    )}

                    {/* ── Durum Özeti ── */}
                    <View style={styles.summaryCard}>
                        <Text style={styles.sectionLabel}>HIZLI BAKIŞ</Text>
                        <View style={styles.summaryRow}>
                            <View style={styles.summaryItem}>
                                <Text style={styles.summaryIcon}>📅</Text>
                                <Text style={styles.summaryValue}>{s.meta.yearsInPower}</Text>
                                <Text style={styles.summaryLabel}>Yıl İktidarda</Text>
                            </View>
                            <View style={styles.summaryItem}>
                                <Text style={styles.summaryIcon}>📬</Text>
                                <Text style={styles.summaryValue}>{s.letters.unreadCount}</Text>
                                <Text style={styles.summaryLabel}>Okunmamış</Text>
                            </View>
                            <View style={styles.summaryItem}>
                                <Text style={styles.summaryIcon}>⚔️</Text>
                                <Text style={styles.summaryValue}>{s.military.activeWars.length}</Text>
                                <Text style={styles.summaryLabel}>Aktif Savaş</Text>
                            </View>
                            <View style={styles.summaryItem}>
                                <Text style={styles.summaryIcon}>📢</Text>
                                <Text style={styles.summaryValue}>{s.public.activeProtests.length}</Text>
                                <Text style={styles.summaryLabel}>Protesto</Text>
                            </View>
                        </View>
                    </View>
                </ScrollView>
            </SafeAreaView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    gradient: { flex: 1 },
    content: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.giant },

    // Turn button
    turnButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: SPACING.md + 2,
        paddingHorizontal: SPACING.xl,
        borderRadius: RADIUS.lg,
        gap: SPACING.md,
        marginBottom: SPACING.md,
        shadowColor: COLORS.accent.gold,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    turnButtonIcon: { fontSize: 22 },
    turnButtonText: {
        color: COLORS.text.inverse,
        fontSize: 14,
        fontWeight: '900',
        letterSpacing: 2,
    },
    turnButtonSub: {
        color: 'rgba(0,0,0,0.5)',
        fontSize: 10,
        fontWeight: '600',
    },

    // Warnings
    warningsSection: { marginBottom: SPACING.md },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm },
    warningHeaderIcon: { fontSize: 14 },
    warningCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: RADIUS.md,
        padding: SPACING.md,
        marginBottom: SPACING.xs,
        borderLeftWidth: 3,
        gap: SPACING.sm,
    },
    warningIcon: { fontSize: 16 },
    warningText: { flex: 1, fontSize: 12, fontWeight: '700' },
    severityBadge: {
        paddingHorizontal: SPACING.sm,
        paddingVertical: 2,
        borderRadius: RADIUS.full,
    },
    severityText: { fontSize: 8, fontWeight: '800', letterSpacing: 1 },

    // Cards
    card: {
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: RADIUS.xl,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
        padding: SPACING.lg,
        marginBottom: SPACING.md,
    },
    sectionLabel: {
        color: COLORS.text.muted,
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 2.5,
        marginBottom: SPACING.md,
    },

    // Economy grid
    econGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: SPACING.sm,
    },
    econItem: {
        width: '30%',
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: RADIUS.md,
        padding: SPACING.sm + 2,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.04)',
    },
    econIcon: { fontSize: 16, marginBottom: 4 },
    econValue: {
        color: COLORS.accent.goldLight,
        fontSize: 16,
        fontWeight: '900',
        fontVariant: ['tabular-nums'],
    },
    econLabel: {
        color: COLORS.text.muted,
        fontSize: 8,
        fontWeight: '700',
        letterSpacing: 0.5,
        marginTop: 2,
        textAlign: 'center',
    },

    // News
    newsItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: SPACING.xs + 2,
        gap: SPACING.sm,
    },
    newsDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    newsIcon: { fontSize: 14 },
    newsText: {
        color: COLORS.text.secondary,
        fontSize: 12,
        fontWeight: '600',
        flex: 1,
    },

    // Summary
    summaryCard: {
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: RADIUS.xl,
        borderWidth: 1,
        borderColor: COLORS.accent.gold + '10',
        padding: SPACING.lg,
        marginBottom: SPACING.md,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
    },
    summaryItem: { alignItems: 'center' },
    summaryIcon: { fontSize: 18, marginBottom: 4 },
    summaryValue: {
        color: COLORS.text.primary,
        fontSize: 20,
        fontWeight: '900',
        fontVariant: ['tabular-nums'],
    },
    summaryLabel: {
        color: COLORS.text.muted,
        fontSize: 9,
        fontWeight: '600',
        marginTop: 2,
    },

    // Metric row (bar + sparkline)
    metricRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.sm,
    },

    // Intel card
    intelCard: {
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: RADIUS.xl,
        borderWidth: 1,
        borderColor: COLORS.accent.gold + '15',
        borderLeftWidth: 3,
        borderLeftColor: COLORS.accent.gold + '60',
        padding: SPACING.lg,
        marginBottom: SPACING.md,
    },
    intelTitle: {
        color: COLORS.accent.goldLight,
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 2,
        marginBottom: SPACING.sm,
    },
    intelText: {
        color: COLORS.text.muted,
        fontSize: 12,
        fontWeight: '500',
        fontStyle: 'italic',
        lineHeight: 18,
        marginBottom: SPACING.xs,
    },
});
