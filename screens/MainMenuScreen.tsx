// ─────────────────────────────────────────
// Cumhur v4 — Premium iOS Game Main Menu
// ─────────────────────────────────────────
// Ana Menü → Yeni Oyun / Devam Et / Geçmiş Oyunlar / Liderlik Tablosu / Ayarlar

import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    SafeAreaView,
    Animated,
    Switch,
    Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, SPACING, RADIUS } from '../components/theme';
import { useTranslation, getTranslations } from '../i18n';
import SaveSlotModal from '../components/SaveSlotModal';
import { loadFromSlot } from '../services/saveManager';

// ── Types ───────────────────────────────────
interface SavedGame {
    id: string;
    playerName: string;
    partyId: string;
    difficulty: string;
    year: number;
    yearsInPower: number;
    termNumber: number;
    economyScore: number;
    publicSupport: number;
    endingType?: string;
    endingReason?: string;
    finalScore?: number;
    timestamp: number;
    isGameOver: boolean;
}

interface LeaderboardEntry {
    id: string;
    playerName: string;
    score: number;
    grade: string;
    endingType: string;
    yearsInPower: number;
    difficulty: string;
    timestamp: number;
}

interface GameSettings {
    soundEnabled: boolean;
    musicEnabled: boolean;
    vibrationEnabled: boolean;
    autoSaveEnabled: boolean;
    language: 'tr' | 'en';
    animationSpeed: 'slow' | 'normal' | 'fast';
}

type MenuSubScreen = 'main' | 'pastGames' | 'leaderboard' | 'settings' | 'credits';

const STORAGE_KEYS = {
    SAVED_GAMES: '@cumhur_saved_games',
    LEADERBOARD: '@cumhur_leaderboard',
    SETTINGS: '@cumhur_settings',
};

const DEFAULT_SETTINGS: GameSettings = {
    soundEnabled: true,
    musicEnabled: true,
    vibrationEnabled: true,
    autoSaveEnabled: true,
    language: 'tr',
    animationSpeed: 'normal',
};

// ── Helper: Grade ─────────────────
function getGrade(score: number) {
    if (score >= 90) return { grade: 'S', color: COLORS.accent.goldLight, emoji: '👑' };
    if (score >= 75) return { grade: 'A', color: COLORS.metric.green, emoji: '🏆' };
    if (score >= 60) return { grade: 'B', color: COLORS.accent.blue, emoji: '⭐' };
    if (score >= 45) return { grade: 'C', color: COLORS.metric.yellow, emoji: '📊' };
    if (score >= 30) return { grade: 'D', color: '#d4740a', emoji: '📉' };
    return { grade: 'F', color: COLORS.metric.red, emoji: '💀' };
}

// ── Helper: Difficulty Label ──────
function getDifficultyLabel(diff: string) {
    switch (diff) {
        case 'easy': return { label: 'Yeni Başlayan', color: COLORS.metric.green, icon: '🕊️' };
        case 'normal': return { label: 'Siyasetçi', color: COLORS.accent.blue, icon: '⚖️' };
        case 'hard': return { label: 'Diktatör', color: COLORS.accent.red, icon: '💀' };
        case 'realist': return { label: 'Realist', color: COLORS.accent.purple, icon: '🔥' };
        default: return { label: diff, color: COLORS.text.muted, icon: '❓' };
    }
}

// ── Helper: Party Label ───────────
function getPartyLabel(partyId: string) {
    const map: Record<string, { name: string; icon: string }> = {
        reform: { name: 'Reform İttifakı', icon: '⚖️' },
        populist: { name: 'Halkın Sesi', icon: '✊' },
        nationalist: { name: 'Türkiye Önce', icon: '🇹🇷' },
        pragmatist: { name: 'İstikrar Bloku', icon: '🏛️' },
    };
    return map[partyId] || { name: partyId, icon: '🏛️' };
}

// ── Helper: Ending Label ──────────
function getEndingLabel(endingType: string) {
    const narrative = getTranslations().endings[endingType] as { emoji: string; title: string } | undefined;
    if (narrative) return { emoji: narrative.emoji, title: narrative.title };
    return { emoji: '❓', title: 'Bilinmeyen' };
}

// ── Helper: Time Ago ──────────────
function timeAgo(timestamp: number): string {
    const diff = Date.now() - timestamp;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Az önce';
    if (mins < 60) return `${mins} dk önce`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} saat önce`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} gün önce`;
    return new Date(timestamp).toLocaleDateString('tr-TR');
}

// ═════════════════════════════════════════════
// COMPONENT
// ═════════════════════════════════════════════

interface MainMenuProps {
    onNewGame: () => void;
    onContinue?: () => void;
    hasSavedGame: boolean;
}

export default function MainMenuScreen({ onNewGame, onContinue, hasSavedGame }: MainMenuProps) {
    const [subScreen, setSubScreen] = useState<MenuSubScreen>('main');
    const [savedGames, setSavedGames] = useState<SavedGame[]>([]);
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
    const [showSlotModal, setShowSlotModal] = useState(false);
    const [slotMode, setSlotMode] = useState<'save' | 'load'>('load');

    // Animations
    const titleAnim = useRef(new Animated.Value(0)).current;
    const menuAnim = useRef(new Animated.Value(0)).current;
    const subAnim = useRef(new Animated.Value(0)).current;
    const pulseAnim = useRef(new Animated.Value(1)).current;

    // ── Load Data ─────────────────
    useEffect(() => {
        loadSavedGames();
        loadLeaderboard();
        loadSettings();
    }, []);

    // ── Title Animation ───────────
    useEffect(() => {
        Animated.sequence([
            Animated.timing(titleAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
            Animated.spring(menuAnim, { toValue: 1, useNativeDriver: true, tension: 30, friction: 8 }),
        ]).start();

        // Pulse continue button
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 1.05, duration: 1500, useNativeDriver: true }),
                Animated.timing(pulseAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
            ])
        ).start();
    }, []);

    // ── Sub screen transition ─────
    useEffect(() => {
        if (subScreen !== 'main') {
            subAnim.setValue(0);
            Animated.spring(subAnim, { toValue: 1, useNativeDriver: true, tension: 40, friction: 8 }).start();
        }
    }, [subScreen]);

    // ── Storage ───────────────────
    const loadSavedGames = async () => {
        try {
            const data = await AsyncStorage.getItem(STORAGE_KEYS.SAVED_GAMES);
            if (data) setSavedGames(JSON.parse(data));
        } catch { /* ignore */ }
    };

    const loadLeaderboard = async () => {
        try {
            const data = await AsyncStorage.getItem(STORAGE_KEYS.LEADERBOARD);
            if (data) setLeaderboard(JSON.parse(data));
        } catch { /* ignore */ }
    };

    const loadSettings = async () => {
        try {
            const data = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
            if (data) setSettings(JSON.parse(data));
        } catch { /* ignore */ }
    };

    const saveSettings = async (newSettings: GameSettings) => {
        setSettings(newSettings);
        try {
            await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(newSettings));
        } catch { /* ignore */ }
    };

    const clearSavedGames = async () => {
        Alert.alert(
            'Kaydedilmiş Oyunları Sil',
            'Tüm kaydedilmiş oyunlar silinecek. Emin misiniz?',
            [
                { text: 'İptal', style: 'cancel' },
                {
                    text: 'Sil', style: 'destructive', onPress: async () => {
                        await AsyncStorage.removeItem(STORAGE_KEYS.SAVED_GAMES);
                        setSavedGames([]);
                    }
                },
            ]
        );
    };

    const clearLeaderboard = async () => {
        Alert.alert(
            'Liderlik Tablosunu Sıfırla',
            'Tüm liderlik tablosu silinecek. Emin misiniz?',
            [
                { text: 'İptal', style: 'cancel' },
                {
                    text: 'Sıfırla', style: 'destructive', onPress: async () => {
                        await AsyncStorage.removeItem(STORAGE_KEYS.LEADERBOARD);
                        setLeaderboard([]);
                    }
                },
            ]
        );
    };

    // ═════════════════════════════════════════
    // MAIN MENU
    // ═════════════════════════════════════════

    if (subScreen === 'main') {
        return (
            <>
                <LinearGradient
                    colors={[COLORS.gradient.primaryStart, COLORS.gradient.primaryMid, COLORS.gradient.primaryEnd, COLORS.bg.primary]}
                    style={styles.gradient}
                >
                    <SafeAreaView style={styles.safeArea}>
                        <View style={styles.mainContainer}>
                            {/* Title */}
                            <Animated.View style={[styles.titleBlock, {
                                opacity: titleAnim,
                                transform: [{
                                    translateY: titleAnim.interpolate({ inputRange: [0, 1], outputRange: [-40, 0] })
                                }],
                            }]}>
                                <Text style={styles.emblem}>🏛️</Text>
                                <Text style={styles.titleText}>CUMHUR</Text>
                                <View style={styles.titleDivider} />
                                <Text style={styles.subtitleText}>İKTİDARIN BEDELİ</Text>
                                <Text style={styles.versionText}>v2.0</Text>
                            </Animated.View>

                            {/* Menu Buttons */}
                            <Animated.View style={[styles.menuBlock, {
                                opacity: menuAnim,
                                transform: [{
                                    translateY: menuAnim.interpolate({ inputRange: [0, 1], outputRange: [60, 0] })
                                }],
                            }]}>
                                {/* New Game — Primary CTA */}
                                <TouchableOpacity onPress={onNewGame} activeOpacity={0.8} style={styles.primaryBtnWrap}>
                                    <LinearGradient
                                        colors={[COLORS.gradient.goldStart, COLORS.gradient.goldEnd]}
                                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                                        style={styles.primaryBtn}
                                    >
                                        <Text style={styles.primaryBtnIcon}>⚜️</Text>
                                        <View>
                                            <Text style={styles.primaryBtnText}>YENİ OYUN</Text>
                                            <Text style={styles.primaryBtnSub}>Yeni bir cumhurbaşkanlığı başlat</Text>
                                        </View>
                                    </LinearGradient>
                                </TouchableOpacity>

                                {/* Continue — if saved game exists */}
                                {hasSavedGame && onContinue && (
                                    <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                                        <TouchableOpacity onPress={onContinue} activeOpacity={0.8} style={styles.continueBtnWrap}>
                                            <LinearGradient
                                                colors={[COLORS.accent.gold + '30', COLORS.accent.gold + '10']}
                                                style={styles.continueBtn}
                                            >
                                                <Text style={styles.continueBtnIcon}>▶️</Text>
                                                <View>
                                                    <Text style={styles.continueBtnText}>DEVAM ET</Text>
                                                    <Text style={styles.continueBtnSub}>Son oyundan devam et</Text>
                                                </View>
                                            </LinearGradient>
                                        </TouchableOpacity>
                                    </Animated.View>
                                )}

                                {/* Secondary menu items */}
                                <View style={styles.menuRow}>
                                    <TouchableOpacity
                                        style={styles.menuCard}
                                        onPress={() => setSubScreen('pastGames')}
                                        activeOpacity={0.7}
                                    >
                                        <Text style={styles.menuCardIcon}>📜</Text>
                                        <Text style={styles.menuCardText}>Geçmiş{'\n'}Oyunlar</Text>
                                        {savedGames.length > 0 && (
                                            <View style={styles.menuBadge}>
                                                <Text style={styles.menuBadgeText}>{savedGames.length}</Text>
                                            </View>
                                        )}
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.menuCard}
                                        onPress={() => setSubScreen('leaderboard')}
                                        activeOpacity={0.7}
                                    >
                                        <Text style={styles.menuCardIcon}>🏆</Text>
                                        <Text style={styles.menuCardText}>Liderlik{'\n'}Tablosu</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.menuCard}
                                        onPress={() => setSubScreen('settings')}
                                        activeOpacity={0.7}
                                    >
                                        <Text style={styles.menuCardIcon}>⚙️</Text>
                                        <Text style={styles.menuCardText}>Ayarlar</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.menuCard}
                                        onPress={() => { setSlotMode('load'); setShowSlotModal(true); }}
                                        activeOpacity={0.7}
                                    >
                                        <Text style={styles.menuCardIcon}>💾</Text>
                                        <Text style={styles.menuCardText}>Kayıtlar</Text>
                                    </TouchableOpacity>
                                </View>

                                {/* Credits */}
                                <TouchableOpacity
                                    style={styles.creditsBtn}
                                    onPress={() => setSubScreen('credits')}
                                    activeOpacity={0.7}
                                >
                                    <Text style={styles.creditsBtnText}>HAKKINDA</Text>
                                </TouchableOpacity>
                            </Animated.View>

                            {/* Bottom tagline */}
                            <Animated.View style={[styles.taglineBlock, { opacity: menuAnim }]}>
                                <Text style={styles.tagline}>Türkiye Cumhurbaşkanlığı Siyasi Simülasyonu</Text>
                            </Animated.View>
                        </View>
                    </SafeAreaView>
                </LinearGradient>

                <SaveSlotModal
                    visible={showSlotModal}
                    onClose={() => setShowSlotModal(false)}
                    mode={slotMode}
                    onLoad={async (slotId) => {
                        const state = await loadFromSlot(slotId);
                        if (state && onContinue) {
                            onContinue();
                        }
                    }}
                />
            </>
        );
    }

    // ═════════════════════════════════════════
    // PAST GAMES SUB-SCREEN
    // ═════════════════════════════════════════

    if (subScreen === 'pastGames') {
        const completedGames = savedGames.filter(g => g.isGameOver).sort((a, b) => b.timestamp - a.timestamp);
        return (
            <LinearGradient colors={[COLORS.gradient.primaryStart, COLORS.bg.primary]} style={styles.gradient}>
                <SafeAreaView style={styles.safeArea}>
                    <Animated.View style={[styles.subContainer, {
                        opacity: subAnim,
                        transform: [{ translateX: subAnim.interpolate({ inputRange: [0, 1], outputRange: [100, 0] }) }],
                    }]}>
                        {/* Header */}
                        <View style={styles.subHeader}>
                            <TouchableOpacity onPress={() => setSubScreen('main')} style={styles.backBtn}>
                                <Text style={styles.backBtnText}>← GERİ</Text>
                            </TouchableOpacity>
                            <Text style={styles.subTitle}>📜 GEÇMİŞ OYUNLAR</Text>
                        </View>

                        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                            {completedGames.length === 0 ? (
                                <View style={styles.emptyState}>
                                    <Text style={styles.emptyEmoji}>🕳️</Text>
                                    <Text style={styles.emptyTitle}>Henüz tamamlanmış oyun yok</Text>
                                    <Text style={styles.emptyDesc}>İlk cumhurbaşkanlık dönemini tamamladığınızda burada görünecek.</Text>
                                </View>
                            ) : (
                                completedGames.map((game, i) => {
                                    const ending = game.endingType ? getEndingLabel(game.endingType) : { emoji: '❓', title: 'Bilinmeyen' };
                                    const diff = getDifficultyLabel(game.difficulty);
                                    const party = getPartyLabel(game.partyId);
                                    const gradeInfo = game.finalScore ? getGrade(game.finalScore) : null;

                                    return (
                                        <View key={game.id} style={styles.pastGameCard}>
                                            {/* Rank badge */}
                                            <View style={styles.rankBadge}>
                                                <Text style={styles.rankText}>#{i + 1}</Text>
                                            </View>

                                            {/* Top row: name + ending */}
                                            <View style={styles.pastGameTop}>
                                                <View style={{ flex: 1 }}>
                                                    <Text style={styles.pastGameName}>{game.playerName}</Text>
                                                    <Text style={styles.pastGameParty}>{party.icon} {party.name}</Text>
                                                </View>
                                                {gradeInfo && (
                                                    <View style={[styles.gradeCircle, { borderColor: gradeInfo.color }]}>
                                                        <Text style={[styles.gradeText, { color: gradeInfo.color }]}>{gradeInfo.grade}</Text>
                                                    </View>
                                                )}
                                            </View>

                                            {/* Ending */}
                                            <View style={styles.endingRow}>
                                                <Text style={styles.endingEmoji}>{ending.emoji}</Text>
                                                <Text style={styles.endingTitle}>{ending.title}</Text>
                                            </View>

                                            {/* Stats row */}
                                            <View style={styles.pastGameStats}>
                                                <View style={styles.miniStat}>
                                                    <Text style={styles.miniStatValue}>{game.yearsInPower}</Text>
                                                    <Text style={styles.miniStatLabel}>Yıl</Text>
                                                </View>
                                                <View style={styles.miniStat}>
                                                    <Text style={styles.miniStatValue}>{game.termNumber}</Text>
                                                    <Text style={styles.miniStatLabel}>Dönem</Text>
                                                </View>
                                                <View style={styles.miniStat}>
                                                    <Text style={[styles.miniStatValue, { color: diff.color }]}>{diff.icon}</Text>
                                                    <Text style={styles.miniStatLabel}>{diff.label}</Text>
                                                </View>
                                                <View style={styles.miniStat}>
                                                    <Text style={styles.miniStatValue}>{game.finalScore ?? '—'}</Text>
                                                    <Text style={styles.miniStatLabel}>Puan</Text>
                                                </View>
                                            </View>

                                            {/* Timestamp */}
                                            <Text style={styles.pastGameTime}>{timeAgo(game.timestamp)}</Text>
                                        </View>
                                    );
                                })
                            )}
                        </ScrollView>
                    </Animated.View>
                </SafeAreaView>
            </LinearGradient>
        );
    }

    // ═════════════════════════════════════════
    // LEADERBOARD SUB-SCREEN
    // ═════════════════════════════════════════

    if (subScreen === 'leaderboard') {
        const sortedBoard = [...leaderboard].sort((a, b) => b.score - a.score);
        return (
            <LinearGradient colors={[COLORS.gradient.primaryStart, COLORS.bg.primary]} style={styles.gradient}>
                <SafeAreaView style={styles.safeArea}>
                    <Animated.View style={[styles.subContainer, {
                        opacity: subAnim,
                        transform: [{ translateX: subAnim.interpolate({ inputRange: [0, 1], outputRange: [100, 0] }) }],
                    }]}>
                        <View style={styles.subHeader}>
                            <TouchableOpacity onPress={() => setSubScreen('main')} style={styles.backBtn}>
                                <Text style={styles.backBtnText}>← GERİ</Text>
                            </TouchableOpacity>
                            <Text style={styles.subTitle}>🏆 LİDERLİK TABLOSU</Text>
                        </View>

                        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                            {sortedBoard.length === 0 ? (
                                <View style={styles.emptyState}>
                                    <Text style={styles.emptyEmoji}>🏆</Text>
                                    <Text style={styles.emptyTitle}>Tablo henüz boş</Text>
                                    <Text style={styles.emptyDesc}>Oyunu tamamladığınızda en iyi skorlarınız burada sıralanacak.</Text>
                                </View>
                            ) : (
                                <>
                                    {/* Top 3 Podium */}
                                    {sortedBoard.length >= 3 && (
                                        <View style={styles.podium}>
                                            {[1, 0, 2].map(rank => {
                                                const entry = sortedBoard[rank];
                                                if (!entry) return null;
                                                const gradeInfo = getGrade(entry.score);
                                                const podiumHeight = rank === 0 ? 100 : rank === 1 ? 80 : 60;
                                                const medals = ['🥇', '🥈', '🥉'];
                                                return (
                                                    <View key={entry.id} style={styles.podiumItem}>
                                                        <Text style={styles.podiumMedal}>{medals[rank]}</Text>
                                                        <Text style={styles.podiumName} numberOfLines={1}>{entry.playerName}</Text>
                                                        <Text style={[styles.podiumScore, { color: gradeInfo.color }]}>{entry.score}</Text>
                                                        <View style={[styles.podiumBar, { height: podiumHeight, backgroundColor: gradeInfo.color + '30', borderColor: gradeInfo.color + '60' }]} />
                                                    </View>
                                                );
                                            })}
                                        </View>
                                    )}

                                    {/* Full list */}
                                    {sortedBoard.map((entry, i) => {
                                        const gradeInfo = getGrade(entry.score);
                                        const diff = getDifficultyLabel(entry.difficulty);
                                        const ending = getEndingLabel(entry.endingType);
                                        return (
                                            <View key={entry.id} style={[styles.leaderRow, i < 3 && styles.leaderRowTop]}>
                                                <Text style={[styles.leaderRank, i < 3 && { color: ['#ffd700', '#c0c0c0', '#cd7f32'][i] }]}>
                                                    {i + 1}
                                                </Text>
                                                <View style={{ flex: 1 }}>
                                                    <Text style={styles.leaderName}>{entry.playerName}</Text>
                                                    <Text style={styles.leaderMeta}>{ending.emoji} {ending.title} • {diff.icon} {diff.label} • {entry.yearsInPower} yıl</Text>
                                                </View>
                                                <View style={styles.leaderScoreBlock}>
                                                    <Text style={[styles.leaderScore, { color: gradeInfo.color }]}>{entry.score}</Text>
                                                    <Text style={[styles.leaderGrade, { color: gradeInfo.color }]}>{gradeInfo.grade}</Text>
                                                </View>
                                            </View>
                                        );
                                    })}
                                </>
                            )}
                        </ScrollView>
                    </Animated.View>
                </SafeAreaView>
            </LinearGradient>
        );
    }

    // ═════════════════════════════════════════
    // SETTINGS SUB-SCREEN
    // ═════════════════════════════════════════

    if (subScreen === 'settings') {
        return (
            <LinearGradient colors={[COLORS.gradient.primaryStart, COLORS.bg.primary]} style={styles.gradient}>
                <SafeAreaView style={styles.safeArea}>
                    <Animated.View style={[styles.subContainer, {
                        opacity: subAnim,
                        transform: [{ translateX: subAnim.interpolate({ inputRange: [0, 1], outputRange: [100, 0] }) }],
                    }]}>
                        <View style={styles.subHeader}>
                            <TouchableOpacity onPress={() => setSubScreen('main')} style={styles.backBtn}>
                                <Text style={styles.backBtnText}>← GERİ</Text>
                            </TouchableOpacity>
                            <Text style={styles.subTitle}>⚙️ AYARLAR</Text>
                        </View>

                        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                            {/* Sound Section */}
                            <Text style={styles.settingSection}>🔊 SES</Text>

                            <View style={styles.settingRow}>
                                <View>
                                    <Text style={styles.settingLabel}>Ses Efektleri</Text>
                                    <Text style={styles.settingDesc}>Oyun içi ses efektleri</Text>
                                </View>
                                <Switch
                                    value={settings.soundEnabled}
                                    onValueChange={(v) => saveSettings({ ...settings, soundEnabled: v })}
                                    trackColor={{ false: '#333', true: COLORS.accent.gold + '60' }}
                                    thumbColor={settings.soundEnabled ? COLORS.accent.gold : '#666'}
                                />
                            </View>

                            <View style={styles.settingRow}>
                                <View>
                                    <Text style={styles.settingLabel}>Müzik</Text>
                                    <Text style={styles.settingDesc}>Arka plan müziği</Text>
                                </View>
                                <Switch
                                    value={settings.musicEnabled}
                                    onValueChange={(v) => saveSettings({ ...settings, musicEnabled: v })}
                                    trackColor={{ false: '#333', true: COLORS.accent.gold + '60' }}
                                    thumbColor={settings.musicEnabled ? COLORS.accent.gold : '#666'}
                                />
                            </View>

                            <View style={styles.settingRow}>
                                <View>
                                    <Text style={styles.settingLabel}>Titreşim</Text>
                                    <Text style={styles.settingDesc}>Dokunmatik geri bildirim</Text>
                                </View>
                                <Switch
                                    value={settings.vibrationEnabled}
                                    onValueChange={(v) => saveSettings({ ...settings, vibrationEnabled: v })}
                                    trackColor={{ false: '#333', true: COLORS.accent.gold + '60' }}
                                    thumbColor={settings.vibrationEnabled ? COLORS.accent.gold : '#666'}
                                />
                            </View>

                            {/* Game Section */}
                            <Text style={styles.settingSection}>🎮 OYUN</Text>

                            <View style={styles.settingRow}>
                                <View>
                                    <Text style={styles.settingLabel}>Otomatik Kayıt</Text>
                                    <Text style={styles.settingDesc}>Her tur sonunda otomatik kaydet</Text>
                                </View>
                                <Switch
                                    value={settings.autoSaveEnabled}
                                    onValueChange={(v) => saveSettings({ ...settings, autoSaveEnabled: v })}
                                    trackColor={{ false: '#333', true: COLORS.accent.gold + '60' }}
                                    thumbColor={settings.autoSaveEnabled ? COLORS.accent.gold : '#666'}
                                />
                            </View>

                            <View style={styles.settingRow}>
                                <View>
                                    <Text style={styles.settingLabel}>Animasyon Hızı</Text>
                                    <Text style={styles.settingDesc}>UI animasyon hızını ayarla</Text>
                                </View>
                                <View style={styles.speedToggle}>
                                    {(['slow', 'normal', 'fast'] as const).map(speed => (
                                        <TouchableOpacity
                                            key={speed}
                                            style={[styles.speedBtn, settings.animationSpeed === speed && styles.speedBtnActive]}
                                            onPress={() => saveSettings({ ...settings, animationSpeed: speed })}
                                        >
                                            <Text style={[styles.speedBtnText, settings.animationSpeed === speed && styles.speedBtnTextActive]}>
                                                {speed === 'slow' ? 'Yavaş' : speed === 'normal' ? 'Normal' : 'Hızlı'}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>

                            {/* Data Section */}
                            <Text style={styles.settingSection}>🗃️ VERİ</Text>

                            <TouchableOpacity style={styles.dangerBtn} onPress={clearSavedGames}>
                                <Text style={styles.dangerBtnText}>🗑️ Kaydedilmiş Oyunları Sil</Text>
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.dangerBtn} onPress={clearLeaderboard}>
                                <Text style={styles.dangerBtnText}>🔄 Liderlik Tablosunu Sıfırla</Text>
                            </TouchableOpacity>
                        </ScrollView>
                    </Animated.View>
                </SafeAreaView>
            </LinearGradient>
        );
    }

    // ═════════════════════════════════════════
    // CREDITS SUB-SCREEN
    // ═════════════════════════════════════════

    return (
        <LinearGradient colors={[COLORS.gradient.primaryStart, COLORS.bg.primary]} style={styles.gradient}>
            <SafeAreaView style={styles.safeArea}>
                <Animated.View style={[styles.subContainer, {
                    opacity: subAnim,
                    transform: [{ translateX: subAnim.interpolate({ inputRange: [0, 1], outputRange: [100, 0] }) }],
                }]}>
                    <View style={styles.subHeader}>
                        <TouchableOpacity onPress={() => setSubScreen('main')} style={styles.backBtn}>
                            <Text style={styles.backBtnText}>← GERİ</Text>
                        </TouchableOpacity>
                        <Text style={styles.subTitle}>HAKKINDA</Text>
                    </View>

                    <ScrollView contentContainerStyle={[styles.scrollContent, { alignItems: 'center' }]} showsVerticalScrollIndicator={false}>
                        <Text style={styles.creditsEmblem}>🏛️</Text>
                        <Text style={styles.creditsTitle}>CUMHUR</Text>
                        <Text style={styles.creditsSub}>İktidarın Bedeli</Text>
                        <View style={styles.creditsDivider} />

                        <Text style={styles.creditsLabel}>VERSİYON</Text>
                        <Text style={styles.creditsValue}>2.0.0</Text>

                        <Text style={styles.creditsLabel}>TÜR</Text>
                        <Text style={styles.creditsValue}>Siyasi Strateji Simülasyonu</Text>

                        <Text style={styles.creditsLabel}>AÇIKLAMA</Text>
                        <Text style={styles.creditsDesc}>
                            Cumhur, Türkiye Cumhurbaşkanlığı koltuğuna oturduğunuz bir siyasi simülasyon oyunudur.
                            Ekonomi, ordu, halk, mafya ve derin devlet arasında denge kurarak iktidarınızı sürdürün.
                            Her karar sonuç doğurur — reformcu mu olacaksınız, yoksa diktatör mü?
                        </Text>

                        <View style={styles.creditsDivider} />

                        <Text style={styles.creditsLabel}>TEKNOLOJİ</Text>
                        <Text style={styles.creditsValue}>React Native • Expo • TypeScript • Zustand</Text>

                        <View style={styles.creditsCopyright}>
                            <Text style={styles.copyrightText}>© 2024 Cumhur — Tüm hakları saklıdır</Text>
                        </View>
                    </ScrollView>
                </Animated.View>
            </SafeAreaView>
        </LinearGradient>
    );
}

// ── Utility: Save game to history ─────────
export async function saveGameToHistory(game: SavedGame) {
    try {
        const data = await AsyncStorage.getItem(STORAGE_KEYS.SAVED_GAMES);
        const games: SavedGame[] = data ? JSON.parse(data) : [];
        games.unshift(game);
        // Keep max 50
        await AsyncStorage.setItem(STORAGE_KEYS.SAVED_GAMES, JSON.stringify(games.slice(0, 50)));
    } catch { /* ignore */ }
}

export async function addToLeaderboard(entry: LeaderboardEntry) {
    try {
        const data = await AsyncStorage.getItem(STORAGE_KEYS.LEADERBOARD);
        const board: LeaderboardEntry[] = data ? JSON.parse(data) : [];
        board.push(entry);
        board.sort((a, b) => b.score - a.score);
        // Keep top 100
        await AsyncStorage.setItem(STORAGE_KEYS.LEADERBOARD, JSON.stringify(board.slice(0, 100)));
    } catch { /* ignore */ }
}

// ═══════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════

const styles = StyleSheet.create({
    gradient: { flex: 1 },
    safeArea: { flex: 1 },

    // ── Main Menu ──────────────────
    mainContainer: {
        flex: 1, justifyContent: 'space-between',
        paddingHorizontal: SPACING.xl, paddingTop: SPACING.xxl, paddingBottom: SPACING.xl,
    },
    titleBlock: { alignItems: 'center', paddingTop: SPACING.giant },
    emblem: { fontSize: 72, marginBottom: SPACING.md },
    titleText: {
        fontSize: 48, fontWeight: '900', color: COLORS.accent.goldLight,
        letterSpacing: 10,
        textShadowColor: COLORS.accent.gold + '80',
        textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 40,
    },
    titleDivider: {
        width: 140, height: 1.5,
        backgroundColor: COLORS.accent.gold + '50',
        marginVertical: SPACING.lg,
    },
    subtitleText: {
        fontSize: 13, color: COLORS.text.secondary,
        letterSpacing: 6, fontWeight: '700',
    },
    versionText: {
        fontSize: 10, color: COLORS.text.muted,
        marginTop: SPACING.sm, letterSpacing: 2,
    },

    // Menu Block
    menuBlock: { gap: SPACING.md },
    primaryBtnWrap: { borderRadius: RADIUS.lg, overflow: 'hidden' },
    primaryBtn: {
        flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
        paddingVertical: SPACING.lg, paddingHorizontal: SPACING.xl,
        borderRadius: RADIUS.lg,
    },
    primaryBtnIcon: { fontSize: 24 },
    primaryBtnText: {
        color: '#000', fontSize: 16, fontWeight: '900', letterSpacing: 3,
    },
    primaryBtnSub: {
        color: 'rgba(0,0,0,0.5)', fontSize: 11, fontWeight: '600', marginTop: 2,
    },

    continueBtnWrap: { borderRadius: RADIUS.lg, overflow: 'hidden' },
    continueBtn: {
        flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
        paddingVertical: SPACING.lg, paddingHorizontal: SPACING.xl,
        borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.accent.gold + '30',
    },
    continueBtnIcon: { fontSize: 20 },
    continueBtnText: {
        color: COLORS.accent.gold, fontSize: 15, fontWeight: '900', letterSpacing: 2,
    },
    continueBtnSub: {
        color: COLORS.text.muted, fontSize: 11, fontWeight: '600', marginTop: 2,
    },

    menuRow: { flexDirection: 'row', gap: SPACING.sm },
    menuCard: {
        flex: 1, backgroundColor: 'rgba(255,255,255,0.04)',
        borderRadius: RADIUS.lg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
        paddingVertical: SPACING.lg, alignItems: 'center', justifyContent: 'center', gap: 6,
    },
    menuCardIcon: { fontSize: 28 },
    menuCardText: {
        color: COLORS.text.secondary, fontSize: 11, fontWeight: '700',
        textAlign: 'center', letterSpacing: 0.3,
    },
    menuBadge: {
        position: 'absolute', top: 8, right: 8,
        backgroundColor: COLORS.accent.gold, borderRadius: 10,
        width: 20, height: 20, alignItems: 'center', justifyContent: 'center',
    },
    menuBadgeText: { color: '#000', fontSize: 10, fontWeight: '900' },

    creditsBtn: { alignItems: 'center', paddingVertical: SPACING.sm },
    creditsBtnText: {
        color: COLORS.text.muted, fontSize: 10, fontWeight: '700', letterSpacing: 2,
    },

    taglineBlock: { alignItems: 'center' },
    tagline: {
        color: COLORS.text.muted, fontSize: 10, fontWeight: '500',
        letterSpacing: 1, fontStyle: 'italic',
    },

    // ── Sub Screens ────────────────
    subContainer: { flex: 1 },
    subHeader: {
        paddingHorizontal: SPACING.xl, paddingTop: SPACING.lg, paddingBottom: SPACING.md,
    },
    backBtn: { marginBottom: SPACING.sm },
    backBtnText: {
        color: COLORS.accent.gold, fontSize: 13, fontWeight: '700', letterSpacing: 1,
    },
    subTitle: {
        fontSize: 22, fontWeight: '900', color: COLORS.text.primary, letterSpacing: 2,
    },
    scrollContent: {
        paddingHorizontal: SPACING.xl, paddingBottom: SPACING.giant,
    },

    // ── Empty State ────────────────
    emptyState: { alignItems: 'center', paddingTop: SPACING.giant },
    emptyEmoji: { fontSize: 56, marginBottom: SPACING.md },
    emptyTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text.primary, marginBottom: SPACING.sm },
    emptyDesc: { fontSize: 13, color: COLORS.text.muted, textAlign: 'center', lineHeight: 20 },

    // ── Past Games ─────────────────
    pastGameCard: {
        backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: RADIUS.lg,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
        padding: SPACING.lg, marginBottom: SPACING.md,
    },
    rankBadge: {
        position: 'absolute', top: -6, right: 12,
        backgroundColor: COLORS.accent.gold, borderRadius: RADIUS.sm,
        paddingHorizontal: 8, paddingVertical: 2,
    },
    rankText: { color: '#000', fontSize: 10, fontWeight: '900' },
    pastGameTop: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm },
    pastGameName: { fontSize: 16, fontWeight: '800', color: COLORS.text.primary },
    pastGameParty: { fontSize: 11, color: COLORS.text.muted, fontWeight: '600', marginTop: 2 },
    gradeCircle: {
        width: 44, height: 44, borderRadius: 22, borderWidth: 2,
        alignItems: 'center', justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.03)',
    },
    gradeText: { fontSize: 20, fontWeight: '900' },
    endingRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: SPACING.sm },
    endingEmoji: { fontSize: 16 },
    endingTitle: { fontSize: 13, fontWeight: '700', color: COLORS.text.secondary },
    pastGameStats: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.sm },
    miniStat: { flex: 1, alignItems: 'center' },
    miniStatValue: { fontSize: 16, fontWeight: '800', color: COLORS.text.primary },
    miniStatLabel: { fontSize: 9, color: COLORS.text.muted, fontWeight: '600', marginTop: 2 },
    pastGameTime: { fontSize: 10, color: COLORS.text.muted, fontWeight: '500' },

    // ── Leaderboard ────────────────
    podium: {
        flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end',
        gap: SPACING.md, marginBottom: SPACING.xxl, paddingTop: SPACING.xl,
    },
    podiumItem: { alignItems: 'center', width: 90 },
    podiumMedal: { fontSize: 28, marginBottom: 4 },
    podiumName: { fontSize: 12, fontWeight: '700', color: COLORS.text.primary, marginBottom: 4 },
    podiumScore: { fontSize: 20, fontWeight: '900', marginBottom: 6 },
    podiumBar: {
        width: '100%', borderRadius: RADIUS.sm,
        borderWidth: 1, borderTopWidth: 2,
    },
    leaderRow: {
        flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
        backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: RADIUS.md,
        padding: SPACING.md, marginBottom: SPACING.sm,
    },
    leaderRowTop: { borderWidth: 1, borderColor: 'rgba(255,215,0,0.1)' },
    leaderRank: { fontSize: 16, fontWeight: '900', color: COLORS.text.muted, width: 28, textAlign: 'center' },
    leaderName: { fontSize: 14, fontWeight: '700', color: COLORS.text.primary },
    leaderMeta: { fontSize: 10, color: COLORS.text.muted, fontWeight: '500', marginTop: 2 },
    leaderScoreBlock: { alignItems: 'center' },
    leaderScore: { fontSize: 18, fontWeight: '900' },
    leaderGrade: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },

    // ── Settings ───────────────────
    settingSection: {
        fontSize: 13, fontWeight: '800', color: COLORS.accent.gold,
        letterSpacing: 2, marginTop: SPACING.xl, marginBottom: SPACING.md,
    },
    settingRow: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: RADIUS.md,
        padding: SPACING.lg, marginBottom: SPACING.sm,
    },
    settingLabel: { fontSize: 14, fontWeight: '700', color: COLORS.text.primary },
    settingDesc: { fontSize: 11, color: COLORS.text.muted, fontWeight: '500', marginTop: 2 },
    speedToggle: { flexDirection: 'row', gap: 4 },
    speedBtn: {
        paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADIUS.sm,
        backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    },
    speedBtnActive: { backgroundColor: COLORS.accent.gold + '20', borderColor: COLORS.accent.gold },
    speedBtnText: { fontSize: 10, fontWeight: '700', color: COLORS.text.muted },
    speedBtnTextActive: { color: COLORS.accent.gold },
    dangerBtn: {
        backgroundColor: COLORS.accent.red + '0D', borderRadius: RADIUS.md,
        borderWidth: 1, borderColor: COLORS.accent.red + '25',
        padding: SPACING.lg, marginBottom: SPACING.sm, alignItems: 'center',
    },
    dangerBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.accent.red },

    // ── Credits ────────────────────
    creditsEmblem: { fontSize: 64, marginBottom: SPACING.md, marginTop: SPACING.xl },
    creditsTitle: {
        fontSize: 36, fontWeight: '900', color: COLORS.accent.goldLight,
        letterSpacing: 8,
    },
    creditsSub: {
        fontSize: 14, color: COLORS.text.secondary, fontWeight: '600',
        letterSpacing: 3, marginTop: SPACING.sm,
    },
    creditsDivider: {
        width: 60, height: 1, backgroundColor: COLORS.accent.gold + '30',
        marginVertical: SPACING.xl,
    },
    creditsLabel: {
        fontSize: 10, color: COLORS.accent.gold, fontWeight: '800',
        letterSpacing: 3, marginBottom: 4, marginTop: SPACING.md,
    },
    creditsValue: {
        fontSize: 13, color: COLORS.text.primary, fontWeight: '600',
        textAlign: 'center',
    },
    creditsDesc: {
        fontSize: 13, color: COLORS.text.secondary, textAlign: 'center',
        lineHeight: 22, marginTop: SPACING.sm,
    },
    creditsCopyright: { marginTop: SPACING.giant },
    copyrightText: {
        fontSize: 10, color: COLORS.text.muted, letterSpacing: 1,
    },
});
