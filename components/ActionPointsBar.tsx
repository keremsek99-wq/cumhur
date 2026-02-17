// ─── Cumhur v2 — Aksiyon Noktası Bar ──────
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS, SPACING, RADIUS } from './theme';
import { useGameStore } from '../store/gameStore';
import { usePremiumStore } from '../store/premiumStore';

export default function ActionPointsBar() {
    const gameState = useGameStore(s => s.gameState);
    const bonusAP = usePremiumStore(s => s.bonusActionPoints);
    const useBonusAP = usePremiumStore(s => s.useBonusAP);
    if (!gameState) return null;

    const { current, max, cooldowns } = gameState.actionPoints;
    const cdEntries = Object.entries(cooldowns);

    const handleBonusRefill = () => {
        if (bonusAP > 0 && current < max) {
            const used = useBonusAP();
            if (used) {
                // Directly add 1 AP to game state
                useGameStore.setState(s => {
                    if (s.gameState) {
                        return {
                            gameState: {
                                ...s.gameState,
                                actionPoints: {
                                    ...s.gameState.actionPoints,
                                    current: Math.min(s.gameState.actionPoints.current + 1, s.gameState.actionPoints.max),
                                },
                            },
                        };
                    }
                    return s;
                });
            }
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.apSection}>
                <Text style={styles.label}>⚡ AKSİYON</Text>
                <View style={styles.dotsRow}>
                    {Array.from({ length: max }).map((_, i) => (
                        <View
                            key={i}
                            style={[
                                styles.dot,
                                i < current ? styles.dotActive : styles.dotEmpty,
                            ]}
                        />
                    ))}
                </View>
                <Text style={styles.apCount}>{current}/{max}</Text>
            </View>

            {/* Bonus AP indicator + refill button */}
            {bonusAP > 0 && (
                <TouchableOpacity
                    style={styles.bonusBtn}
                    onPress={handleBonusRefill}
                    disabled={current >= max}
                    activeOpacity={0.7}
                >
                    <Text style={styles.bonusIcon}>💎</Text>
                    <Text style={styles.bonusCount}>{bonusAP}</Text>
                    {current < max && <Text style={styles.bonusPlus}>+1</Text>}
                </TouchableOpacity>
            )}

            {cdEntries.length > 0 && (
                <View style={styles.cdSection}>
                    {cdEntries.map(([action, turns]) => (
                        <View key={action} style={styles.cdChip}>
                            <Text style={styles.cdText}>⏳ {turns} tur</Text>
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.sm,
        marginBottom: SPACING.md,
    },
    apSection: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.sm,
    },
    label: {
        color: COLORS.accent.gold,
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 1.5,
    },
    dotsRow: {
        flexDirection: 'row',
        gap: 4,
    },
    dot: {
        width: 12,
        height: 12,
        borderRadius: 6,
    },
    dotActive: {
        backgroundColor: COLORS.accent.gold,
        shadowColor: COLORS.accent.gold,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.6,
        shadowRadius: 4,
    },
    dotEmpty: {
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.15)',
    },
    apCount: {
        color: COLORS.text.muted,
        fontSize: 11,
        fontWeight: '700',
    },
    // Bonus AP
    bonusBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: COLORS.accent.purple + '20',
        borderRadius: RADIUS.full,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderWidth: 1,
        borderColor: COLORS.accent.purple + '40',
    },
    bonusIcon: { fontSize: 10 },
    bonusCount: {
        fontSize: 10,
        fontWeight: '900',
        color: COLORS.accent.purple,
    },
    bonusPlus: {
        fontSize: 9,
        fontWeight: '900',
        color: COLORS.metric.green,
    },
    // Cooldowns
    cdSection: {
        flexDirection: 'row',
        gap: 4,
    },
    cdChip: {
        backgroundColor: 'rgba(255,200,50,0.08)',
        borderRadius: RADIUS.sm,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderWidth: 1,
        borderColor: 'rgba(255,200,50,0.15)',
    },
    cdText: {
        color: COLORS.metric.yellow,
        fontSize: 9,
        fontWeight: '700',
    },
});

