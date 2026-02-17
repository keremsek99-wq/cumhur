// ─── Cumhur v4 — Brifing Raporu Overlay ──
// Presidential briefing style result display
// with gold accents, official categorization,
// and animated metric counters
// ─────────────────────────────────────────

import React, { useEffect, useState, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS, METRIC_ICONS, METRIC_TR } from './theme';
import NewsTicker from './NewsTicker';
import { Headline } from '../engine/headlineGenerator';

interface Delta {
    label: string;
    before: number;
    after: number;
    inverted?: boolean;
    metric?: string;
}

interface ResultOverlayProps {
    deltas: Delta[];
    warnings: string[];
    onContinue: () => void;
    headlines?: Headline[];
}

function AnimatedCounter({ value, color }: { value: number; color: string }) {
    const animValue = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(animValue, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
            delay: 300,
        }).start();
    }, []);

    return (
        <Animated.Text style={[
            styles.deltaValue,
            {
                color,
                opacity: animValue,
                transform: [{
                    translateX: animValue.interpolate({
                        inputRange: [0, 1],
                        outputRange: [20, 0],
                    }),
                }],
            },
        ]}>
            {value > 0 ? '+' : ''}{value.toFixed(0)}
        </Animated.Text>
    );
}

export default function ResultOverlay({ deltas, warnings, onContinue, headlines }: ResultOverlayProps) {
    const [opacity] = useState(new Animated.Value(0));
    const scaleAnim = useRef(new Animated.Value(0.9)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(opacity, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                useNativeDriver: true,
                tension: 60,
                friction: 8,
            }),
        ]).start();
    }, []);

    // Separate good and bad news
    const goodNews = deltas.filter(d => {
        const diff = d.after - d.before;
        if (diff === 0) return false;
        return d.inverted ? diff < 0 : diff > 0;
    });
    const badNews = deltas.filter(d => {
        const diff = d.after - d.before;
        if (diff === 0) return false;
        return d.inverted ? diff > 0 : diff < 0;
    });

    const renderDelta = (d: Delta, i: number) => {
        const diff = d.after - d.before;
        if (diff === 0) return null;
        const isPositive = d.inverted ? diff < 0 : diff > 0;
        const metricKey = d.metric || d.label.toLowerCase();
        const icon = METRIC_ICONS[metricKey] || '📌';
        const displayName = METRIC_TR[metricKey] || d.label;

        return (
            <View key={i} style={styles.deltaRow}>
                <Text style={styles.deltaIcon}>{icon}</Text>
                <Text style={styles.deltaLabel}>{displayName}</Text>
                <AnimatedCounter
                    value={diff}
                    color={isPositive ? COLORS.metric.green : COLORS.metric.red}
                />
                <Text style={styles.deltaAfter}>{d.after.toFixed(0)}</Text>
            </View>
        );
    };

    return (
        <Animated.View style={[styles.overlay, { opacity }]}>
            <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
                {/* Gold top accent */}
                <View style={styles.topAccent} />

                {/* Header — Briefing style */}
                <View style={styles.headerRow}>
                    <Text style={styles.headerIcon}>🏛️</Text>
                    <View>
                        <Text style={styles.title}>CUMHURBAŞKANLIĞI</Text>
                        <Text style={styles.subtitle}>BRİFİNG RAPORU</Text>
                    </View>
                </View>
                <View style={styles.headerLine} />

                {/* News Ticker */}
                {headlines && headlines.length > 0 && (
                    <NewsTicker headlines={headlines} />
                )}

                {/* Good news section */}
                {goodNews.length > 0 && (
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionIcon}>✅</Text>
                            <Text style={[styles.sectionLabel, { color: COLORS.metric.green }]}>
                                OLUMLU GELİŞMELER
                            </Text>
                        </View>
                        {goodNews.map(renderDelta)}
                    </View>
                )}

                {/* Bad news section */}
                {badNews.length > 0 && (
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionIcon}>⚠️</Text>
                            <Text style={[styles.sectionLabel, { color: COLORS.metric.red }]}>
                                OLUMSUZ GELİŞMELER
                            </Text>
                        </View>
                        {badNews.map(renderDelta)}
                    </View>
                )}

                {/* No changes */}
                {goodNews.length === 0 && badNews.length === 0 && (
                    <View style={styles.noChange}>
                        <Text style={styles.noChangeEmoji}>🔄</Text>
                        <Text style={styles.noChangeText}>Önemli bir değişiklik yok</Text>
                    </View>
                )}

                {/* Warnings */}
                {warnings.length > 0 && (
                    <View style={styles.warningsBox}>
                        <Text style={styles.warningsTitle}>🚨 TEHDİT İSTİHBARATI</Text>
                        {warnings.map((w, i) => (
                            <View key={i} style={styles.warningRow}>
                                <View style={styles.warningDot} />
                                <Text style={styles.warningText}>{w}</Text>
                            </View>
                        ))}
                    </View>
                )}

                {/* Continue button — presidential seal style */}
                <TouchableOpacity style={styles.continueBtnWrap} onPress={onContinue} activeOpacity={0.8}>
                    <LinearGradient
                        colors={[COLORS.gradient.goldStart, COLORS.gradient.goldEnd]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.continueGradient}
                    >
                        <Text style={styles.continueText}>DEVAM ET →</Text>
                    </LinearGradient>
                </TouchableOpacity>
            </Animated.View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: COLORS.bg.overlay,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: SPACING.xl,
        zIndex: 100,
    },
    card: {
        backgroundColor: COLORS.bg.secondary,
        borderRadius: RADIUS.xl,
        borderWidth: 1,
        borderColor: COLORS.accent.gold + '20',
        width: '100%',
        maxWidth: 420,
        overflow: 'hidden',
    },
    topAccent: {
        height: 3,
        backgroundColor: COLORS.accent.gold,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.md,
        paddingHorizontal: SPACING.xl,
        paddingTop: SPACING.xl,
        paddingBottom: SPACING.sm,
    },
    headerIcon: {
        fontSize: 28,
    },
    title: {
        color: COLORS.accent.goldLight,
        fontSize: 16,
        fontWeight: '900',
        letterSpacing: 3,
    },
    subtitle: {
        color: COLORS.accent.gold,
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 4,
        marginTop: 1,
    },
    headerLine: {
        height: 1,
        backgroundColor: COLORS.accent.gold + '20',
        marginHorizontal: SPACING.xl,
        marginBottom: SPACING.lg,
    },
    section: {
        paddingHorizontal: SPACING.xl,
        marginBottom: SPACING.lg,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.xs,
        marginBottom: SPACING.sm,
    },
    sectionIcon: {
        fontSize: 12,
    },
    sectionLabel: {
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 2,
    },
    deltaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 7,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(201,168,76,0.06)',
        gap: SPACING.sm,
    },
    deltaIcon: {
        fontSize: 14,
    },
    deltaLabel: {
        flex: 1,
        color: COLORS.text.secondary,
        fontSize: 13,
        fontWeight: '600',
    },
    deltaValue: {
        fontSize: 15,
        fontWeight: '900',
        minWidth: 50,
        textAlign: 'right',
        fontVariant: ['tabular-nums'],
    },
    deltaAfter: {
        color: COLORS.text.muted,
        fontSize: 11,
        fontWeight: '600',
        marginLeft: SPACING.xs,
        minWidth: 30,
        textAlign: 'right',
    },
    noChange: {
        alignItems: 'center',
        paddingVertical: SPACING.xl,
        paddingHorizontal: SPACING.xl,
    },
    noChangeEmoji: {
        fontSize: 32,
        marginBottom: SPACING.sm,
    },
    noChangeText: {
        color: COLORS.text.muted,
        fontSize: 13,
        fontWeight: '600',
    },
    warningsBox: {
        backgroundColor: COLORS.metric.red + '0A',
        borderRadius: RADIUS.md,
        padding: SPACING.md,
        marginHorizontal: SPACING.xl,
        marginBottom: SPACING.lg,
        borderWidth: 1,
        borderColor: COLORS.metric.red + '18',
    },
    warningsTitle: {
        color: COLORS.metric.red,
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 2,
        marginBottom: SPACING.sm,
    },
    warningRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: SPACING.sm,
        paddingVertical: 3,
    },
    warningDot: {
        width: 5,
        height: 5,
        borderRadius: 2.5,
        backgroundColor: COLORS.metric.red,
        marginTop: 5,
    },
    warningText: {
        flex: 1,
        color: COLORS.metric.yellow,
        fontSize: 12,
        fontWeight: '600',
        lineHeight: 18,
    },
    continueBtnWrap: {
        marginHorizontal: SPACING.xl,
        marginBottom: SPACING.xl,
        borderRadius: RADIUS.md,
        overflow: 'hidden',
    },
    continueGradient: {
        paddingVertical: SPACING.md + 2,
        alignItems: 'center',
        borderRadius: RADIUS.md,
    },
    continueText: {
        color: COLORS.text.inverse,
        fontSize: 14,
        fontWeight: '900',
        letterSpacing: 3,
    },
});
