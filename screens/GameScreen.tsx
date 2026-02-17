// ─────────────────────────────────────────
// Cumhur — Premium GameScreen v3
// Presidential gameplay with confirmation
// dialog for critical decisions
// ─────────────────────────────────────────

import React, { useCallback, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS, getRiskLevel } from '../components/theme';
import HeaderBar from '../components/HeaderBar';
import MetricBar from '../components/MetricBar';
import EventCard from '../components/EventCard';
import DecisionButton, { parseEffectsForPreview } from '../components/DecisionButton';
import ResultOverlay from '../components/ResultOverlay';
import ConfirmationDialog from '../components/ConfirmationDialog';
import { useGameStore } from '../store/gameStore';
import { GameEvent, EventChoice } from '../engine/types';
import { generateHeadlines } from '../engine/headlineGenerator';

function getEconomySubMetrics(state: any) {
    return [
        { label: 'GSYİH Büyüme', value: `${state.economy.gdpGrowthRate.toFixed(1)}%` },
        { label: 'Enflasyon', value: `${state.economy.inflation.toFixed(1)}%` },
        { label: 'İşsizlik', value: `${state.economy.unemployment.toFixed(1)}%` },
        { label: 'Borç/GSYİH', value: `${state.economy.debtToGdpRatio.toFixed(0)}%` },
    ];
}

// Determine if a decision needs confirmation
function needsConfirmation(choice: EventChoice, severity: number): boolean {
    if (severity >= 3) return true;
    const effects = choice.immediateEffects || {};
    const risk = getRiskLevel(effects);
    return risk === 'critical' || risk === 'high';
}

export default function GameScreen() {
    const {
        gameState,
        phase,
        currentEvent,
        turnResult,
        makeDecision,
        continueTurn,
    } = useGameStore();

    const state = gameState;
    if (!state) return null;

    const [expandedMetric, setExpandedMetric] = React.useState<string | null>(null);

    // Confirmation dialog state
    const [confirmDialog, setConfirmDialog] = useState<{
        visible: boolean;
        choiceIndex: number;
        choice: EventChoice | null;
    }>({ visible: false, choiceIndex: -1, choice: null });

    const handleDecision = useCallback((choiceIndex: number) => {
        if (!currentEvent) return;
        const choice = currentEvent.choices[choiceIndex];
        if (!choice) return;

        // Check if confirmation is needed
        if (needsConfirmation(choice, currentEvent.severity)) {
            setConfirmDialog({ visible: true, choiceIndex, choice });
        } else {
            makeDecision(choiceIndex);
        }
    }, [makeDecision, currentEvent]);

    const handleConfirm = useCallback(() => {
        setConfirmDialog({ visible: false, choiceIndex: -1, choice: null });
        makeDecision(confirmDialog.choiceIndex);
    }, [makeDecision, confirmDialog.choiceIndex]);

    const handleCancel = useCallback(() => {
        setConfirmDialog({ visible: false, choiceIndex: -1, choice: null });
    }, []);

    const handleContinue = useCallback(() => {
        continueTurn();
    }, [continueTurn]);

    const resultDeltas = turnResult ? [
        { label: 'Economy', metric: 'economy', before: turnResult.previousState?.economy?.score ?? state.economy.score, after: state.economy.score },
        { label: 'Support', metric: 'publicSupport', before: turnResult.previousState?.political?.publicSupport ?? state.political.publicSupport, after: state.political.publicSupport },
        { label: 'Stability', metric: 'stability', before: turnResult.previousState?.political?.stability ?? state.political.stability, after: state.political.stability },
        { label: 'Corruption', metric: 'corruption', before: turnResult.previousState?.political?.corruption ?? state.political.corruption, after: state.political.corruption, inverted: true },
        { label: 'Military', metric: 'militaryLoyalty', before: turnResult.previousState?.political?.militaryLoyalty ?? state.political.militaryLoyalty, after: state.political.militaryLoyalty },
        { label: 'Foreign', metric: 'foreignRelations', before: turnResult.previousState?.political?.foreignRelations ?? state.political.foreignRelations, after: state.political.foreignRelations },
    ] : [];

    // Generate news headlines for ticker
    const headlines = turnResult && turnResult.previousState && state
        ? generateHeadlines(state, turnResult.previousState, turnResult)
        : [];

    return (
        <LinearGradient
            colors={[COLORS.gradient.primaryStart, COLORS.bg.primary, COLORS.bg.primary]}
            style={styles.gradient}
        >
            <SafeAreaView style={styles.safeArea}>
                <HeaderBar
                    year={state.meta.currentYear}
                    termNumber={state.meta.termNumber}
                    economyScore={state.economy.score}
                    publicSupport={state.political.publicSupport}
                    playerName={state.meta.playerName}
                    gameOver={state.meta.gameOver}
                />

                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {/* ── Metrics Section ──────────── */}
                    <View style={styles.metricsCard}>
                        <Text style={styles.sectionLabel}>ÜLKE DURUMU</Text>
                        <MetricBar
                            label="Ekonomi"
                            icon="📊"
                            value={state.economy.score}
                            onPress={() => setExpandedMetric(expandedMetric === 'economy' ? null : 'economy')}
                            showSubMetrics={expandedMetric === 'economy'}
                            subMetrics={getEconomySubMetrics(state)}
                        />
                        <MetricBar label="Halk Desteği" icon="👥" value={state.political.publicSupport} />
                        <MetricBar label="İstikrar" icon="🏛️" value={state.political.stability} />
                        <MetricBar label="Yolsuzluk" icon="💰" value={state.political.corruption} inverted />
                        <MetricBar label="Ordu Sadakati" icon="⚔️" value={state.political.militaryLoyalty} />
                        <MetricBar label="Dış İlişkiler" icon="🌍" value={state.political.foreignRelations} />
                    </View>

                    {/* ── Event + Decisions ─────────── */}
                    {phase === 'event' && currentEvent && (
                        <View>
                            <EventCard
                                title={currentEvent.title}
                                description={currentEvent.description}
                                severity={currentEvent.severity}
                                category={currentEvent.category}
                            />

                            <Text style={styles.sectionLabel}>📜 CUMHURBAŞKANLIĞI KARARI</Text>
                            {currentEvent.choices.map((choice: EventChoice, index: number) => (
                                <DecisionButton
                                    key={index}
                                    index={index}
                                    label={choice.label}
                                    description={choice.description || ''}
                                    effects={parseEffectsForPreview(choice.immediateEffects || {})}
                                    immediateEffects={choice.immediateEffects}
                                    severity={currentEvent.severity}
                                    onPress={() => handleDecision(index)}
                                />
                            ))}
                        </View>
                    )}

                    {phase === 'playing' && !currentEvent && (
                        <View style={styles.waitingSection}>
                            <Text style={styles.waitingEmoji}>🏛️</Text>
                            <Text style={styles.waitingText}>Raporlar bekleniyor...</Text>
                        </View>
                    )}
                </ScrollView>

                {/* ── Result Overlay ────────────── */}
                {phase === 'result' && turnResult && (
                    <ResultOverlay
                        deltas={resultDeltas}
                        warnings={turnResult.warnings || []}
                        onContinue={handleContinue}
                        headlines={headlines}
                    />
                )}

                {/* ── Confirmation Dialog ────────── */}
                {confirmDialog.choice && currentEvent && (
                    <ConfirmationDialog
                        visible={confirmDialog.visible}
                        title={currentEvent.title}
                        choiceLabel={confirmDialog.choice.label}
                        immediateEffects={confirmDialog.choice.immediateEffects || {}}
                        severity={currentEvent.severity}
                        onConfirm={handleConfirm}
                        onCancel={handleCancel}
                    />
                )}
            </SafeAreaView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    gradient: {
        flex: 1,
    },
    safeArea: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: SPACING.lg,
        paddingBottom: SPACING.giant,
    },
    metricsCard: {
        backgroundColor: COLORS.bg.card,
        borderRadius: RADIUS.xl,
        borderWidth: 1,
        borderColor: COLORS.bg.glassBorder,
        padding: SPACING.lg,
        marginTop: SPACING.lg,
        marginBottom: SPACING.sm,
    },
    sectionLabel: {
        color: COLORS.accent.gold,
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 2.5,
        marginBottom: SPACING.md,
    },
    waitingSection: {
        alignItems: 'center',
        paddingVertical: SPACING.giant,
    },
    waitingEmoji: {
        fontSize: 40,
        marginBottom: SPACING.md,
    },
    waitingText: {
        color: COLORS.text.muted,
        fontSize: 14,
        fontStyle: 'italic',
        letterSpacing: 0.5,
    },
});
