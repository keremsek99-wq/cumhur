// ─────────────────────────────────────────
// Cumhur v3 — Cumhurbaşkanlığı Tab Bar
// Navy theme with gold separators, active
// glow, and presidential badge styling
// ─────────────────────────────────────────

import React from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
} from 'react-native';
import { COLORS, SPACING, RADIUS } from './theme';
import { useTranslation } from '../i18n';

export type TabId =
    | 'dashboard'
    | 'economy'
    | 'military'
    | 'diplomacy'
    | 'mafia'
    | 'public'
    | 'letters'
    | 'events'
    | 'profile'
    | 'store'
    | 'settings';

interface TabItem {
    id: TabId;
    icon: string;
    label: string;
    badge?: number;
}

interface TabBarProps {
    activeTab: TabId;
    onTabChange: (tab: TabId) => void;
    unreadLetters?: number;
    hasEvent?: boolean;
    warnings?: number;
}

export default function TabBar({
    activeTab,
    onTabChange,
    unreadLetters = 0,
    hasEvent = false,
    warnings = 0,
}: TabBarProps) {
    const { t } = useTranslation();

    const TABS: TabItem[] = [
        { id: 'dashboard', icon: '📊', label: t.tabs.dashboard },
        { id: 'economy', icon: '🏦', label: t.tabs.economy },
        { id: 'military', icon: '⚔️', label: t.tabs.military },
        { id: 'diplomacy', icon: '🤝', label: t.tabs.diplomacy },
        { id: 'mafia', icon: '🕶️', label: t.tabs.mafia },
        { id: 'public', icon: '👥', label: t.tabs.public },
        { id: 'letters', icon: '📬', label: t.tabs.letters },
        { id: 'events', icon: '⚡', label: t.tabs.events },
        { id: 'profile', icon: '👤', label: t.tabs.profile },
        { id: 'store', icon: '💎', label: 'Mağaza' },
        { id: 'settings', icon: '⚙️', label: 'Ayarlar' },
    ];

    const getBadge = (id: TabId): number | undefined => {
        if (id === 'letters' && unreadLetters > 0) return unreadLetters;
        if (id === 'events' && hasEvent) return 1;
        if (id === 'dashboard' && warnings > 0) return warnings;
        return undefined;
    };

    return (
        <View style={styles.container}>
            {/* Top gold accent line */}
            <View style={styles.topLine} />
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {TABS.map((tab, idx) => {
                    const isActive = activeTab === tab.id;
                    const badge = getBadge(tab.id);

                    return (
                        <React.Fragment key={tab.id}>
                            {/* Gold separator between tabs */}
                            {idx > 0 && <View style={styles.separator} />}
                            <TouchableOpacity
                                style={[styles.tab, isActive && styles.tabActive]}
                                onPress={() => onTabChange(tab.id)}
                                activeOpacity={0.7}
                            >
                                <View style={styles.iconContainer}>
                                    <Text style={[styles.icon, isActive && styles.iconActive]}>
                                        {tab.icon}
                                    </Text>
                                    {badge !== undefined && (
                                        <View style={styles.badge}>
                                            <Text style={styles.badgeText}>{badge}</Text>
                                        </View>
                                    )}
                                </View>
                                <Text style={[styles.label, isActive && styles.labelActive]}>
                                    {tab.label}
                                </Text>
                                {isActive && <View style={styles.activeIndicator} />}
                            </TouchableOpacity>
                        </React.Fragment>
                    );
                })}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: COLORS.bg.secondary,
        paddingBottom: 4,
    },
    topLine: {
        height: 1,
        backgroundColor: COLORS.accent.gold + '15',
    },
    scrollContent: {
        paddingHorizontal: SPACING.xs,
    },
    separator: {
        width: 1,
        backgroundColor: COLORS.accent.gold + '10',
        marginVertical: SPACING.sm + 2,
    },
    tab: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: SPACING.sm,
        paddingHorizontal: SPACING.md,
        minWidth: 56,
        position: 'relative',
    },
    tabActive: {
        backgroundColor: COLORS.accent.gold + '08',
        borderRadius: RADIUS.sm,
        marginVertical: 2,
    },
    iconContainer: {
        position: 'relative',
        marginBottom: 2,
    },
    icon: {
        fontSize: 18,
        opacity: 0.45,
    },
    iconActive: {
        opacity: 1,
        fontSize: 20,
    },
    label: {
        fontSize: 9,
        color: COLORS.text.muted,
        fontWeight: '600',
        letterSpacing: 0.3,
    },
    labelActive: {
        color: COLORS.accent.gold,
        fontWeight: '800',
    },
    badge: {
        position: 'absolute',
        top: -4,
        right: -8,
        backgroundColor: COLORS.accent.red,
        borderRadius: 8,
        minWidth: 16,
        height: 16,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 3,
        borderWidth: 1,
        borderColor: COLORS.bg.secondary,
    },
    badgeText: {
        color: '#fff',
        fontSize: 9,
        fontWeight: '800',
    },
    activeIndicator: {
        position: 'absolute',
        bottom: 0,
        width: 20,
        height: 2,
        borderRadius: 1,
        backgroundColor: COLORS.accent.gold,
    },
});
