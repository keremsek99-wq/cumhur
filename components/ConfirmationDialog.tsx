// ─────────────────────────────────────────
// Cumhur — Kritik Karar Onay Dialogu v1
// Presidential confirmation for high-risk
// decisions with 3-second delay mechanism
// ─────────────────────────────────────────

import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Animated,
    Modal,
} from 'react-native';
import { COLORS, SPACING, RADIUS, METRIC_ICONS, METRIC_TR, RISK_COLORS, RISK_LABELS, getRiskLevel } from './theme';

interface ConfirmationDialogProps {
    visible: boolean;
    title: string;
    choiceLabel: string;
    immediateEffects: Record<string, number>;
    severity: number;
    onConfirm: () => void;
    onCancel: () => void;
}

const CONFIRM_DELAY_MS = 3000;

export default function ConfirmationDialog({
    visible,
    title,
    choiceLabel,
    immediateEffects,
    severity,
    onConfirm,
    onCancel,
}: ConfirmationDialogProps) {
    const [countdown, setCountdown] = useState(3);
    const [canConfirm, setCanConfirm] = useState(false);
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.85)).current;
    const progressAnim = useRef(new Animated.Value(0)).current;

    const risk = getRiskLevel(immediateEffects);
    const riskColor = RISK_COLORS[risk];

    // Get negative effects for display
    const negativeEffects = Object.entries(immediateEffects)
        .filter(([key, val]) => {
            if (key === 'corruption') return val > 0;
            return val < 0;
        })
        .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));

    useEffect(() => {
        if (visible) {
            setCountdown(3);
            setCanConfirm(false);
            progressAnim.setValue(0);

            // Entrance animation
            Animated.parallel([
                Animated.timing(fadeAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
                Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, tension: 80, friction: 8 }),
            ]).start();

            // Progress bar animation
            Animated.timing(progressAnim, {
                toValue: 1,
                duration: CONFIRM_DELAY_MS,
                useNativeDriver: false,
            }).start();

            // Countdown timer
            const interval = setInterval(() => {
                setCountdown(prev => {
                    if (prev <= 1) {
                        clearInterval(interval);
                        setCanConfirm(true);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);

            return () => clearInterval(interval);
        } else {
            fadeAnim.setValue(0);
            scaleAnim.setValue(0.85);
        }
    }, [visible]);

    const handleCancel = () => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
            Animated.timing(scaleAnim, { toValue: 0.85, duration: 200, useNativeDriver: true }),
        ]).start(() => onCancel());
    };

    const progressWidth = progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0%', '100%'],
    });

    if (!visible) return null;

    return (
        <Modal transparent visible={visible} animationType="none">
            <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
                <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
                    {/* Top danger stripe */}
                    <View style={[styles.dangerStripe, { backgroundColor: riskColor }]} />

                    {/* Warning header */}
                    <View style={styles.headerSection}>
                        <Text style={styles.warningIcon}>⚠️</Text>
                        <View>
                            <Text style={[styles.headerTitle, { color: riskColor }]}>
                                KRİTİK KARAR
                            </Text>
                            <Text style={styles.headerSubtitle}>ONAY GEREKLİ</Text>
                        </View>
                    </View>

                    {/* Divider */}
                    <View style={[styles.divider, { backgroundColor: riskColor + '30' }]} />

                    {/* Event title */}
                    <Text style={styles.eventTitle}>{title}</Text>

                    {/* Choice being confirmed */}
                    <View style={styles.choiceBox}>
                        <Text style={styles.choiceLabel}>📜 Seçilen Karar:</Text>
                        <Text style={styles.choiceValue}>{choiceLabel}</Text>
                    </View>

                    {/* Risk analysis */}
                    {negativeEffects.length > 0 && (
                        <View style={styles.riskSection}>
                            <Text style={styles.riskSectionTitle}>📊 RİSK ANALİZİ</Text>
                            {negativeEffects.map(([key, val]) => {
                                const icon = METRIC_ICONS[key] || '📌';
                                const name = METRIC_TR[key] || key;
                                const isCorruption = key === 'corruption';
                                const displayVal = isCorruption ? `+${val}` : `${val}`;
                                return (
                                    <View key={key} style={styles.riskRow}>
                                        <Text style={styles.riskIcon}>{icon}</Text>
                                        <Text style={styles.riskMetric}>{name}</Text>
                                        <Text style={[styles.riskValue, { color: COLORS.metric.red }]}>
                                            {displayVal}
                                        </Text>
                                        <View style={styles.riskBarBg}>
                                            <View style={[
                                                styles.riskBarFill,
                                                {
                                                    width: `${Math.min(100, Math.abs(val) * 6)}%`,
                                                    backgroundColor: COLORS.metric.red,
                                                },
                                            ]} />
                                        </View>
                                    </View>
                                );
                            })}
                        </View>
                    )}

                    {/* Severity context */}
                    <View style={[styles.severityBox, { borderColor: riskColor + '25', backgroundColor: riskColor + '08' }]}>
                        <Text style={[styles.severityText, { color: riskColor }]}>
                            {severity >= 4 ? '🔴 FELAKET SEVİYESİ — Geri dönüşü olmayan sonuçlar doğurabilir'
                                : severity >= 3 ? '🟠 CİDDİ SEVİYE — Uzun vadeli olumsuz etkiler bekleniyor'
                                    : '🟡 ORTA SEVİYE — Dikkatli yönetim gerektiriyor'}
                        </Text>
                    </View>

                    {/* Progress bar (3-second delay) */}
                    <View style={styles.progressSection}>
                        <View style={styles.progressBg}>
                            <Animated.View style={[
                                styles.progressFill,
                                { width: progressWidth, backgroundColor: canConfirm ? COLORS.metric.green : riskColor },
                            ]} />
                        </View>
                        {!canConfirm && (
                            <Text style={styles.countdownText}>
                                {countdown}s bekleniyor...
                            </Text>
                        )}
                    </View>

                    {/* Action buttons */}
                    <View style={styles.buttonRow}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel} activeOpacity={0.8}>
                            <Text style={styles.cancelText}>← İPTAL ET</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.confirmBtn,
                                !canConfirm && styles.confirmBtnDisabled,
                                { backgroundColor: canConfirm ? riskColor : riskColor + '30' },
                            ]}
                            onPress={canConfirm ? onConfirm : undefined}
                            disabled={!canConfirm}
                            activeOpacity={0.8}
                        >
                            <Text style={[
                                styles.confirmText,
                                !canConfirm && styles.confirmTextDisabled,
                            ]}>
                                {canConfirm ? 'ONAYLA →' : `BEKLEMEYE (${countdown})`}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </Animated.View>
            </Animated.View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(4,6,14,0.92)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: SPACING.xl,
    },
    card: {
        backgroundColor: COLORS.bg.secondary,
        borderRadius: RADIUS.xl,
        borderWidth: 1,
        borderColor: 'rgba(227,48,43,0.15)',
        width: '100%',
        maxWidth: 420,
        overflow: 'hidden',
    },
    dangerStripe: {
        height: 4,
    },
    headerSection: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.md,
        paddingHorizontal: SPACING.xl,
        paddingTop: SPACING.xl,
        paddingBottom: SPACING.md,
    },
    warningIcon: {
        fontSize: 32,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '900',
        letterSpacing: 2,
    },
    headerSubtitle: {
        fontSize: 10,
        fontWeight: '700',
        color: COLORS.text.muted,
        letterSpacing: 3,
        marginTop: 2,
    },
    divider: {
        height: 1,
        marginHorizontal: SPACING.xl,
    },
    eventTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: COLORS.text.secondary,
        paddingHorizontal: SPACING.xl,
        paddingTop: SPACING.lg,
        paddingBottom: SPACING.sm,
    },
    choiceBox: {
        marginHorizontal: SPACING.xl,
        backgroundColor: COLORS.bg.card,
        borderRadius: RADIUS.md,
        padding: SPACING.md,
        marginBottom: SPACING.md,
    },
    choiceLabel: {
        fontSize: 10,
        fontWeight: '700',
        color: COLORS.text.muted,
        letterSpacing: 1,
        marginBottom: 4,
    },
    choiceValue: {
        fontSize: 14,
        fontWeight: '800',
        color: COLORS.text.primary,
    },
    riskSection: {
        marginHorizontal: SPACING.xl,
        marginBottom: SPACING.md,
    },
    riskSectionTitle: {
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 2,
        color: COLORS.text.muted,
        marginBottom: SPACING.sm,
    },
    riskRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.sm,
        paddingVertical: 5,
    },
    riskIcon: {
        fontSize: 13,
    },
    riskMetric: {
        fontSize: 12,
        fontWeight: '700',
        color: COLORS.text.secondary,
        width: 80,
    },
    riskValue: {
        fontSize: 13,
        fontWeight: '900',
        fontVariant: ['tabular-nums'],
        width: 35,
        textAlign: 'right',
    },
    riskBarBg: {
        flex: 1,
        height: 4,
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 2,
        overflow: 'hidden',
    },
    riskBarFill: {
        height: '100%',
        borderRadius: 2,
    },
    severityBox: {
        marginHorizontal: SPACING.xl,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        padding: SPACING.md,
        marginBottom: SPACING.lg,
    },
    severityText: {
        fontSize: 11,
        fontWeight: '700',
        lineHeight: 16,
    },
    progressSection: {
        paddingHorizontal: SPACING.xl,
        marginBottom: SPACING.lg,
    },
    progressBg: {
        height: 3,
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 2,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 2,
    },
    countdownText: {
        fontSize: 10,
        color: COLORS.text.muted,
        fontWeight: '600',
        textAlign: 'center',
        marginTop: 6,
    },
    buttonRow: {
        flexDirection: 'row',
        gap: SPACING.md,
        paddingHorizontal: SPACING.xl,
        paddingBottom: SPACING.xl,
    },
    cancelBtn: {
        flex: 1,
        paddingVertical: SPACING.md,
        borderRadius: RADIUS.md,
        alignItems: 'center',
        backgroundColor: COLORS.bg.card,
        borderWidth: 1,
        borderColor: COLORS.bg.glassBorder,
    },
    cancelText: {
        color: COLORS.text.secondary,
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 1,
    },
    confirmBtn: {
        flex: 1,
        paddingVertical: SPACING.md,
        borderRadius: RADIUS.md,
        alignItems: 'center',
    },
    confirmBtnDisabled: {
        opacity: 0.7,
    },
    confirmText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '900',
        letterSpacing: 1,
    },
    confirmTextDisabled: {
        opacity: 0.6,
    },
});
