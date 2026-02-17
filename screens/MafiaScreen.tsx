// ─────────────────────────────────────────
// Cumhur v3 — Mafya Ekranı
// Enhanced: boss avatars, relationship meters, cinematic dark theme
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
import { useTranslation } from '../i18n';
import ActionPointsBar from '../components/ActionPointsBar';
import ActionToast from '../components/ActionToast';

export default function MafiaScreen() {
    const { t } = useTranslation();
    const { gameState, meetMafiaBoss, makeMafiaDeal, rejectMafiaBoss, exposeMafiaBoss, canDoAction } = useGameStore();
    if (!gameState) return null;
    const m = gameState.mafia;

    const dealCheck = canDoAction('makeMafiaDeal');
    const rejectCheck = canDoAction('rejectMafiaBoss');
    const exposeCheck = canDoAction('exposeMafiaBoss');

    const getRelColor = (r: number) => r > 20 ? COLORS.metric.green : r > -20 ? COLORS.metric.yellow : COLORS.metric.red;
    const getRelLabel = (r: number) => r > 40 ? 'MÜTTEFIK' : r > 20 ? 'DOST' : r > -20 ? 'NÖTR' : r > -40 ? 'GERGİN' : 'DÜŞMAN';

    return (
        <LinearGradient colors={['#0a0508', '#0d0810', COLORS.bg.primary]} style={{ flex: 1 }}>
            <SafeAreaView style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                    <Text style={styles.pageTitle}>🕶️ {t.mafia.title}</Text>
                    <ActionPointsBar />

                    {/* Global stats */}
                    <View style={styles.globalStats}>
                        <View style={styles.globalStat}>
                            <Text style={styles.globalStatIcon}>🎯</Text>
                            <Text style={styles.globalStatValue}>%{m.exposureRisk.toFixed(0)}</Text>
                            <Text style={styles.globalStatLabel}>İfşa Riski</Text>
                        </View>
                        <View style={styles.globalStatDivider} />
                        <View style={styles.globalStat}>
                            <Text style={styles.globalStatIcon}>💪</Text>
                            <Text style={styles.globalStatValue}>%{m.globalMafiaPower}</Text>
                            <Text style={styles.globalStatLabel}>Toplam Güç</Text>
                        </View>
                    </View>

                    {/* Boss cards */}
                    {m.bosses.map(boss => {
                        const relColor = getRelColor(boss.relationship);
                        const relLabel = getRelLabel(boss.relationship);
                        const isActive = boss.alive && !boss.imprisoned;
                        const relPercent = Math.max(0, Math.min(100, (boss.relationship + 100) / 2));

                        return (
                            <View key={boss.id} style={[
                                styles.bossCard,
                                !isActive && styles.inactiveCard,
                                isActive && { borderColor: relColor + '20' },
                            ]}>
                                {/* Header */}
                                <View style={styles.bossHeader}>
                                    <View style={[styles.bossAvatar, { borderColor: relColor + '40' }]}>
                                        <Text style={styles.avatarEmoji}>
                                            {boss.imprisoned ? '🔒' : !boss.alive ? '💀' : '🕶️'}
                                        </Text>
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.bossName}>{boss.name}</Text>
                                        <Text style={styles.bossTitle}>{boss.title}</Text>
                                        <Text style={styles.bossDomain}>{boss.domain}</Text>
                                    </View>
                                    <View style={{ alignItems: 'flex-end' }}>
                                        <Text style={[styles.relValue, { color: relColor }]}>
                                            {boss.relationship > 0 ? '+' : ''}{boss.relationship}
                                        </Text>
                                        <View style={[styles.relBadge, { backgroundColor: relColor + '15' }]}>
                                            <Text style={[styles.relLabel, { color: relColor }]}>{relLabel}</Text>
                                        </View>
                                    </View>
                                </View>

                                {/* Relationship meter */}
                                {isActive && (
                                    <View style={styles.relMeterBg}>
                                        <View style={[styles.relMeterFill, {
                                            width: `${relPercent}%`,
                                            backgroundColor: relColor,
                                        }]} />
                                        <View style={styles.relMeterCenter} />
                                    </View>
                                )}

                                {/* Power & stats */}
                                <View style={styles.bossStatsRow}>
                                    <View style={styles.bossStatItem}>
                                        <Text style={styles.bossStatIcon}>💪</Text>
                                        <Text style={styles.bossStatValue}>{boss.power}</Text>
                                        <Text style={styles.bossStatLabel}>Güç</Text>
                                    </View>
                                    <View style={styles.bossStatItem}>
                                        <Text style={styles.bossStatIcon}>🤝</Text>
                                        <Text style={styles.bossStatValue}>{boss.dealsCount}</Text>
                                        <Text style={styles.bossStatLabel}>Anlaşma</Text>
                                    </View>
                                    <View style={styles.bossStatItem}>
                                        <Text style={styles.bossStatIcon}>⚠️</Text>
                                        <Text style={styles.bossStatValue}>{boss.threatsCount}</Text>
                                        <Text style={styles.bossStatLabel}>Tehdit</Text>
                                    </View>
                                </View>

                                {/* Actions */}
                                {isActive && (
                                    <View style={styles.bossActions}>
                                        <TouchableOpacity style={[styles.actionBtn, styles.dealBtn, !dealCheck.ok && { opacity: 0.35 }]} onPress={() => makeMafiaDeal(boss.id)} activeOpacity={0.7} disabled={!dealCheck.ok}>
                                            <Text style={styles.actionIcon}>🤝</Text>
                                            <Text style={[styles.actionText, { color: COLORS.metric.green }]}>{t.mafia.makeDeal}</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity style={[styles.actionBtn, styles.rejectBtn, !rejectCheck.ok && { opacity: 0.35 }]} onPress={() => rejectMafiaBoss(boss.id)} activeOpacity={0.7} disabled={!rejectCheck.ok}>
                                            <Text style={styles.actionIcon}>✋</Text>
                                            <Text style={[styles.actionText, { color: COLORS.metric.yellow }]}>{t.mafia.reject}</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity style={[styles.actionBtn, styles.exposeBtn, !exposeCheck.ok && { opacity: 0.35 }]} onPress={() => exposeMafiaBoss(boss.id)} activeOpacity={0.7} disabled={!exposeCheck.ok}>
                                            <Text style={styles.actionIcon}>📢</Text>
                                            <Text style={[styles.actionText, { color: COLORS.metric.red }]}>{t.mafia.expose}</Text>
                                        </TouchableOpacity>
                                    </View>
                                )}

                                {/* Status badges */}
                                {boss.imprisoned && (
                                    <View style={[styles.statusBadge, { backgroundColor: COLORS.metric.red + '15', borderColor: COLORS.metric.red + '30' }]}>
                                        <Text style={styles.statusEmoji}>🔒</Text>
                                        <Text style={[styles.statusText, { color: COLORS.metric.red }]}>HAPİSTE</Text>
                                    </View>
                                )}
                                {!boss.alive && (
                                    <View style={[styles.statusBadge, { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.06)' }]}>
                                        <Text style={styles.statusEmoji}>💀</Text>
                                        <Text style={[styles.statusText, { color: COLORS.text.muted }]}>ÖLDÜ</Text>
                                    </View>
                                )}

                                {boss.lastMeeting && (
                                    <Text style={styles.lastMeeting}>Son görüşme: {boss.lastMeeting}</Text>
                                )}
                            </View>
                        );
                    })}

                    {/* Warning box */}
                    <View style={styles.warningBox}>
                        <Text style={styles.warningTitle}>⚠️ UYARI</Text>
                        <Text style={styles.warningText}>{t.mafia.dealWarning}</Text>
                        <Text style={styles.warningText}>{t.mafia.rejectWarning}</Text>
                        <Text style={styles.warningText}>{t.mafia.exposeWarning}</Text>
                    </View>
                </ScrollView>
                <ActionToast />
            </SafeAreaView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    content: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.xl, paddingBottom: SPACING.giant },
    pageTitle: { fontSize: 20, fontWeight: '900', color: COLORS.text.primary, marginBottom: SPACING.sm, letterSpacing: 1 },

    // Global stats
    globalStats: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: RADIUS.lg,
        padding: SPACING.md,
        marginBottom: SPACING.lg,
        gap: SPACING.xl,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.05)',
    },
    globalStat: { alignItems: 'center' },
    globalStatIcon: { fontSize: 18, marginBottom: 2 },
    globalStatValue: { color: COLORS.text.primary, fontSize: 18, fontWeight: '900', fontVariant: ['tabular-nums'] },
    globalStatLabel: { color: COLORS.text.muted, fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
    globalStatDivider: { width: 1, height: 36, backgroundColor: 'rgba(255,255,255,0.08)' },

    // Boss card
    bossCard: {
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: RADIUS.xl,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        padding: SPACING.lg,
        marginBottom: SPACING.md,
    },
    inactiveCard: { opacity: 0.5, borderColor: 'rgba(255,255,255,0.03)' },
    bossHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
    bossAvatar: {
        width: 50, height: 50, borderRadius: 25,
        backgroundColor: 'rgba(255,255,255,0.06)',
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 2,
    },
    avatarEmoji: { fontSize: 22 },
    bossName: { color: COLORS.text.primary, fontSize: 16, fontWeight: '800' },
    bossTitle: { color: COLORS.accent.gold, fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
    bossDomain: { color: COLORS.text.muted, fontSize: 9, marginTop: 1 },
    relValue: { fontSize: 20, fontWeight: '900', fontVariant: ['tabular-nums'] },
    relBadge: { paddingHorizontal: SPACING.sm, paddingVertical: 2, borderRadius: RADIUS.full, marginTop: 2 },
    relLabel: { fontSize: 7, fontWeight: '800', letterSpacing: 1 },

    // Relationship meter
    relMeterBg: {
        height: 4,
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 2,
        marginTop: SPACING.md,
        marginBottom: SPACING.sm,
        overflow: 'hidden',
        position: 'relative',
    },
    relMeterFill: { height: '100%', borderRadius: 2 },
    relMeterCenter: { position: 'absolute', left: '50%', top: -1, width: 2, height: 6, backgroundColor: 'rgba(255,255,255,0.2)' },

    // Boss stats
    bossStatsRow: { flexDirection: 'row', justifyContent: 'center', gap: SPACING.xl, marginVertical: SPACING.sm },
    bossStatItem: { alignItems: 'center' },
    bossStatIcon: { fontSize: 14, marginBottom: 2 },
    bossStatValue: { color: COLORS.text.primary, fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
    bossStatLabel: { color: COLORS.text.muted, fontSize: 8, fontWeight: '700', letterSpacing: 0.5 },

    // Actions
    bossActions: { flexDirection: 'row', gap: SPACING.xs, marginTop: SPACING.sm },
    actionBtn: {
        flex: 1,
        paddingVertical: SPACING.sm,
        borderRadius: RADIUS.md,
        alignItems: 'center',
        borderWidth: 1,
        gap: 2,
    },
    dealBtn: { borderColor: COLORS.metric.green + '25', backgroundColor: COLORS.metric.green + '08' },
    rejectBtn: { borderColor: COLORS.metric.yellow + '25', backgroundColor: COLORS.metric.yellow + '08' },
    exposeBtn: { borderColor: COLORS.metric.red + '25', backgroundColor: COLORS.metric.red + '08' },
    actionIcon: { fontSize: 14 },
    actionText: { fontSize: 9, fontWeight: '700' },

    // Status
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.xs,
        borderRadius: RADIUS.sm,
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.xs,
        alignSelf: 'flex-start',
        marginTop: SPACING.sm,
        borderWidth: 1,
    },
    statusEmoji: { fontSize: 12 },
    statusText: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
    lastMeeting: { color: COLORS.text.muted, fontSize: 9, fontWeight: '600', marginTop: SPACING.xs },

    // Warning
    warningBox: {
        backgroundColor: 'rgba(255,255,255,0.02)',
        borderRadius: RADIUS.lg,
        padding: SPACING.lg,
        marginTop: SPACING.sm,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.04)',
    },
    warningTitle: { color: COLORS.metric.yellow, fontSize: 12, fontWeight: '800', marginBottom: SPACING.sm },
    warningText: { color: COLORS.text.muted, fontSize: 10, lineHeight: 16, marginBottom: 4 },
});
