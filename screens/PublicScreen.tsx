// ─── Cumhur v2 — Halk & Toplum ──────────
import React from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS } from '../components/theme';
import MetricBar from '../components/MetricBar';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n';
import ActionPointsBar from '../components/ActionPointsBar';
import ActionToast from '../components/ActionToast';

export default function PublicScreen() {
    const { t } = useTranslation();
    const { gameState, suppressProtest, negotiateProtest, togglePressFreedom, changeSocialSpending, canDoAction } = useGameStore();
    if (!gameState) return null;
    const p = gameState.public;

    const suppressCheck = canDoAction('suppressProtest');
    const negotiateCheck = canDoAction('negotiateProtest');
    const pressCheck = canDoAction('togglePressFreedom');
    const socialCheck = canDoAction('changeSocialSpending');

    const moodEmoji = p.mood === 'mutlu' ? '😊' : p.mood === 'nötr' ? '😐' : p.mood === 'öfkeli' ? '😠' : '🔥';

    return (
        <LinearGradient colors={[COLORS.gradient.primaryStart, COLORS.bg.primary]} style={{ flex: 1 }}>
            <SafeAreaView style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                    <Text style={styles.pageTitle}>👥 {t.public.title}</Text>
                    <ActionPointsBar />

                    {/* Mood */}
                    <View style={styles.moodCard}>
                        <Text style={styles.moodEmoji}>{moodEmoji}</Text>
                        <Text style={styles.moodLabel}>Halk ruh hali: {p.mood.toUpperCase()}</Text>
                    </View>

                    {/* Metrikler */}
                    <View style={styles.card}>
                        <MetricBar label={t.public.support} icon="👥" value={p.support} />
                        <MetricBar label={t.public.revoltRisk} icon="🔥" value={p.revoltRisk} inverted />
                        <MetricBar label={t.public.pressFreedom} icon="📰" value={p.pressFreedom} />
                        <MetricBar label="Seçim Güveni" icon="🗳️" value={p.electionConfidence} />
                    </View>

                    {/* Ayaklanma uyarısı */}
                    {p.revoltRisk > 60 && (
                        <View style={styles.dangerBox}>
                            <Text style={styles.dangerText}>{t.public.revoltWarning}</Text>
                            <Text style={styles.dangerSub}>Halkla müzakere edin veya güç kullanın</Text>
                        </View>
                    )}

                    {/* Medya */}
                    <View style={styles.card}>
                        <Text style={styles.sectionLabel}>{t.public.media}</Text>
                        <View style={styles.metricRow}>
                            <Text style={styles.metricLabel}>Basın Özgürlüğü</Text>
                            <Text style={styles.metricValue}>{p.pressFreedom}/100</Text>
                        </View>
                        <View style={styles.metricRow}>
                            <Text style={styles.metricLabel}>Medya Kontrolü</Text>
                            <Text style={styles.metricValue}>{gameState.political.mediaControl}/100</Text>
                        </View>
                        <TouchableOpacity style={[styles.mediaBtn, !pressCheck.ok && { opacity: 0.35 }]} onPress={togglePressFreedom} disabled={!pressCheck.ok}>
                            <Text style={styles.btnText}>
                                {p.pressFreedom > 50 ? `🔇 ${t.public.censor}` : `📢 ${t.public.freePress}`}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* Protestolar */}
                    <View style={styles.card}>
                        <Text style={styles.sectionLabel}>{t.public.protests}</Text>
                        <Text style={styles.protestCount}>Toplam: {p.totalProtests} | Aktif: {p.activeProtests.filter(p => p.isActive).length}</Text>

                        {p.activeProtests.filter(pr => pr.isActive).length === 0 && (
                            <Text style={styles.noProtests}>🕊️ Şu anda aktif protesto yok</Text>
                        )}

                        {p.activeProtests.filter(pr => pr.isActive).map(protest => (
                            <View key={protest.id} style={styles.protestCard}>
                                <Text style={styles.protestTitle}>{protest.title}</Text>
                                <Text style={styles.protestReason}>{protest.reason}</Text>
                                <Text style={styles.protestStats}>
                                    Katılımcı: ~{protest.participants.toLocaleString()} | Şiddet: {protest.severity}
                                </Text>
                                <View style={styles.protestActions}>
                                    <TouchableOpacity
                                        style={[styles.actionBtn, styles.redAction, !suppressCheck.ok && { opacity: 0.35 }]}
                                        onPress={() => suppressProtest(protest.id)}
                                        disabled={!suppressCheck.ok}
                                    >
                                        <Text style={styles.btnText}>👊 {t.public.suppressProtest}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.actionBtn, styles.greenAction, !negotiateCheck.ok && { opacity: 0.35 }]}
                                        onPress={() => negotiateProtest(protest.id)}
                                        disabled={!negotiateCheck.ok}
                                    >
                                        <Text style={styles.btnText}>🤝 {t.public.negotiateProtest}</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ))}
                    </View>

                    {/* Seçim */}
                    <View style={styles.card}>
                        <Text style={styles.sectionLabel}>{t.public.election}</Text>
                        <View style={styles.metricRow}>
                            <Text style={styles.metricLabel}>{t.public.nextElection}</Text>
                            <Text style={styles.metricValue}>{gameState.meta.nextElectionYear}</Text>
                        </View>
                        <View style={styles.metricRow}>
                            <Text style={styles.metricLabel}>Hile Kapasitesi</Text>
                            <Text style={styles.metricValue}>%{gameState.hidden.electoralFraudCapacity}</Text>
                        </View>
                    </View>

                    {/* Sosyal Harcama */}
                    <View style={styles.card}>
                        <Text style={styles.sectionLabel}>🏥 SOSYAL HARCAMA</Text>
                        <Text style={styles.spendingDesc}>
                            Sosyal harcama arttıkça halk desteği yükselir, ama bütçe açığı büyür.
                        </Text>
                        <View style={styles.spendingControl}>
                            <TouchableOpacity
                                style={[styles.spendingBtn, !socialCheck.ok && { opacity: 0.35 }]}
                                onPress={() => changeSocialSpending(-2)}
                                disabled={gameState.economy.socialSpending <= 0 || !socialCheck.ok}
                            >
                                <Text style={styles.spendingBtnText}>➖</Text>
                            </TouchableOpacity>
                            <View style={styles.spendingDisplay}>
                                <Text style={styles.spendingValue}>%{gameState.economy.socialSpending}</Text>
                                <Text style={styles.spendingLabel}>GSYİH</Text>
                            </View>
                            <TouchableOpacity
                                style={[styles.spendingBtn, !socialCheck.ok && { opacity: 0.35 }]}
                                onPress={() => changeSocialSpending(2)}
                                disabled={gameState.economy.socialSpending >= 25 || !socialCheck.ok}
                            >
                                <Text style={styles.spendingBtnText}>➕</Text>
                            </TouchableOpacity>
                        </View>
                        {gameState.economy.socialSpending > 15 && (
                            <Text style={styles.spendingWarning}>
                                ⚠️ Yüksek sosyal harcama bütçenizi zorluyor
                            </Text>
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
    card: { backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: RADIUS.xl, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', padding: SPACING.lg, marginBottom: SPACING.md },
    sectionLabel: { color: COLORS.text.muted, fontSize: 10, fontWeight: '800', letterSpacing: 2.5, marginBottom: SPACING.md },
    moodCard: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: RADIUS.lg, padding: SPACING.lg, marginBottom: SPACING.md },
    moodEmoji: { fontSize: 32 },
    moodLabel: { color: COLORS.text.primary, fontSize: 14, fontWeight: '700' },
    metricRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.03)' },
    metricLabel: { color: COLORS.text.muted, fontSize: 12, fontWeight: '600' },
    metricValue: { color: COLORS.text.primary, fontSize: 13, fontWeight: '700' },
    dangerBox: { backgroundColor: COLORS.metric.red + '10', borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.metric.red + '30', padding: SPACING.lg, marginBottom: SPACING.md },
    dangerText: { color: COLORS.metric.red, fontSize: 14, fontWeight: '800', textAlign: 'center' },
    dangerSub: { color: COLORS.metric.red, fontSize: 11, textAlign: 'center', marginTop: 4, opacity: 0.8 },
    mediaBtn: { backgroundColor: 'rgba(255,255,255,0.06)', paddingVertical: SPACING.sm, borderRadius: RADIUS.md, alignItems: 'center', marginTop: SPACING.md, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
    protestCount: { color: COLORS.text.muted, fontSize: 11, marginBottom: SPACING.sm },
    noProtests: { color: COLORS.text.muted, fontSize: 12, fontStyle: 'italic', textAlign: 'center', paddingVertical: SPACING.lg },
    protestCard: { backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.sm, borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
    protestTitle: { color: COLORS.text.primary, fontSize: 13, fontWeight: '700' },
    protestReason: { color: COLORS.text.muted, fontSize: 11, marginTop: 2 },
    protestStats: { color: COLORS.text.muted, fontSize: 10, marginTop: 4 },
    protestActions: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm },
    actionBtn: { flex: 1, paddingVertical: SPACING.sm, borderRadius: RADIUS.md, alignItems: 'center', borderWidth: 1 },
    redAction: { borderColor: COLORS.metric.red + '30', backgroundColor: COLORS.metric.red + '08' },
    greenAction: { borderColor: COLORS.metric.green + '30', backgroundColor: COLORS.metric.green + '08' },
    btnText: { color: COLORS.text.primary, fontSize: 11, fontWeight: '700' },
    // Sosyal harcama
    spendingDesc: { color: COLORS.text.muted, fontSize: 11, marginBottom: SPACING.md, fontStyle: 'italic' as const },
    spendingControl: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: SPACING.xl },
    spendingBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center' as const, justifyContent: 'center' as const, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
    spendingBtnText: { fontSize: 18 },
    spendingDisplay: { alignItems: 'center' as const },
    spendingValue: { color: COLORS.accent.gold, fontSize: 28, fontWeight: '900' as const },
    spendingLabel: { color: COLORS.text.muted, fontSize: 10, fontWeight: '600' as const, marginTop: 2 },
    spendingWarning: { color: COLORS.metric.yellow, fontSize: 11, fontWeight: '600' as const, textAlign: 'center' as const, marginTop: SPACING.sm },
});
