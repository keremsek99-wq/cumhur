// ─────────────────────────────────────────
// Cumhur v3 — Events Screen (Zenginleştirilmiş)
// Uses Zustand store directly — no props needed
// Active event + rich history cards
// ─────────────────────────────────────────

import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import EventCard from '../components/EventCard';
import DecisionButton, { parseEffectsForPreview } from '../components/DecisionButton';
import {
    COLORS, SPACING, RADIUS, getSeverityColor,
    CATEGORY_TR, SEVERITY_TR, CATEGORY_ICONS as THEME_ICONS,
} from '../components/theme';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n';
import ConfirmDialog from '../components/ConfirmDialog';
import {
    getRiskLevel, METRIC_ICONS, METRIC_TR,
} from '../components/theme';

export default function EventsScreen() {
    const { t } = useTranslation();
    const currentEvent = useGameStore(s => s.currentEvent);
    const makeDecision = useGameStore(s => s.makeDecision);
    const eventHistory = useGameStore(s => s.eventHistory);

    // Confirmation dialog state
    const [confirmState, setConfirmState] = useState<{
        visible: boolean;
        choiceIndex: number;
        title: string;
        description: string;
        risk: 'low' | 'medium' | 'high' | 'critical';
        effects: { icon: string; label: string; direction: 'up' | 'down' }[];
    }>({
        visible: false, choiceIndex: -1, title: '', description: '',
        risk: 'low', effects: [],
    });

    const handleDecision = (index: number) => {
        if (!currentEvent) return;
        const choice = currentEvent.choices[index];
        const risk = getRiskLevel(choice.immediateEffects || {});

        if (risk === 'high' || risk === 'critical') {
            // Show confirmation for risky decisions
            const effects = Object.entries(choice.immediateEffects || {})
                .filter(([_, v]) => v !== 0)
                .slice(0, 5)
                .map(([metric, value]) => ({
                    icon: METRIC_ICONS[metric] || '📌',
                    label: METRIC_TR[metric] || metric,
                    direction: (value > 0 ? 'up' : 'down') as 'up' | 'down',
                }));

            setConfirmState({
                visible: true,
                choiceIndex: index,
                title: choice.label,
                description: choice.description || '',
                risk,
                effects,
            });
        } else {
            makeDecision(index);
        }
    };

    return (
        <LinearGradient colors={[COLORS.bg.primary, COLORS.bg.secondary]} style={styles.screen}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
                {currentEvent ? (
                    <>
                        {/* Active event tag */}
                        <View style={styles.activeTag}>
                            <Text style={styles.activeTagIcon}>🔥</Text>
                            <Text style={styles.activeTagText}>YENİ OLAY</Text>
                        </View>

                        <EventCard
                            title={currentEvent.title}
                            description={currentEvent.description}
                            severity={currentEvent.severity}
                            category={currentEvent.category}
                            warning={(currentEvent as any).warning}
                        />

                        {/* Choices header */}
                        <View style={styles.choicesHeader}>
                            <View style={styles.choicesLine} />
                            <Text style={styles.choicesLabel}>KARAR VER</Text>
                            <View style={styles.choicesLine} />
                        </View>

                        {currentEvent.choices.map((choice, index) => (
                            <DecisionButton
                                key={choice.id}
                                label={choice.label}
                                description={choice.description || ''}
                                effects={parseEffectsForPreview(choice.immediateEffects || {})}
                                onPress={() => handleDecision(index)}
                                index={index}
                            />
                        ))}
                    </>
                ) : (
                    <>
                        <Text style={styles.historyTitle}>{t.events.history}</Text>

                        {eventHistory.length === 0 ? (
                            <View style={styles.emptyState}>
                                <Text style={styles.emptyIcon}>📜</Text>
                                <Text style={styles.emptyText}>{t.events.noEvents}</Text>
                                <Text style={styles.emptyHint}>{t.events.eventHint}</Text>
                            </View>
                        ) : (
                            eventHistory.map((ev, i) => {
                                const sevColor = getSeverityColor(ev.severity);
                                const catIcon = THEME_ICONS[ev.category] || '📰';
                                const catLabel = CATEGORY_TR[ev.category] || ev.category;
                                const sevLabel = SEVERITY_TR[ev.severity] || '';

                                return (
                                    <View key={ev.id || i} style={[styles.historyCard, { borderLeftColor: sevColor }]}>
                                        <View style={styles.historyTopRow}>
                                            <View style={[styles.historyCatBadge, { backgroundColor: sevColor + '15' }]}>
                                                <Text style={styles.historyCatIcon}>{catIcon}</Text>
                                                <Text style={[styles.historyCatText, { color: sevColor }]}>
                                                    {catLabel}
                                                </Text>
                                            </View>
                                            <Text style={[styles.historySevText, { color: sevColor }]}>
                                                {sevLabel}
                                            </Text>
                                        </View>
                                        <Text style={styles.historyCardTitle}>{ev.title}</Text>
                                        <Text style={styles.historyCardDesc} numberOfLines={2}>
                                            {ev.description}
                                        </Text>
                                    </View>
                                );
                            })
                        )}
                    </>
                )}
            </ScrollView>

            {/* Confirmation dialog for high-risk decisions */}
            <ConfirmDialog
                visible={confirmState.visible}
                title={confirmState.title}
                description={confirmState.description}
                risk={confirmState.risk}
                effects={confirmState.effects}
                onConfirm={() => {
                    makeDecision(confirmState.choiceIndex);
                    setConfirmState(s => ({ ...s, visible: false }));
                }}
                onCancel={() => setConfirmState(s => ({ ...s, visible: false }))}
            />
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
    },
    scroll: {
        padding: SPACING.lg,
        paddingBottom: 100,
    },
    activeTag: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'center',
        backgroundColor: COLORS.metric.red + '15',
        paddingHorizontal: SPACING.lg,
        paddingVertical: SPACING.xs + 2,
        borderRadius: RADIUS.full,
        gap: SPACING.sm,
        marginBottom: SPACING.sm,
        borderWidth: 1,
        borderColor: COLORS.metric.red + '30',
    },
    activeTagIcon: {
        fontSize: 14,
    },
    activeTagText: {
        color: COLORS.metric.red,
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 2,
    },
    choicesHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: SPACING.lg,
        gap: SPACING.md,
    },
    choicesLine: {
        flex: 1,
        height: 1,
        backgroundColor: 'rgba(255,255,255,0.08)',
    },
    choicesLabel: {
        color: COLORS.text.muted,
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 3,
    },
    historyTitle: {
        color: COLORS.accent.goldLight,
        fontSize: 14,
        fontWeight: '900',
        letterSpacing: 3,
        marginBottom: SPACING.lg,
    },
    emptyState: {
        alignItems: 'center',
        paddingTop: 60,
    },
    emptyIcon: {
        fontSize: 48,
        marginBottom: SPACING.md,
        opacity: 0.4,
    },
    emptyText: {
        color: COLORS.text.secondary,
        fontSize: 15,
        fontWeight: '700',
    },
    emptyHint: {
        color: COLORS.text.muted,
        fontSize: 12,
        marginTop: SPACING.xs,
    },
    historyCard: {
        backgroundColor: COLORS.bg.card,
        borderRadius: RADIUS.md,
        padding: SPACING.md,
        marginBottom: SPACING.sm,
        borderLeftWidth: 3,
    },
    historyTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.xs + 2,
    },
    historyCatBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: SPACING.sm,
        paddingVertical: 3,
        borderRadius: RADIUS.full,
        gap: 4,
    },
    historyCatIcon: {
        fontSize: 10,
    },
    historyCatText: {
        fontSize: 8,
        fontWeight: '800',
        letterSpacing: 1,
    },
    historySevText: {
        fontSize: 9,
        fontWeight: '700',
    },
    historyCardTitle: {
        color: COLORS.text.primary,
        fontSize: 14,
        fontWeight: '800',
        marginBottom: 3,
    },
    historyCardDesc: {
        color: COLORS.text.muted,
        fontSize: 11,
        lineHeight: 16,
    },
});
