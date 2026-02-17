// ─────────────────────────────────────────
// Cumhur — Interactive Crisis Screen
// Dramatic crisis response with timed
// pressure and success probability display
// ─────────────────────────────────────────

import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS } from '../components/theme';
import { useGameStore } from '../store/gameStore';
import { CrisisOption, CrisisType } from '../engine/types';

const CRISIS_COLORS: Record<CrisisType, { bg: [string, string, string]; accent: string }> = {
    coup: {
        bg: ['#1a0a0a', '#2b0d0d', '#1a0a1a'],
        accent: '#ef4444',
    },
    revolution: {
        bg: ['#1a1a0a', '#2b200d', '#1a0a0a'],
        accent: '#f59e0b',
    },
    assassination: {
        bg: ['#0a0a1a', '#0d0d2b', '#1a0a1a'],
        accent: '#8b5cf6',
    },
};

export default function CrisisScreen() {
    const { pendingCrisis, handleCrisis, crisisMessage } = useGameStore();
    const [selectedOption, setSelectedOption] = useState<string | null>(null);
    const [shakeAnim] = useState(new Animated.Value(0));
    const [fadeAnim] = useState(new Animated.Value(0));
    const [pulseAnims] = useState(
        Array.from({ length: 3 }, () => new Animated.Value(1))
    );

    React.useEffect(() => {
        // Fade in
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
        }).start();

        // Screen shake effect
        Animated.sequence([
            Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 5, duration: 60, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: -5, duration: 60, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 3, duration: 60, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
        ]).start();
    }, []);

    // Pulse animations for options
    React.useEffect(() => {
        pulseAnims.forEach((anim, i) => {
            Animated.loop(
                Animated.sequence([
                    Animated.delay(i * 300),
                    Animated.timing(anim, {
                        toValue: 1.02,
                        duration: 800,
                        useNativeDriver: true,
                    }),
                    Animated.timing(anim, {
                        toValue: 1,
                        duration: 800,
                        useNativeDriver: true,
                    }),
                ])
            ).start();
        });
    }, []);

    if (!pendingCrisis) return null;

    const { type, title, description, options } = pendingCrisis;
    const colors = CRISIS_COLORS[type];

    const getChanceColor = (chance: number) => {
        if (chance >= 70) return '#4ade80';
        if (chance >= 40) return '#fbbf24';
        return '#ef4444';
    };

    const getChanceLabel = (chance: number) => {
        if (chance >= 70) return 'YÜKSEK';
        if (chance >= 40) return 'ORTA';
        return 'DÜŞÜK';
    };

    const handleOptionPress = (option: CrisisOption) => {
        if (selectedOption) return; // Prevent double-tap
        setSelectedOption(option.id);
        // Brief delay for tension
        setTimeout(() => {
            handleCrisis(option.id);
        }, 600);
    };

    return (
        <LinearGradient
            colors={colors.bg}
            style={styles.container}
        >
            <Animated.View style={[
                styles.shakeLayer,
                { transform: [{ translateX: shakeAnim }] },
            ]}>
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    showsVerticalScrollIndicator={false}
                >
                    <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
                        {/* ── Crisis Header ─────────── */}
                        <View style={styles.headerBox}>
                            <View style={[styles.alertPulse, { borderColor: colors.accent }]} />
                            <Text style={[styles.alertLabel, { color: colors.accent }]}>
                                ⚠️ ACİL DURUM
                            </Text>
                            <Text style={styles.headerTitle}>{title}</Text>
                            <Text style={styles.headerDesc}>{description}</Text>
                        </View>

                        {/* ── Crisis Message ──────────── */}
                        {crisisMessage && (
                            <View style={[styles.resultBox, { borderColor: colors.accent }]}>
                                <Text style={styles.resultText}>{crisisMessage}</Text>
                            </View>
                        )}

                        {/* ── Options ──────────────────── */}
                        {!crisisMessage && (
                            <View style={styles.optionsBox}>
                                <Text style={[styles.optionsLabel, { color: colors.accent }]}>
                                    TEPKİNİZ
                                </Text>

                                {options.map((option, index) => {
                                    const isSelected = selectedOption === option.id;
                                    const isDisabled = selectedOption !== null && !isSelected;

                                    return (
                                        <Animated.View
                                            key={option.id}
                                            style={{ transform: [{ scale: pulseAnims[index] || pulseAnims[0] }] }}
                                        >
                                            <TouchableOpacity
                                                style={[
                                                    styles.optionBtn,
                                                    isSelected && styles.optionSelected,
                                                    isDisabled && styles.optionDisabled,
                                                    { borderColor: isSelected ? colors.accent : 'rgba(255,255,255,0.08)' },
                                                ]}
                                                onPress={() => handleOptionPress(option)}
                                                activeOpacity={0.7}
                                                disabled={isDisabled}
                                            >
                                                <View style={styles.optionHeader}>
                                                    <Text style={styles.optionIcon}>{option.icon}</Text>
                                                    <View style={styles.optionTitleBox}>
                                                        <Text style={styles.optionTitle}>{option.label}</Text>
                                                        <Text style={styles.optionDesc}>{option.description}</Text>
                                                    </View>
                                                </View>

                                                <View style={styles.chanceBar}>
                                                    <View style={styles.chanceInfo}>
                                                        <Text style={styles.chanceLabel}>Başarı olasılığı</Text>
                                                        <Text style={[
                                                            styles.chanceBadge,
                                                            { color: getChanceColor(option.successChance) },
                                                        ]}>
                                                            {getChanceLabel(option.successChance)}
                                                        </Text>
                                                    </View>
                                                    <View style={styles.chanceTrack}>
                                                        <View
                                                            style={[
                                                                styles.chanceFill,
                                                                {
                                                                    width: `${option.successChance}%`,
                                                                    backgroundColor: getChanceColor(option.successChance),
                                                                },
                                                            ]}
                                                        />
                                                    </View>
                                                    <Text style={[
                                                        styles.chancePercent,
                                                        { color: getChanceColor(option.successChance) },
                                                    ]}>
                                                        %{option.successChance.toFixed(0)}
                                                    </Text>
                                                </View>

                                                {isSelected && (
                                                    <View style={styles.processingBox}>
                                                        <Text style={styles.processingText}>Yürürlüğe giriyor...</Text>
                                                    </View>
                                                )}
                                            </TouchableOpacity>
                                        </Animated.View>
                                    );
                                })}
                            </View>
                        )}
                    </Animated.View>
                </ScrollView>
            </Animated.View>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    shakeLayer: {
        flex: 1,
    },
    scroll: {
        paddingHorizontal: SPACING.lg,
        paddingBottom: SPACING.giant * 2,
        paddingTop: SPACING.giant,
    },
    content: {
        flex: 1,
    },
    headerBox: {
        alignItems: 'center',
        marginBottom: SPACING.xl,
        paddingVertical: SPACING.xl,
    },
    alertPulse: {
        width: 80,
        height: 80,
        borderRadius: 40,
        borderWidth: 3,
        marginBottom: SPACING.md,
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
    },
    alertLabel: {
        fontSize: 12,
        fontWeight: '900',
        letterSpacing: 4,
        marginBottom: SPACING.sm,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '900',
        color: COLORS.text.primary,
        textAlign: 'center',
        marginBottom: SPACING.md,
    },
    headerDesc: {
        fontSize: 14,
        color: COLORS.text.secondary,
        textAlign: 'center',
        lineHeight: 21,
        paddingHorizontal: SPACING.md,
    },
    resultBox: {
        borderWidth: 1,
        borderRadius: RADIUS.lg,
        backgroundColor: 'rgba(255,255,255,0.05)',
        padding: SPACING.lg,
        marginBottom: SPACING.lg,
    },
    resultText: {
        fontSize: 15,
        color: COLORS.text.primary,
        textAlign: 'center',
        lineHeight: 22,
        fontWeight: '600',
    },
    optionsBox: {
        gap: SPACING.md,
    },
    optionsLabel: {
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 3,
        marginBottom: SPACING.sm,
    },
    optionBtn: {
        backgroundColor: COLORS.bg.card,
        borderRadius: RADIUS.xl,
        borderWidth: 1.5,
        padding: SPACING.lg,
        marginBottom: SPACING.xs,
    },
    optionSelected: {
        borderWidth: 2,
        backgroundColor: 'rgba(255,255,255,0.08)',
    },
    optionDisabled: {
        opacity: 0.3,
    },
    optionHeader: {
        flexDirection: 'row',
        gap: SPACING.md,
        marginBottom: SPACING.md,
    },
    optionIcon: {
        fontSize: 32,
        marginTop: 2,
    },
    optionTitleBox: {
        flex: 1,
    },
    optionTitle: {
        fontSize: 17,
        fontWeight: '800',
        color: COLORS.text.primary,
        marginBottom: 4,
    },
    optionDesc: {
        fontSize: 13,
        color: COLORS.text.secondary,
        lineHeight: 18,
    },
    chanceBar: {
        backgroundColor: 'rgba(0,0,0,0.4)',
        borderRadius: RADIUS.md,
        padding: SPACING.sm,
    },
    chanceInfo: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    chanceLabel: {
        fontSize: 11,
        color: COLORS.text.muted,
    },
    chanceBadge: {
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 1.5,
    },
    chanceTrack: {
        height: 6,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 3,
        overflow: 'hidden',
        marginBottom: 4,
    },
    chanceFill: {
        height: '100%',
        borderRadius: 3,
    },
    chancePercent: {
        fontSize: 20,
        fontWeight: '900',
        textAlign: 'right',
    },
    processingBox: {
        marginTop: SPACING.sm,
        alignItems: 'center',
    },
    processingText: {
        fontSize: 12,
        color: COLORS.accent.gold,
        fontWeight: '700',
        letterSpacing: 1,
    },
});
