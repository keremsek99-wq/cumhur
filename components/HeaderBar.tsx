// ─────────────────────────────────────────
// Cumhur — Cumhurbaşkanlığı HeaderBar v3
// Presidential header with state emblem,
// navy-gold palette, turn counter
// ─────────────────────────────────────────

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS } from './theme';
import { usePremiumStore } from '../store/premiumStore';

interface HeaderBarProps {
    year: number;
    termNumber: number;
    economyScore: number;
    publicSupport: number;
    playerName?: string;
    gameOver?: boolean;
}

export default function HeaderBar({
    year,
    termNumber,
    economyScore,
    publicSupport,
    playerName,
    gameOver,
}: HeaderBarProps) {
    const hasPremium = usePremiumStore(s => s.hasPremium)();
    return (
        <View style={styles.container}>
            <LinearGradient
                colors={[COLORS.gradient.primaryStart, COLORS.gradient.primaryEnd]}
                style={styles.gradient}
            >
                <View style={styles.row}>
                    {/* Left: Year badge */}
                    <View style={styles.left}>
                        <View style={styles.yearBadge}>
                            <Text style={styles.yearLabel}>YIL</Text>
                            <Text style={styles.yearValue}>{year}</Text>
                        </View>
                    </View>

                    {/* Center: Player + term */}
                    <View style={styles.center}>
                        <Text style={styles.emblemIcon}>🏛️</Text>
                        {playerName && (
                            <Text style={styles.playerName} numberOfLines={1}>
                                Cumhurbaşkanı {playerName}
                            </Text>
                        )}
                        <Text style={styles.termText}>{termNumber}. Dönem</Text>
                        {hasPremium && (
                            <View style={styles.premiumBadge}>
                                <Text style={{ fontSize: 8 }}>💎</Text>
                                <Text style={styles.premiumText}>PREMİUM</Text>
                            </View>
                        )}
                        {gameOver && (
                            <View style={styles.gameOverBadge}>
                                <Text style={styles.gameOverText}>GÖREV SONA ERDİ</Text>
                            </View>
                        )}
                    </View>

                    {/* Right: Public support score */}
                    <View style={styles.right}>
                        <View style={styles.scorePill}>
                            <Text style={styles.scoreLabel}>DESTEK</Text>
                            <Text style={styles.scoreValue}>{Math.round(publicSupport)}</Text>
                        </View>
                    </View>
                </View>

                {/* Bottom accent line — cumhurbaşkanlığı altını */}
                <LinearGradient
                    colors={[COLORS.accent.gold + '00', COLORS.accent.gold, COLORS.accent.gold + '00']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.accentLine}
                />
            </LinearGradient>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        overflow: 'hidden',
    },
    gradient: {
        paddingHorizontal: SPACING.lg,
        paddingTop: SPACING.md,
        paddingBottom: SPACING.sm,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    left: {
        flex: 1,
    },
    yearBadge: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: SPACING.xs,
    },
    yearLabel: {
        color: COLORS.text.muted,
        fontSize: 9,
        fontWeight: '800',
        letterSpacing: 2,
    },
    yearValue: {
        color: COLORS.accent.goldLight,
        fontSize: 24,
        fontWeight: '900',
        fontVariant: ['tabular-nums'],
        textShadowColor: COLORS.accent.gold + '40',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 12,
    },
    center: {
        alignItems: 'center',
        flex: 1.5,
    },
    emblemIcon: {
        fontSize: 20,
        marginBottom: 2,
    },
    playerName: {
        color: COLORS.text.primary,
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.3,
        marginBottom: 1,
    },
    termText: {
        color: COLORS.accent.gold,
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 1,
    },
    gameOverBadge: {
        backgroundColor: COLORS.metric.red + '18',
        paddingHorizontal: SPACING.sm,
        paddingVertical: 2,
        borderRadius: RADIUS.sm,
        marginTop: 4,
        borderWidth: 1,
        borderColor: COLORS.metric.red + '30',
    },
    gameOverText: {
        color: COLORS.metric.red,
        fontSize: 8,
        fontWeight: '800',
        letterSpacing: 1.5,
    },
    right: {
        flex: 1,
        alignItems: 'flex-end',
    },
    scorePill: {
        alignItems: 'center',
        backgroundColor: COLORS.accent.gold + '0D',
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.xs + 2,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.accent.gold + '20',
    },
    scoreLabel: {
        fontSize: 7,
        fontWeight: '800',
        color: COLORS.text.muted,
        letterSpacing: 1.5,
        marginBottom: 2,
    },
    scoreValue: {
        color: COLORS.accent.goldLight,
        fontSize: 18,
        fontWeight: '900',
        fontVariant: ['tabular-nums'],
    },
    premiumBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: COLORS.accent.gold + '15',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: RADIUS.sm,
        marginTop: 3,
        borderWidth: 1,
        borderColor: COLORS.accent.gold + '30',
    },
    premiumText: {
        color: COLORS.accent.gold,
        fontSize: 7,
        fontWeight: '900',
        letterSpacing: 1,
    },
    accentLine: {
        height: 1,
        marginTop: SPACING.sm,
        opacity: 0.5,
    },
});
