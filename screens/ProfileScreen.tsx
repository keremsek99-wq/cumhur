// ─── Cumhur v2 — Profil & Kaçış v2 ─────
// İstihbarat finansmanı + dinamik kaçış ülkesi
import React from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS } from '../components/theme';
import MetricBar from '../components/MetricBar';
import { useGameStore } from '../store/gameStore';
import { getBestEscapeCountry, calcInterpolRisk, calcPreparationLevel } from '../engine/escapeEngine';
import { useTranslation } from '../i18n';

export default function ProfileScreen() {
    const { t } = useTranslation();
    const { gameState, resetGame, prepareEscape, executeEscape, changeIntelligenceFunding } = useGameStore();
    if (!gameState) return null;
    const s = gameState;

    const totalOffshore = s.offshore.accounts.reduce((sum, a) => sum + a.balance, 0);
    const bestCountry = getBestEscapeCountry(s);
    const interpolRisk = calcInterpolRisk(s);
    const prepLevel = calcPreparationLevel(s);
    const escapeChance = Math.max(0, Math.min(95, bestCountry.chance * 0.5 + prepLevel * 0.5 - interpolRisk * 0.3));
    const funding = s.settings.intelligenceFunding;

    return (
        <LinearGradient colors={[COLORS.gradient.primaryStart, COLORS.bg.primary]} style={{ flex: 1 }}>
            <SafeAreaView style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                    <Text style={styles.pageTitle}>👤 {t.profile.title}</Text>

                    {/* Lider Kartı */}
                    <View style={styles.leaderCard}>
                        <View style={styles.leaderAvatar}>
                            <Text style={styles.avatarEmoji}>🏛️</Text>
                        </View>
                        <Text style={styles.leaderName}>{s.meta.playerName}</Text>
                        <Text style={styles.leaderTitle}>{t.profile.leaderTitle}</Text>
                        <View style={styles.divider} />
                        <View style={styles.statsGrid}>
                            <View style={styles.statItem}>
                                <Text style={styles.statNumber}>{s.meta.yearsInPower}</Text>
                                <Text style={styles.statLabel}>{t.profile.yearsInPower}</Text>
                            </View>
                            <View style={styles.statItem}>
                                <Text style={styles.statNumber}>{s.meta.termNumber}.</Text>
                                <Text style={styles.statLabel}>{t.profile.term}</Text>
                            </View>
                            <View style={styles.statItem}>
                                <Text style={styles.statNumber}>{s.meta.currentYear}</Text>
                                <Text style={styles.statLabel}>{t.profile.year}</Text>
                            </View>
                        </View>
                    </View>

                    {/* Kriz Geçmişi */}
                    <View style={styles.card}>
                        <Text style={styles.sectionLabel}>{t.profile.crisisHistory}</Text>
                        <View style={styles.statRow}><Text style={styles.metricLabel}>Darbe Girişimleri</Text><Text style={styles.metricValue}>{s.crisisLog.coupAttempts}</Text></View>
                        <View style={styles.statRow}><Text style={styles.metricLabel}>Suikast Girişimleri</Text><Text style={styles.metricValue}>{s.crisisLog.assassinationAttempts}</Text></View>
                        <View style={styles.statRow}><Text style={styles.metricLabel}>Ekonomik Krizler</Text><Text style={styles.metricValue}>{s.crisisLog.economicCrises}</Text></View>
                        <View style={styles.statRow}><Text style={styles.metricLabel}>Başlatılan Savaşlar</Text><Text style={styles.metricValue}>{s.crisisLog.warsStarted}</Text></View>
                        <View style={styles.statRow}><Text style={styles.metricLabel}>Bastırılan Protestolar</Text><Text style={styles.metricValue}>{s.crisisLog.protestsSuppressed}</Text></View>
                    </View>

                    {/* Gizli Metrikler */}
                    <View style={[styles.card, styles.secretCard]}>
                        <Text style={styles.sectionLabel}>🕶️ {t.profile.secretStats}</Text>
                        <MetricBar label="Suikast Riski" icon="🎯" value={s.hidden.assassinationRisk} inverted />
                        <MetricBar label="Derin Devlet Baskısı" icon="👁️" value={s.hidden.deepStatePressure} inverted />
                        <MetricBar label="İstihbarat Gücü" icon="🕵️" value={s.hidden.intelligencePower} />
                        <View style={styles.statRow}><Text style={styles.metricLabel}>Toplam Mafya Anlaşması</Text><Text style={styles.metricValue}>{s.hidden.totalMafiaDeals}</Text></View>
                        <View style={styles.statRow}><Text style={styles.metricLabel}>Seçim Hilesi Kapasitesi</Text><Text style={styles.metricValue}>%{s.hidden.electoralFraudCapacity}</Text></View>
                    </View>

                    {/* İstihbarat Finansmanı */}
                    <View style={styles.card}>
                        <Text style={styles.sectionLabel}>🕵️ İSTİHBARAT FİNANSMANI</Text>
                        <Text style={styles.fundingDesc}>
                            Yüksek istihbarat → darbeleri önle, suikast riski azalt, gizli efektleri keşfet
                        </Text>
                        <View style={styles.fundingRow}>
                            {(['low', 'medium', 'high'] as const).map(level => {
                                const isActive = funding === level;
                                const labelMap = { low: '💤 Düşük', medium: '⚖️ Normal', high: '🔥 Yüksek' };
                                const costMap = { low: 'Bedava', medium: '-1 Bütçe', high: '-3 Bütçe' };
                                const bonusMap = { low: '-1 İstihbarat/yıl', medium: '+0', high: '+2 İstihbarat/yıl' };
                                return (
                                    <TouchableOpacity
                                        key={level}
                                        style={[styles.fundingBtn, isActive && styles.fundingBtnActive]}
                                        onPress={() => changeIntelligenceFunding(level)}
                                    >
                                        <Text style={[styles.fundingBtnLabel, isActive && styles.fundingBtnLabelActive]}>
                                            {labelMap[level]}
                                        </Text>
                                        <Text style={styles.fundingCost}>{costMap[level]}</Text>
                                        <Text style={styles.fundingBonus}>{bonusMap[level]}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </View>

                    {/* Kaçış Planı */}
                    <View style={[styles.card, styles.escapeCard]}>
                        <Text style={styles.sectionLabel}>✈️ {t.profile.escapePlan}</Text>
                        <Text style={styles.escapeDesc}>{t.profile.escapeDesc}</Text>

                        <View style={styles.statRow}>
                            <Text style={styles.metricLabel}>Hazırlık Seviyesi</Text>
                            <Text style={styles.metricValue}>%{prepLevel.toFixed(0)}</Text>
                        </View>
                        <View style={styles.statRow}>
                            <Text style={styles.metricLabel}>Interpol Riski</Text>
                            <Text style={[styles.metricValue, { color: interpolRisk > 50 ? COLORS.metric.red : COLORS.text.primary }]}>
                                %{interpolRisk.toFixed(0)}
                            </Text>
                        </View>
                        <View style={styles.statRow}>
                            <Text style={styles.metricLabel}>Hedef Ülke</Text>
                            <Text style={styles.metricValue}>
                                {bestCountry.country === 'none' ? '🚫 Yok' : `${bestCountry.flag} ${bestCountry.label}`}
                            </Text>
                        </View>
                        <View style={styles.statRow}>
                            <Text style={styles.metricLabel}>Tahmini Başarı</Text>
                            <Text style={[styles.metricValue, {
                                color: escapeChance > 60 ? COLORS.metric.green : escapeChance > 30 ? COLORS.metric.yellow : COLORS.metric.red
                            }]}>
                                %{escapeChance.toFixed(0)}
                            </Text>
                        </View>
                        <View style={styles.statRow}>
                            <Text style={styles.metricLabel}>Offshore Varlık</Text>
                            <Text style={[styles.metricValue, { color: COLORS.accent.gold }]}>${totalOffshore.toFixed(0)}M</Text>
                        </View>

                        <View style={styles.escapeBtns}>
                            <TouchableOpacity style={styles.prepareBtn} onPress={prepareEscape}>
                                <Text style={styles.btnText}>🧳 {t.profile.prepareEscape}</Text>
                            </TouchableOpacity>
                            {prepLevel >= 50 && bestCountry.country !== 'none' && (
                                <TouchableOpacity
                                    style={styles.escapeBtn}
                                    onPress={() => {
                                        Alert.alert(
                                            'Kaçış Planı',
                                            `${bestCountry.flag} ${bestCountry.label}'a kaçış.\nTahmini başarı: %${escapeChance.toFixed(0)}\nInterpol riski: %${interpolRisk.toFixed(0)}\n\nEmin misiniz?`,
                                            [
                                                { text: 'Hayır' },
                                                { text: 'KAÇIŞ!', onPress: executeEscape, style: 'destructive' }
                                            ]
                                        );
                                    }}
                                >
                                    <Text style={styles.escapeBtnText}>✈️ {t.profile.executeEscape}</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>

                    {/* Reset */}
                    <TouchableOpacity style={styles.resetBtn} onPress={() => {
                        Alert.alert('Oyunu Sıfırla', 'Emin misiniz? Tüm ilerleme kaybolacak.', [
                            { text: 'Hayır' },
                            { text: 'Sıfırla', onPress: resetGame, style: 'destructive' }
                        ]);
                    }}>
                        <Text style={styles.resetText}>{t.profile.reset}</Text>
                    </TouchableOpacity>
                </ScrollView>
            </SafeAreaView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    content: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.xl, paddingBottom: SPACING.giant },
    pageTitle: { fontSize: 20, fontWeight: '900', color: COLORS.text.primary, marginBottom: SPACING.md, letterSpacing: 1 },
    leaderCard: {
        backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: RADIUS.xl, borderWidth: 1,
        borderColor: COLORS.accent.gold + '20', padding: SPACING.xl, alignItems: 'center', marginBottom: SPACING.md,
    },
    leaderAvatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: COLORS.accent.gold + '10', alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm },
    avatarEmoji: { fontSize: 32 },
    leaderName: { color: COLORS.accent.goldLight, fontSize: 22, fontWeight: '900', letterSpacing: 1 },
    leaderTitle: { color: COLORS.text.muted, fontSize: 12, marginTop: 4, fontWeight: '600' },
    divider: { width: '60%', height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginVertical: SPACING.lg },
    statsGrid: { flexDirection: 'row', gap: SPACING.xl },
    statItem: { alignItems: 'center' },
    statNumber: { color: COLORS.text.primary, fontSize: 20, fontWeight: '900' },
    statLabel: { color: COLORS.text.muted, fontSize: 9, fontWeight: '600', letterSpacing: 0.5, marginTop: 2 },
    card: { backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: RADIUS.xl, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', padding: SPACING.lg, marginBottom: SPACING.md },
    secretCard: { borderColor: COLORS.accent.gold + '15' },
    escapeCard: { borderColor: COLORS.accent.red + '20' },
    sectionLabel: { color: COLORS.text.muted, fontSize: 10, fontWeight: '800', letterSpacing: 2.5, marginBottom: SPACING.md },
    statRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.03)' },
    metricLabel: { color: COLORS.text.muted, fontSize: 12, fontWeight: '600' },
    metricValue: { color: COLORS.text.primary, fontSize: 13, fontWeight: '700' },
    escapeDesc: { color: COLORS.text.muted, fontSize: 11, marginBottom: SPACING.md, fontStyle: 'italic' },
    escapeBtns: { marginTop: SPACING.md, gap: SPACING.sm },
    prepareBtn: { backgroundColor: 'rgba(255,255,255,0.06)', paddingVertical: SPACING.md, borderRadius: RADIUS.md, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
    escapeBtn: { backgroundColor: COLORS.accent.red + '15', paddingVertical: SPACING.md, borderRadius: RADIUS.md, alignItems: 'center', borderWidth: 1, borderColor: COLORS.accent.red + '40' },
    escapeBtnText: { color: COLORS.accent.red, fontSize: 14, fontWeight: '800' },
    btnText: { color: COLORS.text.primary, fontSize: 12, fontWeight: '700' },
    resetBtn: { marginTop: SPACING.lg, paddingVertical: SPACING.md, alignItems: 'center' },
    resetText: { color: COLORS.text.muted, fontSize: 12, fontWeight: '600' },
    // İstihbarat Finansmanı
    fundingDesc: { color: COLORS.text.muted, fontSize: 11, marginBottom: SPACING.md, fontStyle: 'italic' },
    fundingRow: { flexDirection: 'row', gap: SPACING.sm },
    fundingBtn: {
        flex: 1, paddingVertical: SPACING.md, paddingHorizontal: SPACING.sm, borderRadius: RADIUS.md,
        alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(255,255,255,0.03)',
    },
    fundingBtnActive: { borderColor: COLORS.accent.blue + '60', backgroundColor: COLORS.accent.blue + '12' },
    fundingBtnLabel: { color: COLORS.text.secondary, fontSize: 11, fontWeight: '700' },
    fundingBtnLabelActive: { color: COLORS.accent.blue },
    fundingCost: { color: COLORS.text.muted, fontSize: 9, marginTop: 2 },
    fundingBonus: { color: COLORS.text.muted, fontSize: 8, marginTop: 1 },
});
