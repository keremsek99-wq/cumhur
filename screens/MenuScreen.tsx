// ─────────────────────────────────────────
// Cumhur v2 — OnboardingScreen (Türkçe)
// 5 adımlık sinematik giriş
// ─────────────────────────────────────────

import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TextInput,
    ScrollView,
    SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS } from '../components/theme';
import { Difficulty } from '../engine/types';
import { useTranslation } from '../i18n';
import { usePremiumStore } from '../store/premiumStore';

interface OnboardingProps {
    onComplete: (config: {
        difficulty: Difficulty;
        playerName: string;
        partyId: string;
        advisorIds: string[];
    }) => void;
}

export default function OnboardingScreen({ onComplete }: OnboardingProps) {
    const { t } = useTranslation();
    const [step, setStep] = useState(0);
    const [playerName, setPlayerName] = useState('');
    const [selectedParty, setSelectedParty] = useState<string | null>(null);
    const [selectedAdvisors, setSelectedAdvisors] = useState<string[]>([]);
    const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>(Difficulty.Normal);

    const PARTIES = [
        { id: 'reform', icon: '⚖️', ...t.parties.reform, color: COLORS.accent.blue },
        { id: 'populist', icon: '✊', ...t.parties.populist, color: COLORS.severity[3] },
        { id: 'nationalist', icon: '🇹🇷', ...t.parties.nationalist, color: COLORS.accent.red },
        { id: 'pragmatist', icon: '🏛️', ...t.parties.pragmatist, color: COLORS.accent.purple },
    ];

    const ADVISORS = Object.entries(t.advisors).map(([id, data]) => ({
        id,
        icon: id === 'economist' ? '📊' : id === 'general' ? '⚔️' : id === 'diplomat' ? '🌍' :
            id === 'spymaster' ? '🕵️' : id === 'media' ? '📺' : '🔧',
        ...data,
    }));

    const DIFFICULTIES = [
        { id: Difficulty.Easy, icon: '🕊️', color: COLORS.metric.green, ...t.difficulty.easy },
        { id: Difficulty.Normal, icon: '⚖️', color: COLORS.accent.blue, ...t.difficulty.normal },
        { id: Difficulty.Hard, icon: '💀', color: COLORS.accent.red, ...t.difficulty.hard },
    ];

    const allAdvisorsUnlocked = usePremiumStore(s => s.allAdvisorsUnlocked);
    const maxAdvisors = allAdvisorsUnlocked ? ADVISORS.length : 3;

    const toggleAdvisor = (id: string) => {
        if (selectedAdvisors.includes(id)) {
            setSelectedAdvisors(prev => prev.filter(a => a !== id));
        } else if (selectedAdvisors.length < maxAdvisors) {
            setSelectedAdvisors(prev => [...prev, id]);
        }
    };

    const handleComplete = () => {
        onComplete({
            difficulty: selectedDifficulty,
            playerName: playerName || 'Cumhurbaşkanı',
            partyId: selectedParty || 'pragmatist',
            advisorIds: selectedAdvisors,
        });
    };

    // ── Step 0: Title ────────────────────
    if (step === 0) {
        return (
            <LinearGradient colors={[COLORS.gradient.primaryStart, COLORS.bg.primary, COLORS.bg.primary]} style={styles.gradient}>
                <SafeAreaView style={styles.safeArea}>
                    <View style={styles.titleContainer}>
                        <Text style={styles.emblem}>🏛️</Text>
                        <Text style={styles.titleText}>{t.app.title}</Text>
                        <View style={styles.titleLine} />
                        <Text style={styles.subtitleText}>{t.app.subtitle}</Text>
                        <Text style={styles.narrativeText}>{t.onboarding.welcome}</Text>

                        <TouchableOpacity style={styles.beginButton} onPress={() => setStep(1)}>
                            <LinearGradient
                                colors={[COLORS.gradient.goldStart, COLORS.gradient.goldEnd]}
                                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                                style={styles.gradientBtn}
                            >
                                <Text style={styles.beginText}>{t.onboarding.begin}</Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                </SafeAreaView>
            </LinearGradient>
        );
    }

    // ── Step 1: İsim ─────────────────────
    if (step === 1) {
        return (
            <LinearGradient colors={[COLORS.gradient.primaryStart, COLORS.bg.primary]} style={styles.gradient}>
                <SafeAreaView style={styles.safeArea}>
                    <ScrollView contentContainerStyle={styles.stepContent}>
                        <Text style={styles.stepNumber}>1/4</Text>
                        <Text style={styles.stepTitle}>{t.onboarding.nameTitle}</Text>
                        <Text style={styles.stepSubtitle}>{t.onboarding.nameSubtitle}</Text>

                        <View style={styles.inputWrap}>
                            <TextInput
                                style={styles.textInput}
                                value={playerName}
                                onChangeText={setPlayerName}
                                placeholder={t.onboarding.nameInput}
                                placeholderTextColor={COLORS.text.muted}
                                maxLength={20}
                                autoFocus
                            />
                        </View>

                        <Text style={styles.namePreview}>
                            {t.onboarding.nameHint(playerName)}
                        </Text>

                        <TouchableOpacity
                            style={[styles.nextBtn, !playerName && styles.nextBtnDisabled]}
                            onPress={() => playerName && setStep(2)}
                        >
                            <Text style={styles.nextText}>{t.onboarding.continue}</Text>
                        </TouchableOpacity>
                    </ScrollView>
                </SafeAreaView>
            </LinearGradient>
        );
    }

    // ── Step 2: Parti ────────────────────
    if (step === 2) {
        return (
            <LinearGradient colors={[COLORS.gradient.primaryStart, COLORS.bg.primary]} style={styles.gradient}>
                <SafeAreaView style={styles.safeArea}>
                    <ScrollView contentContainerStyle={styles.stepContent}>
                        <Text style={styles.stepNumber}>2/4</Text>
                        <Text style={styles.stepTitle}>{t.onboarding.partyTitle}</Text>
                        <Text style={styles.stepSubtitle}>{t.onboarding.partySubtitle}</Text>

                        {PARTIES.map(party => (
                            <TouchableOpacity
                                key={party.id}
                                style={[
                                    styles.selectionCard,
                                    selectedParty === party.id && { borderColor: party.color, borderWidth: 2 },
                                ]}
                                onPress={() => setSelectedParty(party.id)}
                            >
                                <View style={styles.cardHeader}>
                                    <Text style={styles.cardIcon}>{party.icon}</Text>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.cardTitle}>{party.name}</Text>
                                        <Text style={styles.cardDesc}>{party.description}</Text>
                                    </View>
                                </View>
                                <View style={[styles.bonusBadge, { backgroundColor: party.color + '20' }]}>
                                    <Text style={[styles.bonusText, { color: party.color }]}>{party.bonus}</Text>
                                </View>
                            </TouchableOpacity>
                        ))}

                        <TouchableOpacity
                            style={[styles.nextBtn, !selectedParty && styles.nextBtnDisabled]}
                            onPress={() => selectedParty && setStep(3)}
                        >
                            <Text style={styles.nextText}>{t.onboarding.continue}</Text>
                        </TouchableOpacity>
                    </ScrollView>
                </SafeAreaView>
            </LinearGradient>
        );
    }

    // ── Step 3: Kabine ───────────────────
    if (step === 3) {
        return (
            <LinearGradient colors={[COLORS.gradient.primaryStart, COLORS.bg.primary]} style={styles.gradient}>
                <SafeAreaView style={styles.safeArea}>
                    <ScrollView contentContainerStyle={styles.stepContent}>
                        <Text style={styles.stepNumber}>3/4</Text>
                        <Text style={styles.stepTitle}>{t.onboarding.cabinetTitle}</Text>
                        <Text style={styles.stepSubtitle}>{t.onboarding.cabinetSubtitle}</Text>
                        <Text style={styles.counterText}>{t.onboarding.cabinetCount(selectedAdvisors.length)}</Text>
                        {allAdvisorsUnlocked && (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', backgroundColor: COLORS.accent.gold + '15', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: COLORS.accent.gold + '30' }}>
                                <Text style={{ fontSize: 12 }}>💎</Text>
                                <Text style={{ fontSize: 11, fontWeight: '800', color: COLORS.accent.gold, letterSpacing: 0.5 }}>PREMİUM — Tüm danışmanları seçebilirsiniz</Text>
                            </View>
                        )}

                        {ADVISORS.map(adv => {
                            const isSelected = selectedAdvisors.includes(adv.id);
                            return (
                                <TouchableOpacity
                                    key={adv.id}
                                    style={[
                                        styles.selectionCard,
                                        isSelected && { borderColor: COLORS.accent.gold, borderWidth: 2 },
                                    ]}
                                    onPress={() => toggleAdvisor(adv.id)}
                                >
                                    <View style={styles.cardHeader}>
                                        <Text style={styles.cardIcon}>{adv.icon}</Text>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.cardTitle}>{adv.name}</Text>
                                            <Text style={styles.roleText}>{adv.role}</Text>
                                            <Text style={styles.cardDesc}>{adv.desc}</Text>
                                        </View>
                                    </View>
                                    <View style={[styles.bonusBadge, { backgroundColor: COLORS.accent.gold + '15' }]}>
                                        <Text style={[styles.bonusText, { color: COLORS.accent.gold }]}>{adv.bonus}</Text>
                                    </View>
                                </TouchableOpacity>
                            );
                        })}

                        <View style={styles.rowButtons}>
                            <TouchableOpacity style={styles.skipBtn} onPress={() => setStep(4)}>
                                <Text style={styles.skipText}>{t.onboarding.skip}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.nextBtn} onPress={() => setStep(4)}>
                                <Text style={styles.nextText}>{t.onboarding.continue}</Text>
                            </TouchableOpacity>
                        </View>
                    </ScrollView>
                </SafeAreaView>
            </LinearGradient>
        );
    }

    // ── Step 4: Zorluk + Özet + Yemin ────
    return (
        <LinearGradient colors={[COLORS.gradient.primaryStart, COLORS.bg.primary]} style={styles.gradient}>
            <SafeAreaView style={styles.safeArea}>
                <ScrollView contentContainerStyle={styles.stepContent}>
                    <Text style={styles.stepNumber}>4/4</Text>
                    <Text style={styles.stepTitle}>{t.onboarding.difficultyTitle}</Text>
                    <Text style={styles.stepSubtitle}>{t.onboarding.difficultySubtitle}</Text>

                    {DIFFICULTIES.map(diff => (
                        <TouchableOpacity
                            key={diff.id}
                            style={[
                                styles.selectionCard,
                                selectedDifficulty === diff.id && { borderColor: diff.color, borderWidth: 2 },
                            ]}
                            onPress={() => setSelectedDifficulty(diff.id)}
                        >
                            <View style={styles.cardHeader}>
                                <Text style={styles.cardIcon}>{diff.icon}</Text>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.cardTitle}>{diff.label}</Text>
                                    <Text style={styles.cardDesc}>{diff.desc}</Text>
                                </View>
                            </View>
                        </TouchableOpacity>
                    ))}

                    {/* Özet kartı */}
                    <View style={styles.summaryCard}>
                        <Text style={styles.summaryTitle}>{t.onboarding.summaryTitle}</Text>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>{t.onboarding.summaryLeader}</Text>
                            <Text style={styles.summaryValue}>{playerName || 'Cumhurbaşkanı'}</Text>
                        </View>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>{t.onboarding.summaryParty}</Text>
                            <Text style={styles.summaryValue}>
                                {PARTIES.find(p => p.id === selectedParty)?.name || '—'}
                            </Text>
                        </View>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>{t.onboarding.summaryCabinet}</Text>
                            <Text style={styles.summaryValue}>
                                {selectedAdvisors.length > 0
                                    ? selectedAdvisors.map(id => ADVISORS.find(a => a.id === id)?.name).join(', ')
                                    : t.onboarding.noAdvisors}
                            </Text>
                        </View>
                    </View>

                    <TouchableOpacity style={styles.oathButton} onPress={handleComplete}>
                        <LinearGradient
                            colors={[COLORS.gradient.goldStart, COLORS.gradient.goldEnd]}
                            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                            style={styles.gradientBtn}
                        >
                            <Text style={styles.oathText}>{t.onboarding.oath}</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </ScrollView>
            </SafeAreaView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    gradient: { flex: 1 },
    safeArea: { flex: 1 },
    // ── Title Screen ────────
    titleContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: SPACING.xl },
    emblem: { fontSize: 64, marginBottom: SPACING.md },
    titleText: {
        fontSize: 42, fontWeight: '900', color: COLORS.accent.goldLight,
        letterSpacing: 8, textShadowColor: COLORS.accent.gold + '80',
        textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 30,
    },
    titleLine: { width: 120, height: 1, backgroundColor: COLORS.accent.gold + '40', marginVertical: SPACING.lg },
    subtitleText: { fontSize: 14, color: COLORS.text.secondary, letterSpacing: 4, fontWeight: '700' },
    narrativeText: { fontSize: 13, color: COLORS.text.muted, textAlign: 'center', marginTop: SPACING.xxl, lineHeight: 22, fontStyle: 'italic' },
    beginButton: { marginTop: SPACING.giant, borderRadius: RADIUS.md, overflow: 'hidden', width: '80%' },
    gradientBtn: { paddingVertical: SPACING.lg, alignItems: 'center', borderRadius: RADIUS.md },
    beginText: { color: COLORS.text.inverse, fontSize: 15, fontWeight: '900', letterSpacing: 3 },
    // ── Step Screens ────────
    stepContent: { paddingHorizontal: SPACING.xl, paddingTop: SPACING.xxl, paddingBottom: SPACING.giant },
    stepNumber: { color: COLORS.accent.gold, fontSize: 12, fontWeight: '800', letterSpacing: 2, marginBottom: SPACING.sm },
    stepTitle: { fontSize: 28, fontWeight: '900', color: COLORS.text.primary, marginBottom: SPACING.sm },
    stepSubtitle: { fontSize: 13, color: COLORS.text.muted, lineHeight: 20, marginBottom: SPACING.xl },
    // ── Name Input ──────────
    inputWrap: { backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: RADIUS.lg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', marginBottom: SPACING.lg },
    textInput: { color: COLORS.text.primary, fontSize: 18, fontWeight: '700', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.lg, textAlign: 'center' },
    namePreview: { color: COLORS.accent.gold, textAlign: 'center', fontSize: 16, fontWeight: '700', marginBottom: SPACING.xl },
    // ── Selection Cards ─────
    selectionCard: {
        backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: RADIUS.lg,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
        padding: SPACING.lg, marginBottom: SPACING.md,
    },
    cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.md },
    cardIcon: { fontSize: 28 },
    cardTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text.primary, marginBottom: 2 },
    roleText: { fontSize: 11, color: COLORS.accent.gold, fontWeight: '700', letterSpacing: 0.5, marginBottom: 4 },
    cardDesc: { fontSize: 12, color: COLORS.text.muted, lineHeight: 18 },
    bonusBadge: { marginTop: SPACING.sm, paddingHorizontal: SPACING.md, paddingVertical: 4, borderRadius: RADIUS.sm, alignSelf: 'flex-start' },
    bonusText: { fontSize: 11, fontWeight: '700' },
    counterText: { color: COLORS.accent.gold, fontSize: 13, fontWeight: '700', marginBottom: SPACING.md },
    // ── Buttons ─────────────
    nextBtn: { backgroundColor: COLORS.accent.gold, paddingVertical: SPACING.md, borderRadius: RADIUS.md, alignItems: 'center', marginTop: SPACING.lg, flex: 1 },
    nextBtnDisabled: { opacity: 0.3 },
    nextText: { color: COLORS.text.inverse, fontSize: 14, fontWeight: '800', letterSpacing: 1 },
    skipBtn: { paddingVertical: SPACING.md, alignItems: 'center', marginRight: SPACING.md },
    skipText: { color: COLORS.text.muted, fontSize: 11, fontWeight: '600' },
    rowButtons: { flexDirection: 'row', alignItems: 'center', marginTop: SPACING.lg },
    // ── Summary ─────────────
    summaryCard: {
        backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: RADIUS.lg,
        borderWidth: 1, borderColor: COLORS.accent.gold + '30',
        padding: SPACING.lg, marginTop: SPACING.xl,
    },
    summaryTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text.primary, marginBottom: SPACING.md, letterSpacing: 1 },
    summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: SPACING.sm, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)' },
    summaryLabel: { fontSize: 12, color: COLORS.text.muted, fontWeight: '600' },
    summaryValue: { fontSize: 12, color: COLORS.text.primary, fontWeight: '700', maxWidth: '60%', textAlign: 'right' },
    // ── Oath ────────────────
    oathButton: { marginTop: SPACING.xl, borderRadius: RADIUS.md, overflow: 'hidden' },
    oathText: { color: COLORS.text.inverse, fontSize: 16, fontWeight: '900', letterSpacing: 3 },
});
