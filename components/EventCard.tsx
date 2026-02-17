// ─────────────────────────────────────────
// Cumhur — Cumhurbaşkanlığı EventCard v4
// Navy card with official severity styling,
// animated pulse for critical events
// ─────────────────────────────────────────

import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
} from 'react-native';
import {
    COLORS, SPACING, RADIUS, getSeverityColor,
    CATEGORY_TR, SEVERITY_TR, CATEGORY_DESC_TR, CATEGORY_ICONS as THEME_ICONS,
} from './theme';

interface EventCardProps {
    title: string;
    description: string;
    severity: number;
    category: string;
    categoryIcon?: string;
    warning?: string;
}

export default function EventCard({
    title,
    description,
    severity,
    category,
    categoryIcon,
    warning,
}: EventCardProps) {
    const borderColor = getSeverityColor(severity);
    const icon = categoryIcon || THEME_ICONS[category] || '📰';
    const categoryLabel = CATEGORY_TR[category] || category.toUpperCase();
    const severityLabel = SEVERITY_TR[severity] || 'Bilinmiyor';
    const categoryDesc = CATEGORY_DESC_TR[category] || '';
    const isCritical = severity >= 3;

    // Pulse animation for critical events
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const slideAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Slide in animation
        Animated.spring(slideAnim, {
            toValue: 1,
            useNativeDriver: true,
            tension: 50,
            friction: 8,
        }).start();

        // Pulse for critical+
        if (isCritical) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 0.6, duration: 1200, useNativeDriver: true }),
                    Animated.timing(pulseAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
                ])
            ).start();
        }
    }, []);

    const translateY = slideAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [30, 0],
    });

    // Severity dots
    const severityDots = [];
    for (let i = 1; i <= 5; i++) {
        severityDots.push(
            <View
                key={i}
                style={[
                    styles.severityDot,
                    {
                        backgroundColor: i <= severity ? borderColor : 'rgba(201,168,76,0.1)',
                        shadowColor: i <= severity ? borderColor : 'transparent',
                        shadowOpacity: i <= severity ? 0.6 : 0,
                        shadowRadius: 4,
                    },
                ]}
            />
        );
    }

    return (
        <Animated.View style={[
            styles.card,
            {
                borderColor: borderColor + '30',
                shadowColor: borderColor,
                opacity: slideAnim,
                transform: [{ translateY }],
            },
        ]}>
            {/* Accent top line */}
            <Animated.View style={[
                styles.topAccent,
                { backgroundColor: borderColor, opacity: isCritical ? pulseAnim : 1 },
            ]} />

            {/* Category + Severity row */}
            <View style={styles.topRow}>
                <View style={[styles.categoryBadge, { backgroundColor: borderColor + '12', borderColor: borderColor + '25', borderWidth: 1 }]}>
                    <Text style={styles.categoryIcon}>{icon}</Text>
                    <Text style={[styles.categoryText, { color: borderColor }]}>
                        {categoryLabel}
                    </Text>
                </View>
                <View style={styles.severityContainer}>
                    <View style={styles.severityDots}>{severityDots}</View>
                    <Text style={[styles.severityText, { color: borderColor }]}>
                        {severityLabel}
                    </Text>
                </View>
            </View>

            {/* Category subtitle */}
            {categoryDesc ? (
                <Text style={[styles.categoryDesc, { color: borderColor + 'AA' }]}>
                    {categoryDesc}
                </Text>
            ) : null}

            {/* Title */}
            <Text style={styles.title}>{title}</Text>

            {/* Description */}
            <Text style={styles.description}>{description}</Text>

            {/* Intelligence warning */}
            {warning && (
                <View style={styles.warningBox}>
                    <Text style={styles.warningIcon}>🔍</Text>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.warningLabel}>İSTİHBARAT NOTU</Text>
                        <Text style={styles.warningText}>{warning}</Text>
                    </View>
                </View>
            )}

            {/* Critical pulse border indicator */}
            {isCritical && (
                <Animated.View style={[
                    styles.criticalIndicator,
                    { backgroundColor: borderColor, opacity: pulseAnim },
                ]} />
            )}
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: COLORS.bg.cardSolid,
        borderRadius: RADIUS.xl,
        borderWidth: 1,
        padding: SPACING.xl,
        marginVertical: SPACING.md,
        overflow: 'hidden',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 12,
    },
    topAccent: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 3,
        borderTopLeftRadius: RADIUS.xl,
        borderTopRightRadius: RADIUS.xl,
    },
    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.sm,
        marginTop: SPACING.xs,
    },
    categoryBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.xs + 2,
        borderRadius: RADIUS.full,
        gap: SPACING.xs + 2,
    },
    categoryIcon: {
        fontSize: 13,
    },
    categoryText: {
        fontSize: 9,
        fontWeight: '800',
        letterSpacing: 1.2,
    },
    severityContainer: {
        alignItems: 'flex-end',
        gap: 3,
    },
    severityDots: {
        flexDirection: 'row',
        gap: 3,
    },
    severityDot: {
        width: 7,
        height: 7,
        borderRadius: 3.5,
    },
    severityText: {
        fontSize: 9,
        fontWeight: '700',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    categoryDesc: {
        fontSize: 11,
        fontWeight: '600',
        fontStyle: 'italic',
        marginBottom: SPACING.md,
        letterSpacing: 0.3,
    },
    title: {
        fontSize: 22,
        fontWeight: '900',
        color: COLORS.text.primary,
        marginBottom: SPACING.sm,
        letterSpacing: -0.3,
        lineHeight: 28,
    },
    description: {
        fontSize: 14,
        color: COLORS.text.secondary,
        lineHeight: 22,
        letterSpacing: 0.1,
    },
    warningBox: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: COLORS.accent.gold + '0A',
        borderRadius: RADIUS.md,
        padding: SPACING.md,
        marginTop: SPACING.lg,
        gap: SPACING.sm,
        borderWidth: 1,
        borderColor: COLORS.accent.gold + '18',
    },
    warningIcon: {
        fontSize: 16,
        marginTop: 1,
    },
    warningLabel: {
        fontSize: 9,
        fontWeight: '800',
        letterSpacing: 1.5,
        color: COLORS.accent.gold,
        marginBottom: 3,
    },
    warningText: {
        flex: 1,
        fontSize: 12,
        color: COLORS.accent.goldLight,
        fontStyle: 'italic',
        lineHeight: 18,
    },
    criticalIndicator: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 2,
    },
});
