// ─────────────────────────────────────────
// Cumhur — Save Slot Modal
// Multi-slot save/load UI with premium gating
// ─────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    ScrollView,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS } from './theme';
import { usePremiumStore } from '../store/premiumStore';
import {
    SaveMeta,
    getAllSlotMetas,
    saveToSlot,
    loadFromSlot,
    deleteSlot,
    getMaxSlots,
} from '../services/saveManager';
import { useGameStore } from '../store/gameStore';

interface SaveSlotModalProps {
    visible: boolean;
    onClose: () => void;
    mode: 'save' | 'load';
    onLoad?: (slotId: number) => void;
}

export default function SaveSlotModal({ visible, onClose, mode, onLoad }: SaveSlotModalProps) {
    const hasPremiumSlots = usePremiumStore(s => s.extraSaveSlotsUnlocked);
    const gameState = useGameStore(s => s.gameState);
    const [slots, setSlots] = useState<(SaveMeta | null)[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState<number | null>(null);

    const maxSlots = getMaxSlots(hasPremiumSlots);

    useEffect(() => {
        if (visible) {
            loadSlots();
        }
    }, [visible]);

    const loadSlots = async () => {
        setLoading(true);
        const metas = await getAllSlotMetas(hasPremiumSlots);
        setSlots(metas);
        setLoading(false);
    };

    const handleSave = async (slotId: number) => {
        if (!gameState) return;

        if (slots[slotId]) {
            Alert.alert(
                'Üzerine Yaz',
                'Bu slottaki kayıt silinecek. Emin misiniz?',
                [
                    { text: 'İptal', style: 'cancel' },
                    {
                        text: 'Üzerine Yaz',
                        style: 'destructive',
                        onPress: async () => {
                            setSaving(slotId);
                            await saveToSlot(slotId, gameState);
                            await loadSlots();
                            setSaving(null);
                        },
                    },
                ],
            );
        } else {
            setSaving(slotId);
            await saveToSlot(slotId, gameState);
            await loadSlots();
            setSaving(null);
        }
    };

    const handleLoad = async (slotId: number) => {
        if (!slots[slotId]) return;
        onLoad?.(slotId);
        onClose();
    };

    const handleDelete = (slotId: number) => {
        if (!slots[slotId]) return;
        Alert.alert(
            'Kayıt Sil',
            'Bu kayıt kalıcı olarak silinecek. Emin misiniz?',
            [
                { text: 'İptal', style: 'cancel' },
                {
                    text: 'Sil',
                    style: 'destructive',
                    onPress: async () => {
                        await deleteSlot(slotId);
                        await loadSlots();
                    },
                },
            ],
        );
    };

    const formatDate = (ts: number) => {
        const d = new Date(ts);
        return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={styles.overlay}>
                <View style={styles.container}>
                    {/* Header */}
                    <LinearGradient
                        colors={[COLORS.gradient.primaryStart, COLORS.gradient.primaryEnd]}
                        style={styles.header}
                    >
                        <Text style={styles.headerIcon}>{mode === 'save' ? '💾' : '📂'}</Text>
                        <Text style={styles.headerTitle}>
                            {mode === 'save' ? 'Oyunu Kaydet' : 'Kayıt Yükle'}
                        </Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Text style={styles.closeBtnText}>✕</Text>
                        </TouchableOpacity>
                    </LinearGradient>

                    {/* Slot List */}
                    <ScrollView style={styles.slotList} contentContainerStyle={styles.slotContent}>
                        {loading ? (
                            <ActivityIndicator color={COLORS.accent.gold} style={{ marginTop: 40 }} />
                        ) : (
                            <>
                                {Array.from({ length: maxSlots }).map((_, idx) => {
                                    const meta = slots[idx];
                                    const isAutoSave = idx === 0;
                                    const isSaving = saving === idx;

                                    return (
                                        <TouchableOpacity
                                            key={idx}
                                            style={[
                                                styles.slotCard,
                                                meta && styles.slotCardFilled,
                                            ]}
                                            onPress={() => mode === 'save' ? handleSave(idx) : handleLoad(idx)}
                                            disabled={mode === 'load' && !meta}
                                            activeOpacity={0.7}
                                        >
                                            <View style={styles.slotHeader}>
                                                <Text style={styles.slotIcon}>
                                                    {isAutoSave ? '🔄' : `📁`}
                                                </Text>
                                                <View style={{ flex: 1 }}>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                                        <Text style={styles.slotTitle}>
                                                            {isAutoSave ? 'Otomatik Kayıt' : `Slot ${idx}`}
                                                        </Text>
                                                        {isAutoSave && (
                                                            <View style={styles.autoBadge}>
                                                                <Text style={styles.autoText}>OTO</Text>
                                                            </View>
                                                        )}
                                                    </View>

                                                    {meta ? (
                                                        <View style={styles.slotMeta}>
                                                            <Text style={styles.slotMetaText}>
                                                                🏛️ {meta.playerName} — {meta.year} yılı
                                                            </Text>
                                                            <Text style={styles.slotMetaText}>
                                                                👥 Destek: %{Math.round(meta.support)} · {meta.yearsInPower} yıl iktidarda
                                                            </Text>
                                                            <Text style={styles.slotDate}>
                                                                {formatDate(meta.timestamp)}
                                                            </Text>
                                                        </View>
                                                    ) : (
                                                        <Text style={styles.slotEmpty}>Boş slot</Text>
                                                    )}
                                                </View>

                                                {/* Actions */}
                                                <View style={styles.slotActions}>
                                                    {isSaving ? (
                                                        <ActivityIndicator color={COLORS.accent.gold} size="small" />
                                                    ) : mode === 'save' ? (
                                                        <Text style={styles.actionIcon}>💾</Text>
                                                    ) : meta ? (
                                                        <Text style={styles.actionIcon}>▶️</Text>
                                                    ) : (
                                                        <Text style={[styles.actionIcon, { opacity: 0.2 }]}>—</Text>
                                                    )}
                                                </View>
                                            </View>

                                            {/* Delete button for filled non-auto slots */}
                                            {meta && !isAutoSave && (
                                                <TouchableOpacity
                                                    style={styles.deleteBtn}
                                                    onPress={(e) => { e.stopPropagation; handleDelete(idx); }}
                                                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                                >
                                                    <Text style={styles.deleteText}>🗑️ Sil</Text>
                                                </TouchableOpacity>
                                            )}
                                        </TouchableOpacity>
                                    );
                                })}

                                {/* Premium upsell */}
                                {!hasPremiumSlots && (
                                    <View style={styles.upsell}>
                                        <Text style={styles.upsellIcon}>💎</Text>
                                        <Text style={styles.upsellText}>
                                            Premium ile 5 ek kayıt slotu açılır
                                        </Text>
                                    </View>
                                )}
                            </>
                        )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.85)',
        justifyContent: 'flex-end',
    },
    container: {
        backgroundColor: COLORS.bg.primary,
        borderTopLeftRadius: RADIUS.xxl,
        borderTopRightRadius: RADIUS.xxl,
        maxHeight: '80%',
        overflow: 'hidden',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: SPACING.xl,
        paddingVertical: SPACING.lg,
        gap: SPACING.sm,
    },
    headerIcon: { fontSize: 22 },
    headerTitle: {
        flex: 1,
        color: COLORS.text.primary,
        fontSize: 18,
        fontWeight: '900',
        letterSpacing: 1,
    },
    closeBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    closeBtnText: {
        color: COLORS.text.muted,
        fontSize: 16,
        fontWeight: '800',
    },
    slotList: { flex: 1 },
    slotContent: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: 40 },
    slotCard: {
        backgroundColor: COLORS.bg.card,
        borderRadius: RADIUS.lg,
        padding: SPACING.lg,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
    },
    slotCardFilled: {
        borderColor: COLORS.accent.gold + '30',
        backgroundColor: COLORS.bg.cardElevated,
    },
    slotHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: SPACING.md,
    },
    slotIcon: { fontSize: 24, marginTop: 2 },
    slotTitle: {
        color: COLORS.text.primary,
        fontSize: 14,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    autoBadge: {
        backgroundColor: COLORS.accent.blue + '25',
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: RADIUS.sm,
        borderWidth: 1,
        borderColor: COLORS.accent.blue + '40',
    },
    autoText: {
        color: COLORS.accent.blue,
        fontSize: 8,
        fontWeight: '900',
        letterSpacing: 1,
    },
    slotMeta: { gap: 2, marginTop: 4 },
    slotMetaText: {
        color: COLORS.text.secondary,
        fontSize: 11,
        fontWeight: '600',
    },
    slotDate: {
        color: COLORS.text.muted,
        fontSize: 10,
        fontWeight: '600',
        marginTop: 2,
    },
    slotEmpty: {
        color: COLORS.text.muted,
        fontSize: 12,
        fontWeight: '600',
        fontStyle: 'italic',
        marginTop: 4,
    },
    slotActions: {
        paddingLeft: SPACING.sm,
    },
    actionIcon: { fontSize: 18 },
    deleteBtn: {
        alignSelf: 'flex-end',
        marginTop: SPACING.sm,
        paddingHorizontal: SPACING.sm,
        paddingVertical: 2,
    },
    deleteText: {
        color: COLORS.metric.red,
        fontSize: 11,
        fontWeight: '700',
    },
    upsell: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.sm,
        backgroundColor: COLORS.accent.gold + '0A',
        padding: SPACING.md,
        borderRadius: RADIUS.md,
        borderWidth: 1,
        borderColor: COLORS.accent.gold + '20',
        marginTop: SPACING.sm,
    },
    upsellIcon: { fontSize: 18 },
    upsellText: {
        color: COLORS.accent.gold,
        fontSize: 12,
        fontWeight: '700',
    },
});
