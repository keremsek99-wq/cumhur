// ─────────────────────────────────────────
// Cumhur v3 — Ekonomi & Merkez Bankası
// Enhanced: visual gauges, governor cards, offshore risk meters
// ─────────────────────────────────────────

import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    SafeAreaView,
    TouchableOpacity,
    Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS } from '../components/theme';
import { useGameStore } from '../store/gameStore';
import { CentralBankType } from '../engine/types';
import { useTranslation } from '../i18n';
import ActionPointsBar from '../components/ActionPointsBar';
import ActionToast from '../components/ActionToast';

export default function EconomyScreen() {
    const { t } = useTranslation();
    const { gameState, changeInterestRate, printMoney, appointGovernor, transferOffshore, canDoAction } = useGameStore();
    if (!gameState) return null;
    const s = gameState;
    const cb = s.centralBank;

    const isHighInflation = s.economy.inflation > 50;

    const rateCheck = canDoAction('changeInterestRate');
    const printCheck = canDoAction('printMoney');
    const govCheck = canDoAction('appointGovernor');
    const offshoreCheck = canDoAction('transferOffshore');

    const confirmPrintMoney = () => {
        Alert.alert(
            '💸 Para Bas',
            'Para basmak bütçeyi rahatlatır ama enflasyon artar, döviz düşer.\n\nMaliyet: 2 AP | Cooldown: 2 tur',
            [
                { text: 'İptal', style: 'cancel' },
                { text: 'Para Bas', style: 'destructive', onPress: () => printMoney(5) },
            ]
        );
    };

    return (
        <LinearGradient colors={[COLORS.gradient.primaryStart, COLORS.bg.primary]} style={{ flex: 1 }}>
            <SafeAreaView style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                    <Text style={styles.pageTitle}>🏦 {t.economy.title}</Text>
                    <ActionPointsBar />

                    {/* ── Merkez Bankası ──── */}
                    <View style={styles.card}>
                        <Text style={styles.sectionLabel}>{t.economy.centralBank}</Text>

                        {/* Interest rate display */}
                        <View style={styles.rateDisplay}>
                            <Text style={styles.rateLabel}>{t.economy.interestRate}</Text>
                            <View style={styles.rateBig}>
                                <Text style={styles.ratePercent}>%</Text>
                                <Text style={styles.rateValue}>{cb.interestRate}</Text>
                            </View>
                        </View>

                        <View style={styles.buttonRow}>
                            <TouchableOpacity
                                style={[styles.actionBtn, styles.redAccent, !rateCheck.ok && styles.disabledBtn]}
                                onPress={() => changeInterestRate(-5)}
                                activeOpacity={0.7}
                                disabled={!rateCheck.ok}
                            >
                                <Text style={styles.btnIcon}>▼</Text>
                                <Text style={styles.btnText}>{t.economy.lowerRate}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.actionBtn, styles.greenAccent, !rateCheck.ok && styles.disabledBtn]}
                                onPress={() => changeInterestRate(5)}
                                activeOpacity={0.7}
                                disabled={!rateCheck.ok}
                            >
                                <Text style={styles.btnIcon}>▲</Text>
                                <Text style={styles.btnText}>{t.economy.raiseRate}</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.divider} />

                        {/* Key indicators */}
                        <View style={styles.indicatorRow}>
                            <View style={styles.indicator}>
                                <Text style={styles.indicatorIcon}>💹</Text>
                                <Text style={[styles.indicatorValue, isHighInflation && { color: COLORS.metric.red }]}>
                                    %{s.economy.inflation.toFixed(1)}
                                </Text>
                                <Text style={styles.indicatorLabel}>Enflasyon</Text>
                            </View>
                            <View style={styles.indicatorDivider} />
                            <View style={styles.indicator}>
                                <Text style={styles.indicatorIcon}>💰</Text>
                                <Text style={styles.indicatorValue}>${cb.reservesUSD.toFixed(0)}B</Text>
                                <Text style={styles.indicatorLabel}>Döviz Res.</Text>
                            </View>
                        </View>

                        <View style={styles.divider} />

                        {/* Print money — danger */}
                        <TouchableOpacity
                            style={[styles.dangerButton, !printCheck.ok && styles.disabledBtn]}
                            onPress={confirmPrintMoney}
                            activeOpacity={0.7}
                            disabled={!printCheck.ok}
                        >
                            <Text style={styles.dangerBtnIcon}>💸</Text>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.dangerBtnText}>{t.economy.printMoney}</Text>
                                <Text style={styles.dangerBtnSub}>
                                    {!printCheck.ok ? printCheck.reason : t.economy.printWarning}
                                </Text>
                            </View>
                            <Text style={styles.dangerArrow}>›</Text>
                        </TouchableOpacity>

                        <View style={styles.divider} />

                        {/* Governor */}
                        <Text style={styles.subLabel}>{t.economy.appointGov}</Text>
                        <View style={styles.governorInfo}>
                            <View style={styles.governorAvatar}>
                                <Text style={styles.governorEmoji}>{cb.governorType === CentralBankType.Independent ? '👔' : '🤡'}</Text>
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.governorName}>{cb.governorName}</Text>
                                <Text style={[styles.governorType, {
                                    color: cb.governorType === CentralBankType.Independent ? COLORS.metric.green : COLORS.metric.yellow,
                                }]}>
                                    {cb.governorType === CentralBankType.Independent ? '🏛️ Bağımsız' : '🎭 Kukla'}
                                </Text>
                            </View>
                        </View>
                        <View style={styles.buttonRow}>
                            <TouchableOpacity
                                style={[styles.actionBtn, cb.governorType === CentralBankType.Independent && styles.activeBtn, !govCheck.ok && styles.disabledBtn]}
                                onPress={() => appointGovernor(CentralBankType.Independent)}
                                activeOpacity={0.7}
                                disabled={!govCheck.ok}
                            >
                                <Text style={styles.btnText}>{t.economy.independentGov}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.actionBtn, cb.governorType === CentralBankType.Puppet && styles.activeBtn, !govCheck.ok && styles.disabledBtn]}
                                onPress={() => appointGovernor(CentralBankType.Puppet)}
                                activeOpacity={0.7}
                                disabled={!govCheck.ok}
                            >
                                <Text style={styles.btnText}>{t.economy.puppetGov}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* ── Bütçe ──── */}
                    <View style={styles.card}>
                        <Text style={styles.sectionLabel}>{t.economy.budget}</Text>
                        <View style={styles.budgetGrid}>
                            <View style={styles.budgetItem}>
                                <Text style={styles.budgetIcon}>⚖️</Text>
                                <Text style={[styles.budgetValue, s.economy.budgetBalance < 0 && { color: COLORS.metric.red }]}>
                                    {s.economy.budgetBalance > 0 ? '+' : ''}{s.economy.budgetBalance.toFixed(1)}%
                                </Text>
                                <Text style={styles.budgetLabel}>Bütçe Dengesi</Text>
                            </View>
                            <View style={styles.budgetItem}>
                                <Text style={styles.budgetIcon}>⚔️</Text>
                                <Text style={styles.budgetValue}>{s.economy.militarySpending}/30</Text>
                                <Text style={styles.budgetLabel}>Askeri Harc.</Text>
                            </View>
                            <View style={styles.budgetItem}>
                                <Text style={styles.budgetIcon}>🏥</Text>
                                <Text style={styles.budgetValue}>{s.economy.socialSpending}/30</Text>
                                <Text style={styles.budgetLabel}>Sosyal Harc.</Text>
                            </View>
                        </View>
                    </View>

                    {/* ── Offshore ──── */}
                    <View style={[styles.card, styles.offshoreCard]}>
                        <Text style={styles.sectionLabel}>🕶️ {t.economy.offshore}</Text>
                        <Text style={styles.offshoreDesc}>{t.economy.offshoreDesc}</Text>

                        {s.offshore.accounts.map(acc => (
                            <View key={acc.id} style={styles.offshoreRow}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.offshoreLabel}>{acc.label}</Text>
                                    <Text style={styles.offshoreBalance}>${acc.balance.toFixed(0)}M</Text>
                                </View>
                                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                                    {/* Risk meter */}
                                    <View style={styles.riskMeter}>
                                        <View style={[styles.riskFill, {
                                            width: `${acc.discoveryRisk}%`,
                                            backgroundColor: acc.discoveryRisk > 50 ? COLORS.metric.red : acc.discoveryRisk > 25 ? COLORS.metric.yellow : COLORS.metric.green,
                                        }]} />
                                    </View>
                                    <Text style={styles.riskLabel}>Risk %{acc.discoveryRisk.toFixed(0)}</Text>
                                    <TouchableOpacity
                                        style={[styles.offshoreBtn, !offshoreCheck.ok && styles.disabledBtn]}
                                        onPress={() => transferOffshore(acc.id, 10)}
                                        activeOpacity={0.7}
                                        disabled={!offshoreCheck.ok}
                                    >
                                        <Text style={styles.offshoreBtnText}>+$10M</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ))}

                        {s.offshore.isUnderInvestigation && (
                            <View style={styles.investigationBadge}>
                                <Text style={styles.investigationIcon}>🔍</Text>
                                <Text style={styles.investigationText}>SORUŞTURMA ALTINDASINIZ!</Text>
                            </View>
                        )}
                    </View>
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
    offshoreCard: { borderColor: COLORS.accent.gold + '20' },
    sectionLabel: { color: COLORS.text.muted, fontSize: 10, fontWeight: '800', letterSpacing: 2.5, marginBottom: SPACING.md },
    subLabel: { color: COLORS.text.secondary, fontSize: 11, fontWeight: '700', marginBottom: SPACING.sm, marginTop: SPACING.xs },
    divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginVertical: SPACING.md },

    // Rate display
    rateDisplay: { alignItems: 'center', marginBottom: SPACING.md },
    rateLabel: { color: COLORS.text.muted, fontSize: 10, fontWeight: '700', letterSpacing: 1, marginBottom: 4 },
    rateBig: { flexDirection: 'row', alignItems: 'baseline' },
    ratePercent: { color: COLORS.accent.gold, fontSize: 18, fontWeight: '600' },
    rateValue: { color: COLORS.accent.goldLight, fontSize: 42, fontWeight: '900', fontVariant: ['tabular-nums'] },

    // Buttons
    buttonRow: { flexDirection: 'row', gap: SPACING.sm, marginVertical: SPACING.sm },
    actionBtn: {
        flex: 1,
        flexDirection: 'row',
        backgroundColor: 'rgba(255,255,255,0.06)',
        paddingVertical: SPACING.sm + 2,
        paddingHorizontal: SPACING.md,
        borderRadius: RADIUS.md,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        gap: SPACING.xs,
    },
    redAccent: { borderColor: COLORS.metric.red + '30' },
    greenAccent: { borderColor: COLORS.metric.green + '30' },
    activeBtn: { borderColor: COLORS.accent.gold, backgroundColor: COLORS.accent.gold + '10' },
    disabledBtn: { opacity: 0.35 },
    btnIcon: { color: COLORS.text.primary, fontSize: 14, fontWeight: '700' },
    btnText: { color: COLORS.text.primary, fontSize: 12, fontWeight: '700' },

    // Indicators
    indicatorRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: SPACING.xl },
    indicator: { alignItems: 'center', flex: 1 },
    indicatorIcon: { fontSize: 20, marginBottom: 4 },
    indicatorValue: { color: COLORS.accent.goldLight, fontSize: 22, fontWeight: '900', fontVariant: ['tabular-nums'] },
    indicatorLabel: { color: COLORS.text.muted, fontSize: 9, fontWeight: '700', letterSpacing: 0.5, marginTop: 2 },
    indicatorDivider: { width: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.08)' },

    // Danger button
    dangerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.accent.red + '10',
        borderRadius: RADIUS.lg,
        padding: SPACING.md,
        borderWidth: 1,
        borderColor: COLORS.accent.red + '30',
        gap: SPACING.md,
    },
    dangerBtnIcon: { fontSize: 24 },
    dangerBtnText: { color: COLORS.accent.red, fontSize: 13, fontWeight: '800' },
    dangerBtnSub: { color: COLORS.accent.red, fontSize: 9, fontWeight: '600', opacity: 0.7, marginTop: 2 },
    dangerArrow: { color: COLORS.accent.red, fontSize: 22, fontWeight: '300' },

    // Governor
    governorInfo: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.md },
    governorAvatar: {
        width: 42, height: 42, borderRadius: 21,
        backgroundColor: 'rgba(255,255,255,0.06)',
        alignItems: 'center', justifyContent: 'center',
    },
    governorEmoji: { fontSize: 20 },
    governorName: { color: COLORS.text.primary, fontSize: 14, fontWeight: '800' },
    governorType: { fontSize: 11, fontWeight: '600', marginTop: 2 },

    // Budget grid
    budgetGrid: { flexDirection: 'row', gap: SPACING.sm },
    budgetItem: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: RADIUS.md,
        padding: SPACING.sm + 2,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.04)',
    },
    budgetIcon: { fontSize: 16, marginBottom: 4 },
    budgetValue: { color: COLORS.accent.goldLight, fontSize: 16, fontWeight: '900', fontVariant: ['tabular-nums'] },
    budgetLabel: { color: COLORS.text.muted, fontSize: 8, fontWeight: '700', letterSpacing: 0.5, marginTop: 2, textAlign: 'center' },

    // Offshore
    offshoreDesc: { color: COLORS.text.muted, fontSize: 11, marginBottom: SPACING.md, fontStyle: 'italic' },
    offshoreRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: SPACING.md,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.03)',
    },
    offshoreLabel: { color: COLORS.text.secondary, fontSize: 12, fontWeight: '600' },
    offshoreBalance: { color: COLORS.accent.gold, fontSize: 18, fontWeight: '900', marginTop: 2 },
    riskMeter: {
        width: 60,
        height: 4,
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 2,
        overflow: 'hidden',
    },
    riskFill: { height: '100%', borderRadius: 2 },
    riskLabel: { color: COLORS.metric.yellow, fontSize: 9, fontWeight: '600' },
    offshoreBtn: {
        backgroundColor: 'rgba(255,255,255,0.06)',
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.xs,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.accent.gold + '30',
    },
    offshoreBtnText: { color: COLORS.accent.gold, fontSize: 11, fontWeight: '700' },

    investigationBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.metric.red + '15',
        borderRadius: RADIUS.md,
        padding: SPACING.md,
        marginTop: SPACING.md,
        borderWidth: 1,
        borderColor: COLORS.metric.red + '30',
        gap: SPACING.sm,
    },
    investigationIcon: { fontSize: 18 },
    investigationText: { color: COLORS.metric.red, fontSize: 12, fontWeight: '800', flex: 1 },
});
