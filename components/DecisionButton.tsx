// ─────────────────────────────────────────
// Cumhur — Kararname Decision Button v4
// Presidential decree style with risk
// indicators, Roman numeral seals, and
// gold accent borders
// ─────────────────────────────────────────

import React, { useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Animated,
} from 'react-native';
import {
    COLORS, SPACING, RADIUS, METRIC_ICONS, METRIC_TR,
    getRiskLevel, RISK_COLORS, RISK_LABELS,
} from './theme';

interface EffectPreview {
    metric: string;
    direction: 'up' | 'down';
    intensity: number;
    value?: number;
}

interface DecisionButtonProps {
    label: string;
    description: string;
    effects: EffectPreview[];
    immediateEffects?: Record<string, number>;
    onPress: () => void;
    disabled?: boolean;
    index: number;
    severity?: number;
}

function getEffectArrows(direction: 'up' | 'down', intensity: number): string {
    const arrow = direction === 'up' ? '▲' : '▼';
    return arrow.repeat(Math.min(intensity, 3));
}

function getEffectColor(direction: 'up' | 'down', metric: string): string {
    if (metric === 'corruption') {
        return direction === 'up' ? COLORS.metric.red : COLORS.metric.green;
    }
    return direction === 'up' ? COLORS.metric.green : COLORS.metric.red;
}

export function parseEffectsForPreview(
    immediateEffects: Record<string, number>
): EffectPreview[] {
    return Object.entries(immediateEffects)
        .filter(([_, value]) => value !== 0)
        .map(([metric, value]) => ({
            metric,
            direction: value > 0 ? 'up' as const : 'down' as const,
            intensity: Math.min(3, Math.ceil(Math.abs(value) / 5)),
            value: value,
        }))
        .slice(0, 6);
}

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV'];

export default function DecisionButton({
    label,
    description,
    effects,
    immediateEffects,
    onPress,
    disabled,
    index,
    severity,
}: DecisionButtonProps) {
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const risk = immediateEffects ? getRiskLevel(immediateEffects) : 'low';
    const riskColor = RISK_COLORS[risk];
    const riskLabel = RISK_LABELS[risk];
    const isCritical = risk === 'critical' || risk === 'high';

    const handlePressIn = () => {
        Animated.spring(scaleAnim, {
            toValue: 0.97,
            useNativeDriver: true,
            tension: 200,
            friction: 10,
        }).start();
    };

    const handlePressOut = () => {
        Animated.spring(scaleAnim, {
            toValue: 1,
            useNativeDriver: true,
            tension: 200,
            friction: 10,
        }).start();
    };

    return (
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity
                style={[
                    styles.button,
                    disabled && styles.buttonDisabled,
                    isCritical && styles.buttonCritical,
                ]}
                onPress={onPress}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                disabled={disabled}
                activeOpacity={0.85}
            >
                {/* Left gold accent bar */}
                <View style={[
                    styles.leftAccent,
                    { backgroundColor: isCritical ? riskColor : COLORS.accent.gold },
                ]} />

                {/* Roman numeral seal */}
                <View style={[
                    styles.sealBadge,
                    isCritical && { borderColor: riskColor + '50', backgroundColor: riskColor + '10' },
                ]}>
                    <Text style={[
                        styles.sealText,
                        isCritical && { color: riskColor },
                    ]}>
                        {ROMAN_NUMERALS[index] || '?'}
                    </Text>
                </View>

                <View style={styles.content}>
                    {/* Kararname title line */}
                    <View style={styles.titleRow}>
                        <Text style={styles.label}>{label}</Text>
                        {/* Risk badge */}
                        <View style={[styles.riskBadge, { backgroundColor: riskColor + '15', borderColor: riskColor + '30' }]}>
                            <View style={[styles.riskDot, { backgroundColor: riskColor }]} />
                            <Text style={[styles.riskText, { color: riskColor }]}>{riskLabel}</Text>
                        </View>
                    </View>

                    {/* Gold separator line */}
                    <View style={styles.goldLine} />

                    {description ? (
                        <Text style={styles.description} numberOfLines={3}>
                            {description}
                        </Text>
                    ) : null}

                    {/* Effect preview badges */}
                    {effects.length > 0 && (
                        <View style={styles.effectsRow}>
                            {effects.map((effect, i) => {
                                const effectColor = getEffectColor(effect.direction, effect.metric);
                                const metricIcon = METRIC_ICONS[effect.metric] || '📌';
                                const metricName = METRIC_TR[effect.metric] || effect.metric;
                                return (
                                    <View
                                        key={i}
                                        style={[styles.effectBadge, {
                                            backgroundColor: effectColor + '10',
                                            borderColor: effectColor + '25',
                                        }]}
                                    >
                                        <Text style={styles.effectIcon}>{metricIcon}</Text>
                                        <Text style={[styles.effectLabel, { color: effectColor + 'CC' }]}>
                                            {metricName}
                                        </Text>
                                        <Text style={[styles.effectArrows, { color: effectColor }]}>
                                            {getEffectArrows(effect.direction, effect.intensity)}
                                        </Text>
                                    </View>
                                );
                            })}
                        </View>
                    )}
                </View>

                {/* Critical warning indicator (pulsing border glow) */}
                {isCritical && (
                    <View style={[styles.criticalGlow, { backgroundColor: riskColor + '08' }]} />
                )}
            </TouchableOpacity>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    button: {
        backgroundColor: COLORS.bg.card,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: COLORS.bg.glassBorder,
        padding: SPACING.lg,
        paddingLeft: SPACING.lg + 4,
        marginBottom: SPACING.md,
        overflow: 'hidden',
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: SPACING.md,
    },
    buttonDisabled: {
        opacity: 0.3,
    },
    buttonCritical: {
        borderColor: 'rgba(227,48,43,0.2)',
        backgroundColor: 'rgba(227,48,43,0.04)',
    },
    leftAccent: {
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: 4,
        borderTopLeftRadius: RADIUS.lg,
        borderBottomLeftRadius: RADIUS.lg,
    },
    sealBadge: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: COLORS.accent.gold + '40',
        backgroundColor: COLORS.accent.gold + '08',
        marginTop: 2,
    },
    sealText: {
        fontSize: 14,
        fontWeight: '900',
        color: COLORS.accent.gold,
        letterSpacing: 1,
    },
    content: {
        flex: 1,
    },
    titleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: SPACING.sm,
        marginBottom: 6,
    },
    label: {
        fontSize: 15,
        fontWeight: '800',
        color: COLORS.text.primary,
        letterSpacing: -0.2,
        flex: 1,
    },
    riskBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: SPACING.sm,
        paddingVertical: 3,
        borderRadius: RADIUS.full,
        gap: 4,
        borderWidth: 1,
    },
    riskDot: {
        width: 5,
        height: 5,
        borderRadius: 2.5,
    },
    riskText: {
        fontSize: 8,
        fontWeight: '800',
        letterSpacing: 0.8,
    },
    goldLine: {
        height: 1,
        backgroundColor: COLORS.accent.gold + '18',
        marginBottom: SPACING.sm,
    },
    description: {
        fontSize: 12,
        color: COLORS.text.muted,
        lineHeight: 18,
        marginBottom: SPACING.sm,
    },
    effectsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: SPACING.xs + 2,
    },
    effectBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: SPACING.sm + 2,
        paddingVertical: 5,
        borderRadius: RADIUS.sm,
        gap: 4,
        borderWidth: 1,
    },
    effectIcon: {
        fontSize: 11,
    },
    effectLabel: {
        fontSize: 10,
        fontWeight: '700',
    },
    effectArrows: {
        fontSize: 10,
        fontWeight: '900',
    },
    criticalGlow: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: RADIUS.lg,
    },
});
