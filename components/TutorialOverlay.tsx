// ─────────────────────────────────────────
// Cumhur — Tutorial Overlay (Coach Marks)
// 3-step onboarding for new players
// ─────────────────────────────────────────

import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
} from 'react-native';
import { COLORS, SPACING, RADIUS } from './theme';
import { useGameStore } from '../store/gameStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface TutorialStep {
    emoji: string;
    title: string;
    description: string;
    highlight: string;
}

const STEPS: TutorialStep[] = [
    {
        emoji: '📊',
        title: 'Metriklerini Tanı',
        description: 'Ekranın üstündeki barlar ülkenin durumunu gösterir. Yeşil = iyi, kırmızı = tehlikeli. Her kararın bu metrikleri etkiler.',
        highlight: 'dashboard',
    },
    {
        emoji: '⚡',
        title: 'Aksiyon Puanını Kullan',
        description: 'Her turda 3 Aksiyon Puanı (AP) alırsın. Ekonomi, diplomasi, ordu gibi sekmelerde aksiyonlar yapabilirsin. AP bitince tur geçmelisin.',
        highlight: 'economy',
    },
    {
        emoji: '📰',
        title: 'Olaylara Karar Ver',
        description: 'Her tur bir olay gelir. 3 seçenekten birini seç — her seçimin görünen ve gizli sonuçları vardır. Dikkatli ol!',
        highlight: 'events',
    },
];

export default function TutorialOverlay() {
    const { tutorialStep, advanceTutorial, skipTutorial } = useGameStore();

    if (!tutorialStep || tutorialStep < 1 || tutorialStep > STEPS.length) {
        return null;
    }

    const step = STEPS[tutorialStep - 1];
    const isLast = tutorialStep === STEPS.length;

    return (
        <View style={styles.overlay}>
            {/* Dark backdrop */}
            <View style={styles.backdrop} />

            {/* Content card */}
            <View style={styles.card}>
                {/* Step indicator */}
                <View style={styles.stepIndicator}>
                    {STEPS.map((_, i) => (
                        <View
                            key={i}
                            style={[
                                styles.stepDot,
                                i + 1 === tutorialStep && styles.stepDotActive,
                                i + 1 < tutorialStep && styles.stepDotDone,
                            ]}
                        />
                    ))}
                </View>

                {/* Content */}
                <Text style={styles.emoji}>{step.emoji}</Text>
                <Text style={styles.title}>{step.title}</Text>
                <Text style={styles.description}>{step.description}</Text>

                {/* Buttons */}
                <View style={styles.buttons}>
                    <TouchableOpacity style={styles.skipBtn} onPress={skipTutorial}>
                        <Text style={styles.skipText}>Atla</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.nextBtn}
                        onPress={advanceTutorial}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.nextText}>
                            {isLast ? '🚀 Başla!' : 'İleri →'}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 9999,
        justifyContent: 'center',
        alignItems: 'center',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
    },
    card: {
        width: SCREEN_WIDTH * 0.85,
        backgroundColor: COLORS.bg.secondary,
        borderRadius: RADIUS.xl,
        padding: SPACING.xl,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: COLORS.accent.gold + '30',
        shadowColor: COLORS.accent.gold,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 15,
    },
    stepIndicator: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: SPACING.lg,
    },
    stepDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: 'rgba(255,255,255,0.15)',
    },
    stepDotActive: {
        backgroundColor: COLORS.accent.gold,
        transform: [{ scale: 1.2 }],
    },
    stepDotDone: {
        backgroundColor: COLORS.metric.green,
    },
    emoji: {
        fontSize: 48,
        marginBottom: SPACING.md,
    },
    title: {
        fontSize: 22,
        fontWeight: '900',
        color: COLORS.text.primary,
        marginBottom: SPACING.sm,
        letterSpacing: 0.5,
        textAlign: 'center',
    },
    description: {
        fontSize: 14,
        color: COLORS.text.secondary,
        lineHeight: 22,
        textAlign: 'center',
        marginBottom: SPACING.xl,
    },
    buttons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        gap: SPACING.md,
    },
    skipBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: RADIUS.md,
        backgroundColor: 'rgba(255,255,255,0.05)',
        alignItems: 'center',
    },
    skipText: {
        color: COLORS.text.muted,
        fontSize: 14,
        fontWeight: '600',
    },
    nextBtn: {
        flex: 2,
        paddingVertical: 12,
        borderRadius: RADIUS.md,
        backgroundColor: COLORS.accent.gold + '20',
        borderWidth: 1,
        borderColor: COLORS.accent.gold + '40',
        alignItems: 'center',
    },
    nextText: {
        color: COLORS.accent.gold,
        fontSize: 15,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
});
