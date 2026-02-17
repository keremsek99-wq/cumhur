// ─── Cumhur v2 — Mektuplar ──────────────
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS } from '../components/theme';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n';
import ActionPointsBar from '../components/ActionPointsBar';
import ActionToast from '../components/ActionToast';

export default function LettersScreen() {
    const { t } = useTranslation();
    const { gameState, replyToLetter, markLetterRead, canDoAction } = useGameStore();
    if (!gameState) return null;
    const l = gameState.letters;
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const replyCheck = canDoAction('replyToLetter');

    const getTypeColor = (type: string) => {
        switch (type) {
            case 'threat': return COLORS.metric.red;
            case 'trade_offer': return COLORS.metric.green;
            case 'alliance': return '#60a5fa';
            case 'warning': return COLORS.metric.yellow;
            case 'sanction': return COLORS.metric.red;
            case 'congratulation': return COLORS.accent.gold;
            default: return COLORS.text.muted;
        }
    };

    const getTypeLabel = (type: string) => {
        switch (type) {
            case 'threat': return 'TEHDİT';
            case 'trade_offer': return 'TİCARET';
            case 'alliance': return 'İTTİFAK';
            case 'warning': return 'UYARI';
            case 'sanction': return 'YAPTIRIM';
            case 'congratulation': return 'TEBRİK';
            case 'request': return 'TALEP';
            default: return 'MEKTUP';
        }
    };

    const handleExpand = (letterId: string) => {
        if (expandedId === letterId) {
            setExpandedId(null);
        } else {
            setExpandedId(letterId);
            markLetterRead(letterId);
        }
    };

    return (
        <LinearGradient colors={[COLORS.gradient.primaryStart, COLORS.bg.primary]} style={{ flex: 1 }}>
            <SafeAreaView style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                    <Text style={styles.pageTitle}>📬 {t.letters.title}</Text>
                    <ActionPointsBar />
                    <Text style={styles.subtitle}>{l.unreadCount} {t.letters.unread}</Text>

                    {l.inbox.length === 0 && (
                        <View style={styles.emptyState}>
                            <Text style={styles.emptyEmoji}>📭</Text>
                            <Text style={styles.emptyText}>{t.letters.noLetters}</Text>
                        </View>
                    )}

                    {l.inbox.map(letter => {
                        const isExpanded = expandedId === letter.id;
                        const typeColor = getTypeColor(letter.type);

                        return (
                            <TouchableOpacity
                                key={letter.id}
                                style={[styles.letterCard, !letter.isRead && styles.unreadCard]}
                                onPress={() => handleExpand(letter.id)}
                                activeOpacity={0.8}
                            >
                                {/* Header */}
                                <View style={styles.letterHeader}>
                                    <Text style={styles.letterFlag}>{letter.fromFlag}</Text>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.letterTitle}>{letter.title}</Text>
                                        <Text style={styles.letterFrom}>{letter.fromCountryName} • {letter.year}</Text>
                                    </View>
                                    <View style={[styles.typeBadge, { backgroundColor: typeColor + '15', borderColor: typeColor + '30' }]}>
                                        <Text style={[styles.typeText, { color: typeColor }]}>{getTypeLabel(letter.type)}</Text>
                                    </View>
                                </View>

                                {/* Expanded content */}
                                {isExpanded && (
                                    <View style={styles.letterBody}>
                                        <Text style={styles.letterContent}>{letter.content}</Text>

                                        {!letter.isReplied && (
                                            <View style={styles.letterOptions}>
                                                {letter.options.map(opt => (
                                                    <TouchableOpacity
                                                        key={opt.id}
                                                        style={[styles.optionBtn, !replyCheck.ok && { opacity: 0.35 }]}
                                                        onPress={() => replyToLetter(letter.id, opt.id)}
                                                        disabled={!replyCheck.ok}
                                                    >
                                                        <Text style={styles.optionLabel}>{opt.label}</Text>
                                                        <Text style={styles.optionDesc}>{opt.description}</Text>
                                                    </TouchableOpacity>
                                                ))}
                                            </View>
                                        )}

                                        {letter.isReplied && (
                                            <View style={styles.repliedBadge}>
                                                <Text style={styles.repliedText}>✅ Yanıtlandı</Text>
                                            </View>
                                        )}
                                    </View>
                                )}

                                {!letter.isRead && <View style={styles.unreadDot} />}
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
                <ActionToast />
            </SafeAreaView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    content: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.xl, paddingBottom: SPACING.giant },
    pageTitle: { fontSize: 20, fontWeight: '900', color: COLORS.text.primary, marginBottom: 4, letterSpacing: 1 },
    subtitle: { color: COLORS.text.muted, fontSize: 11, marginBottom: SPACING.lg },
    emptyState: { alignItems: 'center', paddingVertical: SPACING.giant },
    emptyEmoji: { fontSize: 48, marginBottom: SPACING.md },
    emptyText: { color: COLORS.text.muted, fontSize: 14, fontStyle: 'italic' },
    letterCard: { backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: RADIUS.xl, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', padding: SPACING.lg, marginBottom: SPACING.md, position: 'relative' },
    unreadCard: { borderColor: COLORS.accent.gold + '30' },
    letterHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
    letterFlag: { fontSize: 28 },
    letterTitle: { color: COLORS.text.primary, fontSize: 14, fontWeight: '700' },
    letterFrom: { color: COLORS.text.muted, fontSize: 11, marginTop: 2 },
    typeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.sm, borderWidth: 1 },
    typeText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
    unreadDot: { position: 'absolute', top: 12, right: 12, width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.accent.gold },
    letterBody: { marginTop: SPACING.md, paddingTop: SPACING.md, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' },
    letterContent: { color: COLORS.text.secondary, fontSize: 13, lineHeight: 20 },
    letterOptions: { marginTop: SPACING.md, gap: SPACING.sm },
    optionBtn: { backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
    optionLabel: { color: COLORS.text.primary, fontSize: 13, fontWeight: '700' },
    optionDesc: { color: COLORS.text.muted, fontSize: 11, marginTop: 2 },
    repliedBadge: { paddingVertical: SPACING.sm, alignItems: 'center' },
    repliedText: { color: COLORS.metric.green, fontSize: 12, fontWeight: '700' },
});
