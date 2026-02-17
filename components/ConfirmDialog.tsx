// ─── Cumhur — Confirm Dialog ───────────────
// Modal confirmation for high-risk decisions
// Shows risk badge, effect preview, and confirm/cancel
// ─────────────────────────────────────────────

import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Animated,
    Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS } from './theme';

interface EffectPreview {
    icon: string;
    label: string;
    direction: 'up' | 'down';
}

interface ConfirmDialogProps {
    visible: boolean;
    title: string;
    description: string;
    risk: 'low' | 'medium' | 'high' | 'critical';
    effects: EffectPreview[];
    onConfirm: () => void;
    onCancel: () => void;
}

const RISK_COLORS: Record<string, string> = {
    low: COLORS.metric.green,
    medium: COLORS.metric.yellow,
    high: '#FF6B35',
    critical: COLORS.metric.red,
};

const RISK_LABELS: Record<string, string> = {
    low: 'DÜŞÜK RİSK',
    medium: 'ORTA RİSK',
    high: 'YÜKSEK RİSK',
    critical: 'KRİTİK RİSK',
};

const RISK_ICONS: Record<string, string> = {
    low: '🟢',
    medium: '🟡',
    high: '🟠',
    critical: '🔴',
};

export default function ConfirmDialog({
    visible,
    title,
    description,
    risk,
    effects,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    const scaleAnim = useRef(new Animated.Value(0.85)).current;
    const opacityAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            Animated.parallel([
                Animated.spring(scaleAnim, {
                    toValue: 1,
                    useNativeDriver: true,
                    tension: 80,
                    friction: 10,
                }),
                Animated.timing(opacityAnim, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                }),
            ]).start();
        } else {
            scaleAnim.setValue(0.85);
            opacityAnim.setValue(0);
        }
    }, [visible]);

    const riskColor = RISK_COLORS[risk] || COLORS.metric.yellow;
    const isHighRisk = risk === 'high' || risk === 'critical';

    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            onRequestClose={onCancel}
        >
            <Animated.View style={[styles.overlay, { opacity: opacityAnim }]}>
                <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
                    {/* Risk accent bar */}
                    <View style={[styles.topAccent, { backgroundColor: riskColor }]} />

                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={styles.headerIcon}>⚠️</Text>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.headerTitle}>KARAR ONAYI</Text>
                            <Text style={styles.headerSubtitle}>
                                Bu kararı onaylıyor musunuz?
                            </Text>
                        </View>
                    </View>

                    <View style={styles.divider} />

                    {/* Risk badge */}
                    <View style={[styles.riskBadge, { borderColor: riskColor + '40' }]}>
                        <Text style={styles.riskIcon}>{RISK_ICONS[risk]}</Text>
                        <Text style={[styles.riskLabel, { color: riskColor }]}>
                            {RISK_LABELS[risk]}
                        </Text>
                    </View>

                    {/* Decision info */}
                    <View style={styles.decisionInfo}>
                        <Text style={styles.decisionTitle}>{title}</Text>
                        <Text style={styles.decisionDesc}>{description}</Text>
                    </View>

                    {/* Effect preview */}
                    {effects.length > 0 && (
                        <View style={styles.effectsBox}>
                            <Text style={styles.effectsLabel}>OLASI ETKİLER</Text>
                            <View style={styles.effectsGrid}>
                                {effects.map((eff, i) => (
                                    <View key={i} style={styles.effectItem}>
                                        <Text style={styles.effectIcon}>{eff.icon}</Text>
                                        <Text style={styles.effectName}>{eff.label}</Text>
                                        <Text
                                            style={[
                                                styles.effectArrow,
                                                {
                                                    color:
                                                        eff.direction === 'up'
                                                            ? COLORS.metric.green
                                                            : COLORS.metric.red,
                                                },
                                            ]}
                                        >
                                            {eff.direction === 'up' ? '↑' : '↓'}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    )}

                    {/* Warning for critical */}
                    {isHighRisk && (
                        <View style={styles.warningBox}>
                            <Text style={styles.warningText}>
                                ⚠️ Bu karar geri alınamaz ve ciddi sonuçları olabilir!
                            </Text>
                        </View>
                    )}

                    {/* Buttons */}
                    <View style={styles.buttonRow}>
                        <TouchableOpacity
                            style={styles.cancelBtn}
                            onPress={onCancel}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.cancelText}>VAZGEÇ</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.confirmBtnWrap]}
                            onPress={onConfirm}
                            activeOpacity={0.8}
                        >
                            <LinearGradient
                                colors={
                                    isHighRisk
                                        ? [riskColor, riskColor + 'CC']
                                        : [COLORS.gradient.goldStart, COLORS.gradient.goldEnd]
                                }
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.confirmGradient}
                            >
                                <Text style={styles.confirmText}>ONAYLA</Text>
                            </LinearGradient>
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
        backgroundColor: COLORS.bg.overlay,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: SPACING.xl,
    },
    card: {
        backgroundColor: COLORS.bg.secondary,
        borderRadius: RADIUS.xl,
        borderWidth: 1,
        borderColor: COLORS.accent.gold + '20',
        width: '100%',
        maxWidth: 400,
        overflow: 'hidden',
    },
    topAccent: {
        height: 3,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.md,
        paddingHorizontal: SPACING.xl,
        paddingTop: SPACING.lg,
        paddingBottom: SPACING.sm,
    },
    headerIcon: {
        fontSize: 24,
    },
    headerTitle: {
        color: COLORS.accent.goldLight,
        fontSize: 14,
        fontWeight: '900',
        letterSpacing: 2,
    },
    headerSubtitle: {
        color: COLORS.text.muted,
        fontSize: 11,
        fontWeight: '600',
        marginTop: 2,
    },
    divider: {
        height: 1,
        backgroundColor: COLORS.accent.gold + '15',
        marginHorizontal: SPACING.xl,
        marginBottom: SPACING.md,
    },
    riskBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: SPACING.xs,
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.xs,
        borderRadius: RADIUS.sm,
        borderWidth: 1,
        marginHorizontal: SPACING.xl,
        marginBottom: SPACING.md,
    },
    riskIcon: {
        fontSize: 12,
    },
    riskLabel: {
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 2,
    },
    decisionInfo: {
        paddingHorizontal: SPACING.xl,
        marginBottom: SPACING.md,
    },
    decisionTitle: {
        color: COLORS.text.primary,
        fontSize: 15,
        fontWeight: '800',
        marginBottom: 4,
    },
    decisionDesc: {
        color: COLORS.text.secondary,
        fontSize: 12,
        fontWeight: '500',
        lineHeight: 18,
    },
    effectsBox: {
        marginHorizontal: SPACING.xl,
        marginBottom: SPACING.md,
        padding: SPACING.md,
        backgroundColor: 'rgba(201,168,76,0.04)',
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: 'rgba(201,168,76,0.08)',
    },
    effectsLabel: {
        color: COLORS.text.muted,
        fontSize: 9,
        fontWeight: '800',
        letterSpacing: 2,
        marginBottom: SPACING.sm,
    },
    effectsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: SPACING.sm,
    },
    effectItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: SPACING.sm,
        paddingVertical: 3,
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: RADIUS.sm,
    },
    effectIcon: {
        fontSize: 12,
    },
    effectName: {
        color: COLORS.text.secondary,
        fontSize: 11,
        fontWeight: '600',
    },
    effectArrow: {
        fontSize: 13,
        fontWeight: '900',
    },
    warningBox: {
        marginHorizontal: SPACING.xl,
        marginBottom: SPACING.md,
        padding: SPACING.sm,
        backgroundColor: COLORS.metric.red + '0A',
        borderRadius: RADIUS.sm,
        borderWidth: 1,
        borderColor: COLORS.metric.red + '18',
    },
    warningText: {
        color: COLORS.metric.yellow,
        fontSize: 11,
        fontWeight: '700',
        textAlign: 'center',
    },
    buttonRow: {
        flexDirection: 'row',
        gap: SPACING.md,
        paddingHorizontal: SPACING.xl,
        paddingBottom: SPACING.xl,
        paddingTop: SPACING.sm,
    },
    cancelBtn: {
        flex: 1,
        paddingVertical: SPACING.md,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.text.muted + '30',
        alignItems: 'center',
    },
    cancelText: {
        color: COLORS.text.muted,
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 2,
    },
    confirmBtnWrap: {
        flex: 1.5,
        borderRadius: RADIUS.md,
        overflow: 'hidden',
    },
    confirmGradient: {
        paddingVertical: SPACING.md,
        alignItems: 'center',
        borderRadius: RADIUS.md,
    },
    confirmText: {
        color: COLORS.text.inverse,
        fontSize: 12,
        fontWeight: '900',
        letterSpacing: 2,
    },
});
