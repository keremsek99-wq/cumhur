// ─────────────────────────────────────────
// Cumhur — Premium MetricBar v2
// Animated progress bar with glow effects
// ─────────────────────────────────────────

import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    TouchableOpacity,
} from 'react-native';
import { COLORS, SPACING, RADIUS, getMetricColor, getMetricBgColor, getMetricGlow } from './theme';

interface MetricBarProps {
    label: string;
    value: number;
    icon?: string;
    inverted?: boolean;
    delta?: number;
    onPress?: () => void;
    showSubMetrics?: boolean;
    subMetrics?: Array<{ label: string; value: string }>;
}

export default function MetricBar({
    label,
    value,
    icon,
    inverted = false,
    delta,
    onPress,
    showSubMetrics,
    subMetrics,
}: MetricBarProps) {
    const animatedWidth = useRef(new Animated.Value(0)).current;
    const deltaOpacity = useRef(new Animated.Value(0)).current;
    const pulseAnim = useRef(new Animated.Value(1)).current;

    const color = getMetricColor(value, inverted);
    const bgColor = getMetricBgColor(value, inverted);
    const glowColor = getMetricGlow(value, inverted);
    const clampedValue = Math.max(0, Math.min(100, value));
    const isDanger = (inverted ? value > 60 : value < 40);

    useEffect(() => {
        Animated.spring(animatedWidth, {
            toValue: clampedValue,
            useNativeDriver: false,
            tension: 60,
            friction: 10,
        }).start();
    }, [clampedValue]);

    useEffect(() => {
        if (delta !== undefined && delta !== 0) {
            deltaOpacity.setValue(1);
            Animated.timing(deltaOpacity, {
                toValue: 0,
                duration: 2500,
                useNativeDriver: true,
                delay: 1000,
            }).start();
        }
    }, [delta]);

    // Pulse animation for danger zone
    useEffect(() => {
        if (isDanger) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 0.6, duration: 800, useNativeDriver: true }),
                    Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
                ])
            ).start();
        } else {
            pulseAnim.setValue(1);
        }
    }, [isDanger]);

    const width = animatedWidth.interpolate({
        inputRange: [0, 100],
        outputRange: ['0%', '100%'],
    });

    return (
        <TouchableOpacity
            activeOpacity={onPress ? 0.7 : 1}
            onPress={onPress}
            style={styles.container}
        >
            <View style={styles.header}>
                <View style={styles.labelRow}>
                    {icon && <Text style={styles.icon}>{icon}</Text>}
                    <Text style={styles.label}>{label}</Text>
                </View>
                <View style={styles.valueRow}>
                    {delta !== undefined && delta !== 0 && (
                        <Animated.Text
                            style={[
                                styles.delta,
                                {
                                    color: delta > 0
                                        ? (inverted ? COLORS.metric.red : COLORS.metric.green)
                                        : (inverted ? COLORS.metric.green : COLORS.metric.red),
                                    opacity: deltaOpacity,
                                },
                            ]}
                        >
                            {delta > 0 ? '↑' : '↓'}{Math.abs(Math.round(delta))}
                        </Animated.Text>
                    )}
                    <Text style={[styles.value, { color }]}>
                        {Math.round(clampedValue)}%
                    </Text>
                </View>
            </View>

            <Animated.View style={[
                styles.barContainer,
                isDanger && { opacity: pulseAnim },
            ]}>
                <View style={[styles.barBg, { backgroundColor: bgColor }]}>
                    <Animated.View
                        style={[
                            styles.barFill,
                            {
                                width,
                                backgroundColor: color,
                                shadowColor: color,
                                shadowOffset: { width: 0, height: 0 },
                                shadowOpacity: 0.6,
                                shadowRadius: 8,
                            },
                        ]}
                    />
                </View>
            </Animated.View>

            {showSubMetrics && subMetrics && (
                <View style={styles.subMetrics}>
                    {subMetrics.map((sub, i) => (
                        <View key={i} style={styles.subMetricRow}>
                            <Text style={styles.subLabel}>{sub.label}</Text>
                            <Text style={styles.subValue}>{sub.value}</Text>
                        </View>
                    ))}
                </View>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        marginBottom: SPACING.md,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.xs + 2,
    },
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.sm,
    },
    icon: {
        fontSize: 15,
    },
    label: {
        color: COLORS.text.secondary,
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 1,
        textTransform: 'uppercase',
    },
    valueRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.sm,
    },
    value: {
        fontSize: 14,
        fontWeight: '800',
        fontVariant: ['tabular-nums'],
    },
    delta: {
        fontSize: 12,
        fontWeight: '800',
    },
    barContainer: {},
    barBg: {
        height: 6,
        borderRadius: RADIUS.full,
        overflow: 'hidden',
    },
    barFill: {
        height: '100%',
        borderRadius: RADIUS.full,
    },
    subMetrics: {
        marginTop: SPACING.sm,
        paddingLeft: SPACING.xxl,
        paddingBottom: SPACING.sm,
        borderLeftWidth: 2,
        borderLeftColor: 'rgba(255,255,255,0.06)',
    },
    subMetricRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 2,
    },
    subLabel: {
        color: COLORS.text.muted,
        fontSize: 11,
    },
    subValue: {
        color: COLORS.text.secondary,
        fontSize: 11,
        fontVariant: ['tabular-nums'],
    },
});
