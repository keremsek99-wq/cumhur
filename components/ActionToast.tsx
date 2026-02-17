// ─── Cumhur v2 — Aksiyon Sonuç Toast'u ──────
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { COLORS, SPACING, RADIUS } from './theme';
import { useGameStore } from '../store/gameStore';

export default function ActionToast() {
    const lastActionResult = useGameStore(s => s.lastActionResult);
    const clearActionResult = useGameStore(s => s.clearActionResult);
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(50)).current;

    useEffect(() => {
        if (lastActionResult) {
            // Animate in
            Animated.parallel([
                Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
                Animated.timing(slideAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
            ]).start();

            // Auto-dismiss after 3s
            const timer = setTimeout(() => {
                Animated.parallel([
                    Animated.timing(fadeAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
                    Animated.timing(slideAnim, { toValue: 50, duration: 300, useNativeDriver: true }),
                ]).start(() => clearActionResult());
            }, 3000);

            return () => clearTimeout(timer);
        }
    }, [lastActionResult]);

    if (!lastActionResult) return null;

    const { success, title, effects, warning } = lastActionResult;
    const borderColor = success ? COLORS.metric.green : COLORS.metric.red;

    return (
        <Animated.View style={[
            styles.container,
            { opacity: fadeAnim, transform: [{ translateY: slideAnim }], borderLeftColor: borderColor },
        ]}>
            <Text style={styles.title}>{title}</Text>

            {effects.length > 0 && (
                <View style={styles.effectsRow}>
                    {effects.map((e, i) => (
                        <View key={i} style={styles.effectChip}>
                            <Text style={[
                                styles.effectValue,
                                { color: e.positive ? COLORS.metric.green : COLORS.metric.red },
                            ]}>
                                {e.value}
                            </Text>
                            <Text style={styles.effectLabel}>{e.label}</Text>
                        </View>
                    ))}
                </View>
            )}

            {warning && (
                <Text style={styles.warning}>⚠️ {warning}</Text>
            )}
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        bottom: 100,
        left: SPACING.md,
        right: SPACING.md,
        backgroundColor: 'rgba(20, 20, 30, 0.95)',
        borderRadius: RADIUS.lg,
        borderLeftWidth: 4,
        padding: SPACING.md,
        zIndex: 999,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 10,
    },
    title: {
        color: COLORS.text.primary,
        fontSize: 14,
        fontWeight: '800',
        marginBottom: SPACING.xs,
    },
    effectsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: SPACING.sm,
    },
    effectChip: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: RADIUS.sm,
        paddingHorizontal: SPACING.sm,
        paddingVertical: 4,
        alignItems: 'center',
    },
    effectValue: {
        fontSize: 12,
        fontWeight: '800',
    },
    effectLabel: {
        color: COLORS.text.muted,
        fontSize: 9,
        fontWeight: '600',
        marginTop: 1,
    },
    warning: {
        color: COLORS.metric.yellow,
        fontSize: 10,
        fontWeight: '600',
        marginTop: SPACING.xs,
    },
});
