// ─────────────────────────────────────────
// Cumhur v3 — Ordu & Güvenlik Ekranı
// Enhanced: danger pulse, war theater cards, operation consequences
// ─────────────────────────────────────────

import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    SafeAreaView,
    TouchableOpacity,
    Alert,
    Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS } from '../components/theme';
import MetricBar from '../components/MetricBar';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n';
import ActionPointsBar from '../components/ActionPointsBar';
import ActionToast from '../components/ActionToast';

export default function MilitaryScreen() {
    const { t } = useTranslation();
    const { gameState, changeMilitarySpending, launchOperation, canDoAction } = useGameStore();
    const pulseAnim = useRef(new Animated.Value(1)).current;

    if (!gameState) return null;
    const m = gameState.military;
    const eco = gameState.economy;

    const spendCheck = canDoAction('changeMilitarySpending');
    const opCheck = canDoAction('launchOperation');

    const isCoupDanger = m.coupRisk > 50;

    useEffect(() => {
        if (isCoupDanger) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 0.4, duration: 800, useNativeDriver: true }),
                    Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
                ])
            ).start();
        }
    }, [isCoupDanger]);

    const confirmOperation = (type: 'border' | 'internal') => {
        const title = type === 'border' ? '🎯 Sınır Operasyonu' : '🛡️ İç Operasyon';
        const msg = type === 'border'
            ? 'Halk desteği ve ordu sadakati artar, ama dış ilişkiler bozulur. Kayıp riski var.'
            : 'Stabilite artar, ama bazı halk desteği kaybı olabilir. Kayıp riski var.';
        Alert.alert(
            title,
            `${msg}\n\nMaliyet: 2 AP | Cooldown: 2 tur`,
            [
                { text: 'İptal', style: 'cancel' },
                { text: 'Başlat', style: 'destructive', onPress: () => launchOperation(type) },
            ]
        );
    };

    const spendingPercent = Math.round((eco.militarySpending / 30) * 100);

    return (
        <LinearGradient colors={[isCoupDanger ? '#180808' : COLORS.gradient.primaryStart, COLORS.bg.primary]} style={{ flex: 1 }}>
            <SafeAreaView style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                    <Text style={styles.pageTitle}>⚔️ {t.military.title}</Text>
                    <ActionPointsBar />

                    {/* Darbe uyarısı */}
                    {isCoupDanger && (
                        <Animated.View style={[styles.dangerBox, { opacity: pulseAnim }]}>
                            <Text style={styles.dangerIcon}>⚠️</Text>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.dangerText}>DARBE RİSKİ KRİTİK!</Text>
                                <Text style={styles.dangerSub}>Askeri harcamaları artırın veya ordu ile görüşün</Text>
                            </View>
                            <View style={styles.dangerBadge}>
                                <Text style={styles.dangerValue}>%{m.coupRisk}</Text>
                            </View>
                        </Animated.View>
                    )}

                    {/* Metrikler */}
                    <View style={styles.card}>
                        <Text style={styles.sectionLabel}>ORDU DURUMU</Text>
                        <MetricBar label="Ordu Gücü" icon="💪" value={m.armyStrength} />
                        <MetricBar label={t.military.armyLoyalty} icon="🎖️" value={m.armyLoyalty} />
                        <MetricBar label={t.military.coupRisk} icon="⚠️" value={m.coupRisk} inverted />
                    </View>

                    {/* Askeri Harcama */}
                    <View style={styles.card}>
                        <Text style={styles.sectionLabel}>{t.military.militarySpending}</Text>
                        <View style={styles.spendingDisplay}>
                            <Text style={styles.spendingValue}>{eco.militarySpending}</Text>
                            <Text style={styles.spendingMax}>/30</Text>
                        </View>
                        {/* Progress bar */}
                        <View style={styles.spendingBarBg}>
                            <View style={[styles.spendingBarFill, { width: `${spendingPercent}%` }]} />
                        </View>
                        <View style={styles.buttonRow}>
                            <TouchableOpacity style={[styles.actionBtn, styles.redBtn, !spendCheck.ok && { opacity: 0.35 }]} onPress={() => changeMilitarySpending(-3)} activeOpacity={0.7} disabled={!spendCheck.ok}>
                                <Text style={styles.btnIcon}>▼</Text>
                                <Text style={styles.btnText}>Azalt</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.actionBtn, styles.greenBtn, !spendCheck.ok && { opacity: 0.35 }]} onPress={() => changeMilitarySpending(3)} activeOpacity={0.7} disabled={!spendCheck.ok}>
                                <Text style={styles.btnIcon}>▲</Text>
                                <Text style={styles.btnText}>Artır</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Operasyonlar */}
                    <View style={styles.card}>
                        <Text style={styles.sectionLabel}>{t.military.operations}</Text>
                        <View style={styles.opsStats}>
                            <View style={styles.opsStat}>
                                <Text style={styles.opsStatValue}>{m.completedOperations}</Text>
                                <Text style={styles.opsStatLabel}>Tamamlanan</Text>
                            </View>
                            <View style={styles.opsStatDivider} />
                            <View style={styles.opsStat}>
                                <Text style={[styles.opsStatValue, { color: COLORS.metric.red }]}>{m.totalCasualties}</Text>
                                <Text style={styles.opsStatLabel}>Kayıp</Text>
                            </View>
                        </View>

                        <TouchableOpacity style={[styles.opButton, !opCheck.ok && { opacity: 0.35 }]} onPress={() => confirmOperation('border')} activeOpacity={0.7} disabled={!opCheck.ok}>
                            <View style={[styles.opIconBg, { backgroundColor: COLORS.severity[3] + '15' }]}>
                                <Text style={styles.opIcon}>🎯</Text>
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.opTitle}>{t.military.borderOp}</Text>
                                <View style={styles.opEffects}>
                                    <Text style={styles.opEffectGood}>👥↑ ⚔️↑</Text>
                                    <Text style={styles.opEffectBad}>🌍↓</Text>
                                </View>
                            </View>
                            <Text style={styles.opArrow}>›</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={[styles.opButton, !opCheck.ok && { opacity: 0.35 }]} onPress={() => confirmOperation('internal')} activeOpacity={0.7} disabled={!opCheck.ok}>
                            <View style={[styles.opIconBg, { backgroundColor: COLORS.accent.blue + '15' }]}>
                                <Text style={styles.opIcon}>🛡️</Text>
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.opTitle}>{t.military.internalOp}</Text>
                                <View style={styles.opEffects}>
                                    <Text style={styles.opEffectGood}>🏦↑</Text>
                                    <Text style={styles.opEffectBad}>👥↓</Text>
                                </View>
                            </View>
                            <Text style={styles.opArrow}>›</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Aktif Savaşlar */}
                    {m.activeWars.length > 0 && (
                        <View style={[styles.card, styles.warCard]}>
                            <Text style={styles.sectionLabel}>🔥 AKTİF SAVAŞLAR</Text>
                            {m.activeWars.map(w => (
                                <View key={w.id} style={styles.warRow}>
                                    <View style={styles.warHeader}>
                                        <Text style={styles.warEmoji}>⚔️</Text>
                                        <Text style={styles.warTitle}>vs {w.opponentName}</Text>
                                    </View>
                                    <View style={styles.warStats}>
                                        <View style={styles.warStatItem}>
                                            <Text style={styles.warStatLabel}>Avantaj</Text>
                                            <Text style={[styles.warStatValue, { color: w.militaryAdvantage > 0 ? COLORS.metric.green : COLORS.metric.red }]}>
                                                {w.militaryAdvantage > 0 ? '+' : ''}{w.militaryAdvantage}
                                            </Text>
                                        </View>
                                        <View style={styles.warStatItem}>
                                            <Text style={styles.warStatLabel}>Kayıp</Text>
                                            <Text style={[styles.warStatValue, { color: COLORS.metric.red }]}>{w.turkishCasualties}</Text>
                                        </View>
                                    </View>
                                </View>
                            ))}
                        </View>
                    )}
                </ScrollView>
                <ActionToast />
            </SafeAreaView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    content: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.xl, paddingBottom: SPACING.giant },
    pageTitle: { fontSize: 20, fontWeight: '900', color: COLORS.text.primary, marginBottom: SPACING.md, letterSpacing: 1 },

    card: {
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: RADIUS.xl,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
        padding: SPACING.lg,
        marginBottom: SPACING.md,
    },
    warCard: { borderColor: COLORS.metric.red + '30' },
    sectionLabel: { color: COLORS.text.muted, fontSize: 10, fontWeight: '800', letterSpacing: 2.5, marginBottom: SPACING.md },

    // Danger
    dangerBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.metric.red + '10',
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.metric.red + '30',
        padding: SPACING.lg,
        marginBottom: SPACING.md,
        gap: SPACING.md,
    },
    dangerIcon: { fontSize: 28 },
    dangerText: { color: COLORS.metric.red, fontSize: 14, fontWeight: '900', letterSpacing: 1 },
    dangerSub: { color: COLORS.metric.red, fontSize: 10, marginTop: 2, opacity: 0.8 },
    dangerBadge: {
        backgroundColor: COLORS.metric.red + '20',
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.xs,
        borderRadius: RADIUS.full,
    },
    dangerValue: { color: COLORS.metric.red, fontSize: 16, fontWeight: '900' },

    // Spending
    spendingDisplay: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', marginBottom: SPACING.sm },
    spendingValue: { color: COLORS.accent.goldLight, fontSize: 36, fontWeight: '900', fontVariant: ['tabular-nums'] },
    spendingMax: { color: COLORS.text.muted, fontSize: 18, fontWeight: '600' },
    spendingBarBg: {
        height: 6,
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 3,
        marginBottom: SPACING.md,
        overflow: 'hidden',
    },
    spendingBarFill: {
        height: '100%',
        backgroundColor: COLORS.accent.gold,
        borderRadius: 3,
    },

    buttonRow: { flexDirection: 'row', gap: SPACING.sm },
    actionBtn: {
        flex: 1,
        flexDirection: 'row',
        backgroundColor: 'rgba(255,255,255,0.06)',
        paddingVertical: SPACING.sm + 2,
        borderRadius: RADIUS.md,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        gap: SPACING.xs,
    },
    redBtn: { borderColor: COLORS.metric.red + '30' },
    greenBtn: { borderColor: COLORS.metric.green + '30' },
    btnIcon: { color: COLORS.text.primary, fontSize: 14, fontWeight: '700' },
    btnText: { color: COLORS.text.primary, fontSize: 12, fontWeight: '700' },

    // Ops stats
    opsStats: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SPACING.lg,
        gap: SPACING.xl,
    },
    opsStat: { alignItems: 'center' },
    opsStatValue: { color: COLORS.text.primary, fontSize: 22, fontWeight: '900', fontVariant: ['tabular-nums'] },
    opsStatLabel: { color: COLORS.text.muted, fontSize: 9, fontWeight: '700', letterSpacing: 1, marginTop: 2 },
    opsStatDivider: { width: 1, height: 30, backgroundColor: 'rgba(255,255,255,0.08)' },

    // Operation buttons
    opButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.md,
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderRadius: RADIUS.lg,
        padding: SPACING.md,
        marginBottom: SPACING.sm,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
    },
    opIconBg: {
        width: 42,
        height: 42,
        borderRadius: 21,
        alignItems: 'center',
        justifyContent: 'center',
    },
    opIcon: { fontSize: 20 },
    opTitle: { color: COLORS.text.primary, fontSize: 13, fontWeight: '700', marginBottom: 4 },
    opEffects: { flexDirection: 'row', gap: SPACING.md },
    opEffectGood: { color: COLORS.metric.green, fontSize: 11, fontWeight: '600' },
    opEffectBad: { color: COLORS.metric.red, fontSize: 11, fontWeight: '600' },
    opArrow: { color: COLORS.text.muted, fontSize: 22, fontWeight: '300' },

    // Wars
    warRow: {
        paddingVertical: SPACING.sm,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.04)',
    },
    warHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.xs },
    warEmoji: { fontSize: 16 },
    warTitle: { color: COLORS.metric.red, fontSize: 15, fontWeight: '800' },
    warStats: { flexDirection: 'row', gap: SPACING.xl },
    warStatItem: { flexDirection: 'row', gap: SPACING.xs, alignItems: 'center' },
    warStatLabel: { color: COLORS.text.muted, fontSize: 10, fontWeight: '600' },
    warStatValue: { fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
