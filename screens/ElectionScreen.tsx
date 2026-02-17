// ─────────────────────────────────────────
// Cumhur — Interactive Election Screen
// Player chooses whether to use fraud,
// then sees results with option to contest
// ─────────────────────────────────────────

import React, { useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Animated,
    Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS } from '../components/theme';
import { useGameStore } from '../store/gameStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type ElectionPhase = 'pre-election' | 'result-won' | 'result-lost-contestable' | 'result-lost';

export default function ElectionScreen() {
    const {
        pendingElection,
        crisisMessage,
        runPlayerElection,
        contestElection,
    } = useGameStore();

    const [electionPhase, setElectionPhase] = useState<ElectionPhase>('pre-election');
    const [pulseAnim] = useState(new Animated.Value(1));
    const [fadeAnim] = useState(new Animated.Value(0));

    // Pulse animation for election drama
    React.useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1.05,
                    duration: 1200,
                    useNativeDriver: true,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 1200,
                    useNativeDriver: true,
                }),
            ])
        ).start();

        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
        }).start();
    }, []);

    const handleRunElection = useCallback((useFraud: boolean) => {
        runPlayerElection(useFraud);
    }, [runPlayerElection]);

    const handleContest = useCallback(() => {
        contestElection();
    }, [contestElection]);

    const handleAcceptLoss = useCallback(() => {
        // Game will transition to gameOver via the store
        const { gameState } = useGameStore.getState();
        if (gameState) {
            // Store already handles decisive loss in runPlayerElection
        }
    }, []);

    if (!pendingElection) return null;

    const { electionScore, canUseFraud, fraudCapacity } = pendingElection;

    return (
        <LinearGradient
            colors={['#0a0a1a', '#1a0a2e', '#0a1628']}
            style={styles.container}
        >
            <ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
            >
                <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
                    {/* ── Header ──────────────── */}
                    <Animated.View style={[styles.headerBox, { transform: [{ scale: pulseAnim }] }]}>
                        <Text style={styles.headerIcon}>🗳️</Text>
                        <Text style={styles.headerTitle}>SEÇİM YILI</Text>
                        <Text style={styles.headerSubtitle}>
                            Cumhurbaşkanlığı seçiminin zamanı geldi.{'\n'}
                            Halk kararını verecek.
                        </Text>
                    </Animated.View>

                    {/* ── Score Preview ─────────── */}
                    <View style={styles.scoreCard}>
                        <Text style={styles.scoreLabel}>SEÇİM TAHMİNİ</Text>
                        <View style={styles.scoreRow}>
                            <View style={styles.scoreSide}>
                                <Text style={styles.scoreValue}>
                                    %{electionScore.toFixed(1)}
                                </Text>
                                <Text style={styles.scoreName}>Siz</Text>
                            </View>
                            <View style={styles.scoreDivider}>
                                <Text style={styles.vsText}>VS</Text>
                            </View>
                            <View style={styles.scoreSide}>
                                <Text style={[styles.scoreValue, styles.opponentScore]}>
                                    %{(100 - electionScore).toFixed(1)}
                                </Text>
                                <Text style={styles.scoreName}>Muhalefet</Text>
                            </View>
                        </View>
                        <View style={styles.scoreBar}>
                            <View
                                style={[
                                    styles.scoreBarFill,
                                    { width: `${Math.min(electionScore, 100)}%` },
                                    electionScore >= 50 ? styles.winBar : styles.loseBar,
                                ]}
                            />
                        </View>
                        <Text style={styles.scoreTip}>
                            {electionScore >= 60 ? '📈 Güçlü pozisyondasınız'
                                : electionScore >= 45 ? '⚖️ Yarış çekişmeli'
                                    : '📉 Dezavantajdasınız'}
                        </Text>
                    </View>

                    {/* ── Message if exists ─────── */}
                    {crisisMessage && (
                        <View style={styles.messageBox}>
                            <Text style={styles.messageText}>{crisisMessage}</Text>
                        </View>
                    )}

                    {/* ── Decision Buttons ────────── */}
                    {!crisisMessage && (
                        <View style={styles.actionsBox}>
                            <Text style={styles.actionsLabel}>KARARIN NEDİR?</Text>

                            {/* Fair Election */}
                            <TouchableOpacity
                                style={styles.actionBtn}
                                onPress={() => handleRunElection(false)}
                                activeOpacity={0.7}
                            >
                                <LinearGradient
                                    colors={['#1a4a2e', '#0d2b1a']}
                                    style={styles.actionGradient}
                                >
                                    <View style={styles.actionHeader}>
                                        <Text style={styles.actionIcon}>⚖️</Text>
                                        <Text style={styles.actionTitle}>Adil Seçim</Text>
                                    </View>
                                    <Text style={styles.actionDesc}>
                                        Demokratik sürecine güven. Halkın iradesine saygı göster.
                                    </Text>
                                    <View style={styles.chanceRow}>
                                        <Text style={styles.chanceLabel}>Kazanma şansı:</Text>
                                        <Text style={[
                                            styles.chanceValue,
                                            electionScore >= 50 ? styles.chanceGood : styles.chanceBad,
                                        ]}>
                                            %{electionScore.toFixed(0)}
                                        </Text>
                                    </View>
                                </LinearGradient>
                            </TouchableOpacity>

                            {/* Fraud Election */}
                            {canUseFraud && (
                                <TouchableOpacity
                                    style={styles.actionBtn}
                                    onPress={() => handleRunElection(true)}
                                    activeOpacity={0.7}
                                >
                                    <LinearGradient
                                        colors={['#4a1a1a', '#2b0d0d']}
                                        style={styles.actionGradient}
                                    >
                                        <View style={styles.actionHeader}>
                                            <Text style={styles.actionIcon}>🎭</Text>
                                            <Text style={styles.actionTitle}>Hile Yap</Text>
                                            <View style={styles.dangerBadge}>
                                                <Text style={styles.dangerText}>RİSKLİ</Text>
                                            </View>
                                        </View>
                                        <Text style={styles.actionDesc}>
                                            Oyları manipüle et. İfşa olursa ciddi sonuçları olur.
                                        </Text>
                                        <View style={styles.fraudStats}>
                                            <View style={styles.fraudStat}>
                                                <Text style={styles.fraudStatLabel}>Hile kapasitesi</Text>
                                                <Text style={styles.fraudStatValue}>%{fraudCapacity.toFixed(0)}</Text>
                                            </View>
                                            <View style={styles.fraudStat}>
                                                <Text style={styles.fraudStatLabel}>Yakalanma riski</Text>
                                                <Text style={[styles.fraudStatValue, { color: COLORS.accent.red }]}>
                                                    %{Math.min(fraudCapacity * 0.4, 60).toFixed(0)}
                                                </Text>
                                            </View>
                                        </View>
                                    </LinearGradient>
                                </TouchableOpacity>
                            )}
                        </View>
                    )}

                    {/* ── Contest Button (after narrow loss) ─── */}
                    {crisisMessage && crisisMessage.includes('İtiraz') && (
                        <View style={styles.actionsBox}>
                            <TouchableOpacity
                                style={styles.actionBtn}
                                onPress={handleContest}
                                activeOpacity={0.7}
                            >
                                <LinearGradient
                                    colors={['#4a2a1a', '#2b150d']}
                                    style={styles.actionGradient}
                                >
                                    <View style={styles.actionHeader}>
                                        <Text style={styles.actionIcon}>⚔️</Text>
                                        <Text style={styles.actionTitle}>Seçimi İtiraz Et</Text>
                                        <View style={styles.dangerBadge}>
                                            <Text style={styles.dangerText}>TEHLİKELİ</Text>
                                        </View>
                                    </View>
                                    <Text style={styles.actionDesc}>
                                        Ordu desteğiyle sonuçları değiştir. Başarısızlık darbe demek.
                                    </Text>
                                </LinearGradient>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.actionBtn}
                                onPress={handleAcceptLoss}
                                activeOpacity={0.7}
                            >
                                <LinearGradient
                                    colors={['#1a2a4a', '#0d152b']}
                                    style={styles.actionGradient}
                                >
                                    <View style={styles.actionHeader}>
                                        <Text style={styles.actionIcon}>🏳️</Text>
                                        <Text style={styles.actionTitle}>Sonuçları Kabul Et</Text>
                                    </View>
                                    <Text style={styles.actionDesc}>
                                        Demokratik iradenin önünde eğil. İktidarı barışçıl teslim et.
                                    </Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>
                    )}
                </Animated.View>
            </ScrollView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: {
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
    headerIcon: {
        fontSize: 64,
        marginBottom: SPACING.md,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '900',
        color: COLORS.accent.gold,
        letterSpacing: 4,
        textAlign: 'center',
    },
    headerSubtitle: {
        fontSize: 14,
        color: COLORS.text.secondary,
        textAlign: 'center',
        marginTop: SPACING.sm,
        lineHeight: 20,
    },
    scoreCard: {
        backgroundColor: COLORS.bg.card,
        borderRadius: RADIUS.xl,
        borderWidth: 1,
        borderColor: COLORS.bg.glassBorder,
        padding: SPACING.lg,
        marginBottom: SPACING.lg,
    },
    scoreLabel: {
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 2,
        color: COLORS.accent.gold,
        textAlign: 'center',
        marginBottom: SPACING.md,
    },
    scoreRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: SPACING.md,
    },
    scoreSide: {
        flex: 1,
        alignItems: 'center',
    },
    scoreValue: {
        fontSize: 32,
        fontWeight: '900',
        color: '#4ade80',
    },
    opponentScore: {
        color: '#f87171',
    },
    scoreName: {
        fontSize: 12,
        color: COLORS.text.muted,
        marginTop: 4,
    },
    scoreDivider: {
        paddingHorizontal: SPACING.md,
    },
    vsText: {
        fontSize: 16,
        fontWeight: '900',
        color: COLORS.text.muted,
        letterSpacing: 2,
    },
    scoreBar: {
        height: 8,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 4,
        overflow: 'hidden',
        marginBottom: SPACING.sm,
    },
    scoreBarFill: {
        height: '100%',
        borderRadius: 4,
    },
    winBar: {
        backgroundColor: '#4ade80',
    },
    loseBar: {
        backgroundColor: '#f87171',
    },
    scoreTip: {
        fontSize: 13,
        color: COLORS.text.secondary,
        textAlign: 'center',
    },
    messageBox: {
        backgroundColor: 'rgba(251, 191, 36, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(251, 191, 36, 0.3)',
        borderRadius: RADIUS.lg,
        padding: SPACING.lg,
        marginBottom: SPACING.lg,
    },
    messageText: {
        fontSize: 15,
        color: '#fbbf24',
        textAlign: 'center',
        lineHeight: 22,
        fontWeight: '600',
    },
    actionsBox: {
        gap: SPACING.md,
    },
    actionsLabel: {
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 2.5,
        color: COLORS.accent.gold,
        marginBottom: SPACING.sm,
    },
    actionBtn: {
        borderRadius: RADIUS.xl,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    actionGradient: {
        padding: SPACING.lg,
    },
    actionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: SPACING.sm,
        gap: SPACING.sm,
    },
    actionIcon: {
        fontSize: 24,
    },
    actionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: COLORS.text.primary,
        flex: 1,
    },
    actionDesc: {
        fontSize: 13,
        color: COLORS.text.secondary,
        lineHeight: 19,
        marginBottom: SPACING.sm,
    },
    dangerBadge: {
        backgroundColor: 'rgba(239, 68, 68, 0.3)',
        borderRadius: RADIUS.sm,
        paddingHorizontal: 8,
        paddingVertical: 2,
    },
    dangerText: {
        fontSize: 9,
        fontWeight: '900',
        color: '#ef4444',
        letterSpacing: 1.5,
    },
    chanceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'rgba(0,0,0,0.3)',
        borderRadius: RADIUS.md,
        padding: SPACING.sm,
    },
    chanceLabel: {
        fontSize: 12,
        color: COLORS.text.muted,
    },
    chanceValue: {
        fontSize: 16,
        fontWeight: '900',
    },
    chanceGood: {
        color: '#4ade80',
    },
    chanceBad: {
        color: '#f87171',
    },
    fraudStats: {
        flexDirection: 'row',
        gap: SPACING.md,
    },
    fraudStat: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.3)',
        borderRadius: RADIUS.md,
        padding: SPACING.sm,
        alignItems: 'center',
    },
    fraudStatLabel: {
        fontSize: 10,
        color: COLORS.text.muted,
        marginBottom: 2,
    },
    fraudStatValue: {
        fontSize: 16,
        fontWeight: '900',
        color: COLORS.accent.gold,
    },
});
