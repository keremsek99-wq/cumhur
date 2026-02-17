// ─────────────────────────────────────────
// Cumhur — Settings Screen (Ayarlar)
// Sound, haptics, language toggles
// ─────────────────────────────────────────

import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    SafeAreaView,
    Switch,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, RADIUS } from '../components/theme';
import { isMuted, toggleMute } from '../services/soundManager';
import { isHapticsEnabled, setHapticsEnabled } from '../services/hapticManager';
import { useTranslation, setLanguage, getLanguage } from '../i18n';

export default function SettingsScreen() {
    const { t } = useTranslation();
    const [soundEnabled, setSoundEnabled] = useState(!isMuted());
    const [hapticsOn, setHapticsOn] = useState(isHapticsEnabled());
    const [currentLang, setCurrentLang] = useState(getLanguage());

    const handleSoundToggle = (val: boolean) => {
        setSoundEnabled(val);
        toggleMute();
    };

    const handleHapticsToggle = (val: boolean) => {
        setHapticsOn(val);
        setHapticsEnabled(val);
    };

    const handleLanguageChange = (lang: 'tr' | 'en') => {
        setCurrentLang(lang);
        setLanguage(lang);
    };

    return (
        <LinearGradient
            colors={[COLORS.gradient.primaryStart, COLORS.bg.primary, COLORS.bg.primary]}
            style={styles.gradient}
        >
            <SafeAreaView style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.content}>
                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={styles.headerIcon}>⚙️</Text>
                        <Text style={styles.headerTitle}>Ayarlar</Text>
                    </View>

                    {/* ── Ses & Titreşim ─── */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>🔊 Ses & Titreşim</Text>

                        <View style={styles.settingRow}>
                            <View style={styles.settingInfo}>
                                <Text style={styles.settingLabel}>Ses Efektleri</Text>
                                <Text style={styles.settingDesc}>Karar, tur geçişi ve uyarı sesleri</Text>
                            </View>
                            <Switch
                                value={soundEnabled}
                                onValueChange={handleSoundToggle}
                                trackColor={{ false: 'rgba(255,255,255,0.1)', true: COLORS.accent.gold + '40' }}
                                thumbColor={soundEnabled ? COLORS.accent.gold : COLORS.text.muted}
                            />
                        </View>

                        <View style={styles.divider} />

                        <View style={styles.settingRow}>
                            <View style={styles.settingInfo}>
                                <Text style={styles.settingLabel}>Titreşim (Haptic)</Text>
                                <Text style={styles.settingDesc}>Kararlar ve kritik olaylarda titreşim</Text>
                            </View>
                            <Switch
                                value={hapticsOn}
                                onValueChange={handleHapticsToggle}
                                trackColor={{ false: 'rgba(255,255,255,0.1)', true: COLORS.accent.gold + '40' }}
                                thumbColor={hapticsOn ? COLORS.accent.gold : COLORS.text.muted}
                            />
                        </View>
                    </View>

                    {/* ── Dil ─── */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>🌍 Dil / Language</Text>

                        <View style={styles.langRow}>
                            <TouchableOpacity
                                style={[styles.langBtn, currentLang === 'tr' && styles.langBtnActive]}
                                onPress={() => handleLanguageChange('tr')}
                                activeOpacity={0.7}
                            >
                                <Text style={styles.langFlag}>🇹🇷</Text>
                                <Text style={[styles.langText, currentLang === 'tr' && styles.langTextActive]}>
                                    Türkçe
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.langBtn, currentLang === 'en' && styles.langBtnActive]}
                                onPress={() => handleLanguageChange('en')}
                                activeOpacity={0.7}
                            >
                                <Text style={styles.langFlag}>🇬🇧</Text>
                                <Text style={[styles.langText, currentLang === 'en' && styles.langTextActive]}>
                                    English
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* ── Premium ─── */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>💎 Premium</Text>

                        <TouchableOpacity
                            style={styles.restoreBtn}
                            onPress={async () => {
                                try {
                                    const { restorePurchases } = await import('../services/iapService');
                                    const { usePremiumStore } = await import('../store/premiumStore');
                                    const restored = await restorePurchases();
                                    if (restored.length > 0) {
                                        usePremiumStore.getState().restoreProducts(restored);
                                    }
                                } catch (e) {
                                    console.warn('[Settings] Restore failed:', e);
                                }
                            }}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.restoreBtnText}>🔄 Satın Alımları Geri Yükle</Text>
                            <Text style={styles.settingDesc}>Daha önce yaptığınız satın alımları geri yükleyin</Text>
                        </TouchableOpacity>
                    </View>

                    {/* ── Hakkında ─── */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>ℹ️ Hakkında</Text>

                        <View style={styles.aboutRow}>
                            <Text style={styles.aboutLabel}>Versiyon</Text>
                            <Text style={styles.aboutValue}>1.0.0 (MVP)</Text>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.aboutRow}>
                            <Text style={styles.aboutLabel}>Motor</Text>
                            <Text style={styles.aboutValue}>Cumhur Engine v2</Text>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.aboutRow}>
                            <Text style={styles.aboutLabel}>Platform</Text>
                            <Text style={styles.aboutValue}>React Native (Expo)</Text>
                        </View>
                    </View>

                    {/* Credits */}
                    <View style={styles.credits}>
                        <Text style={styles.creditsText}>🏛️ Cumhur — Politik Strateji Simülasyonu</Text>
                        <Text style={styles.creditsSubtext}>Her kararın bir bedeli var.</Text>
                    </View>
                </ScrollView>
            </SafeAreaView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    gradient: { flex: 1 },
    content: { padding: SPACING.xl, paddingTop: SPACING.giant },

    // Header
    header: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.xl },
    headerIcon: { fontSize: 28 },
    headerTitle: { fontSize: 24, fontWeight: '900', color: COLORS.text.primary, letterSpacing: 1 },

    // Section
    section: {
        backgroundColor: COLORS.bg.secondary,
        borderRadius: RADIUS.xl,
        padding: SPACING.lg,
        marginBottom: SPACING.lg,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.05)',
    },
    sectionTitle: {
        fontSize: 14, fontWeight: '800', color: COLORS.accent.gold,
        letterSpacing: 1, marginBottom: SPACING.md,
    },

    // Setting Row
    settingRow: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', paddingVertical: SPACING.sm,
    },
    settingInfo: { flex: 1, marginRight: SPACING.md },
    settingLabel: { fontSize: 15, fontWeight: '700', color: COLORS.text.primary },
    settingDesc: { fontSize: 11, color: COLORS.text.muted, marginTop: 2 },

    // Divider
    divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginVertical: SPACING.sm },

    // Language
    langRow: { flexDirection: 'row', gap: SPACING.md },
    langBtn: {
        flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: SPACING.md, borderRadius: RADIUS.lg,
        backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)', gap: SPACING.sm,
    },
    langBtnActive: {
        backgroundColor: COLORS.accent.gold + '15',
        borderColor: COLORS.accent.gold + '40',
    },
    langFlag: { fontSize: 20 },
    langText: { fontSize: 14, fontWeight: '700', color: COLORS.text.muted },
    langTextActive: { color: COLORS.accent.gold },

    // Restore button
    restoreBtn: {
        paddingVertical: SPACING.md,
        borderRadius: RADIUS.lg,
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderWidth: 1,
        borderColor: COLORS.accent.gold + '20',
        alignItems: 'center',
    },
    restoreBtnText: {
        fontSize: 14, fontWeight: '700', color: COLORS.accent.gold,
        letterSpacing: 0.5, marginBottom: 4,
    },

    // About
    aboutRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: SPACING.sm },
    aboutLabel: { fontSize: 13, color: COLORS.text.secondary, fontWeight: '600' },
    aboutValue: { fontSize: 13, color: COLORS.text.primary, fontWeight: '700' },

    // Credits
    credits: { alignItems: 'center', marginTop: SPACING.xl, paddingVertical: SPACING.lg },
    creditsText: { fontSize: 13, color: COLORS.text.muted, fontWeight: '700', letterSpacing: 0.5 },
    creditsSubtext: { fontSize: 11, color: COLORS.text.muted, fontStyle: 'italic', marginTop: 4 },
});
