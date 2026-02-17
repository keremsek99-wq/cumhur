// ─────────────────────────────────────────
// Cumhur — Dynamic News Ticker
// Scrolling breaking-news banner with
// auto-rotating headlines
// ─────────────────────────────────────────

import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS } from './theme';
import { Headline } from '../engine/headlineGenerator';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TICKER_HEIGHT = 44;
const ROTATION_INTERVAL = 4000; // 4 seconds per headline

interface NewsTickerProps {
    headlines: Headline[];
}

const TONE_COLORS: Record<string, string> = {
    positive: '#4ade80',
    negative: '#f87171',
    neutral: '#94a3b8',
    dramatic: '#fbbf24',
};

const TONE_BG: Record<string, [string, string]> = {
    positive: ['rgba(74, 222, 128, 0.08)', 'rgba(74, 222, 128, 0.02)'],
    negative: ['rgba(248, 113, 113, 0.08)', 'rgba(248, 113, 113, 0.02)'],
    neutral: ['rgba(148, 163, 184, 0.06)', 'rgba(148, 163, 184, 0.02)'],
    dramatic: ['rgba(251, 191, 36, 0.12)', 'rgba(251, 191, 36, 0.03)'],
};

export default function NewsTicker({ headlines }: NewsTickerProps) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const fadeAnim = useRef(new Animated.Value(1)).current;
    const slideAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (headlines.length <= 1) return;

        const interval = setInterval(() => {
            // Slide out + fade
            Animated.parallel([
                Animated.timing(fadeAnim, {
                    toValue: 0,
                    duration: 300,
                    useNativeDriver: true,
                }),
                Animated.timing(slideAnim, {
                    toValue: -20,
                    duration: 300,
                    useNativeDriver: true,
                }),
            ]).start(() => {
                setCurrentIndex(prev => (prev + 1) % headlines.length);
                slideAnim.setValue(20);
                // Slide in + fade
                Animated.parallel([
                    Animated.timing(fadeAnim, {
                        toValue: 1,
                        duration: 300,
                        useNativeDriver: true,
                    }),
                    Animated.timing(slideAnim, {
                        toValue: 0,
                        duration: 300,
                        useNativeDriver: true,
                    }),
                ]).start();
            });
        }, ROTATION_INTERVAL);

        return () => clearInterval(interval);
    }, [headlines.length]);

    if (headlines.length === 0) return null;

    const current = headlines[currentIndex];
    const toneColor = TONE_COLORS[current.tone] || TONE_COLORS.neutral;
    const toneBg = TONE_BG[current.tone] || TONE_BG.neutral;

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={toneBg}
                style={styles.tickerBg}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
            >
                {/* Breaking tag */}
                <View style={[styles.breakingTag, { backgroundColor: toneColor }]}>
                    <Text style={styles.breakingText}>
                        {current.tone === 'dramatic' ? 'SON DAKİKA' : 'HABER'}
                    </Text>
                </View>

                {/* Headline text */}
                <Animated.View style={[
                    styles.headlineBox,
                    {
                        opacity: fadeAnim,
                        transform: [{ translateY: slideAnim }],
                    },
                ]}>
                    <Text style={styles.headlineIcon}>{current.icon}</Text>
                    <Text style={[styles.headlineText, { color: toneColor }]} numberOfLines={2}>
                        {current.text}
                    </Text>
                </Animated.View>

                {/* Page dots */}
                {headlines.length > 1 && (
                    <View style={styles.dots}>
                        {headlines.map((_, i) => (
                            <View
                                key={i}
                                style={[
                                    styles.dot,
                                    i === currentIndex && { backgroundColor: toneColor, width: 12 },
                                ]}
                            />
                        ))}
                    </View>
                )}
            </LinearGradient>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginBottom: SPACING.md,
        borderRadius: RADIUS.lg,
        overflow: 'hidden',
    },
    tickerBg: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: SPACING.sm,
        paddingHorizontal: SPACING.md,
        borderRadius: RADIUS.lg,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
        minHeight: TICKER_HEIGHT,
    },
    breakingTag: {
        borderRadius: 4,
        paddingHorizontal: 6,
        paddingVertical: 2,
        marginRight: SPACING.sm,
        alignSelf: 'flex-start',
        marginTop: 2,
    },
    breakingText: {
        fontSize: 8,
        fontWeight: '900',
        color: '#000',
        letterSpacing: 1,
    },
    headlineBox: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    headlineIcon: {
        fontSize: 14,
    },
    headlineText: {
        fontSize: 12,
        fontWeight: '600',
        flex: 1,
        lineHeight: 17,
    },
    dots: {
        flexDirection: 'row',
        gap: 3,
        marginLeft: SPACING.sm,
        alignSelf: 'center',
    },
    dot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
});
