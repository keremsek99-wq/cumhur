// ─── Cumhur v2 — Diplomasi ──────────────
import React from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS } from '../components/theme';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n';
import ActionPointsBar from '../components/ActionPointsBar';
import ActionToast from '../components/ActionToast';

export default function DiplomacyScreen() {
    const { t } = useTranslation();
    const { gameState, improveRelation, signTradeAgreement, imposeSanctions, canDoAction } = useGameStore();
    if (!gameState) return null;
    const d = gameState.diplomacy;

    const improveCheck = canDoAction('improveRelation');
    const tradeCheck = canDoAction('signTradeAgreement');
    const sanctionCheck = canDoAction('imposeSanctions');

    const getRelColor = (r: number) => r > 50 ? COLORS.metric.green : r > 0 ? COLORS.metric.yellow : COLORS.metric.red;

    return (
        <LinearGradient colors={[COLORS.gradient.primaryStart, COLORS.bg.primary]} style={{ flex: 1 }}>
            <SafeAreaView style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                    <Text style={styles.pageTitle}>🤝 {t.diplomacy.title}</Text>
                    <ActionPointsBar />

                    {/* Uluslararası Örgütler */}
                    <View style={styles.card}>
                        <Text style={styles.sectionLabel}>{t.diplomacy.organizations}</Text>
                        <View style={styles.orgRow}>
                            <Text style={styles.orgFlag}>🇪🇺</Text>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.orgName}>{t.diplomacy.eu}</Text>
                                <View style={styles.progressBg}><View style={[styles.progressFill, { width: `${d.euMembership}%`, backgroundColor: '#60a5fa' }]} /></View>
                            </View>
                            <Text style={styles.orgValue}>{d.euMembership}%</Text>
                        </View>
                        <View style={styles.orgRow}>
                            <Text style={styles.orgFlag}>🛡️</Text>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.orgName}>{t.diplomacy.nato}</Text>
                                <View style={styles.progressBg}><View style={[styles.progressFill, { width: `${d.natoStanding}%`, backgroundColor: '#4ade80' }]} /></View>
                            </View>
                            <Text style={styles.orgValue}>{d.natoStanding}%</Text>
                        </View>
                        <View style={styles.orgRow}>
                            <Text style={styles.orgFlag}>🌐</Text>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.orgName}>{t.diplomacy.un}</Text>
                                <View style={styles.progressBg}><View style={[styles.progressFill, { width: `${d.unReputation}%`, backgroundColor: '#a78bfa' }]} /></View>
                            </View>
                            <Text style={styles.orgValue}>{d.unReputation}%</Text>
                        </View>
                    </View>

                    {/* Ülkeler */}
                    <View style={styles.card}>
                        <Text style={styles.sectionLabel}>{t.diplomacy.relations}</Text>
                        {d.countries.map(c => (
                            <View key={c.countryId} style={styles.countryRow}>
                                <Text style={styles.countryFlag}>{c.flag}</Text>
                                <View style={{ flex: 1, marginHorizontal: SPACING.sm }}>
                                    <Text style={styles.countryName}>{c.name}</Text>
                                    <View style={styles.chipRow}>
                                        {c.hasAlliance && <Text style={styles.chipGreen}>İttifak</Text>}
                                        {c.hasTradeAgreement && <Text style={styles.chipBlue}>Ticaret</Text>}
                                        {c.hasSanctions && <Text style={styles.chipRed}>Yaptırım</Text>}
                                        {c.isAtWar && <Text style={styles.chipRed}>SAVAŞ</Text>}
                                    </View>
                                </View>
                                <View style={{ alignItems: 'flex-end' }}>
                                    <Text style={[styles.relValue, { color: getRelColor(c.relation) }]}>{c.relation > 0 ? '+' : ''}{c.relation}</Text>
                                    <View style={styles.countryActions}>
                                        <TouchableOpacity style={[styles.miniBtn, !improveCheck.ok && { opacity: 0.35 }]} onPress={() => improveRelation(c.countryId)} disabled={!improveCheck.ok}>
                                            <Text style={styles.miniBtnText}>🤝</Text>
                                        </TouchableOpacity>
                                        {!c.hasTradeAgreement && (
                                            <TouchableOpacity style={[styles.miniBtn, !tradeCheck.ok && { opacity: 0.35 }]} onPress={() => signTradeAgreement(c.countryId)} disabled={!tradeCheck.ok}>
                                                <Text style={styles.miniBtnText}>📦</Text>
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                </View>
                            </View>
                        ))}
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
    orgRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.md },
    orgFlag: { fontSize: 20 },
    orgName: { color: COLORS.text.secondary, fontSize: 12, fontWeight: '700', marginBottom: 4 },
    orgValue: { color: COLORS.text.primary, fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'], minWidth: 40, textAlign: 'right' },
    progressBg: { height: 4, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 2 },
    progressFill: { height: 4, borderRadius: 2 },
    countryRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: SPACING.sm, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.03)' },
    countryFlag: { fontSize: 22 },
    countryName: { color: COLORS.text.primary, fontSize: 13, fontWeight: '700' },
    chipRow: { flexDirection: 'row', gap: 4, marginTop: 2, flexWrap: 'wrap' },
    chipGreen: { fontSize: 9, color: COLORS.metric.green, backgroundColor: COLORS.metric.green + '15', paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4, fontWeight: '700' },
    chipBlue: { fontSize: 9, color: '#60a5fa', backgroundColor: '#60a5fa15', paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4, fontWeight: '700' },
    chipRed: { fontSize: 9, color: COLORS.metric.red, backgroundColor: COLORS.metric.red + '15', paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4, fontWeight: '700' },
    relValue: { fontSize: 16, fontWeight: '900', fontVariant: ['tabular-nums'] },
    countryActions: { flexDirection: 'row', gap: 4, marginTop: 4 },
    miniBtn: { backgroundColor: 'rgba(255,255,255,0.06)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: RADIUS.sm, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
    miniBtnText: { fontSize: 14 },
});
