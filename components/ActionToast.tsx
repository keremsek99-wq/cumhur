import React, { useEffect } from 'react';
import { AccessibilityInfo, Platform, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useGameStore } from '../store/gameStore';
import { COLORS } from './theme';

export default function ActionToast() {
    const result = useGameStore(s => s.lastActionResult);
    const clear = useGameStore(s => s.clearActionResult);
    const message = result ? [
        result.title,
        result.effects.map(effect => effect.label + ' ' + effect.value).join(' · '),
        result.warning,
    ].filter(Boolean).join('\n') : '';

    useEffect(() => {
        if (!result) return;
        if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message);
        let active = true;
        let timer: ReturnType<typeof setTimeout> | undefined;
        // Keep the result until dismissed when a screen reader is active.
        AccessibilityInfo.isScreenReaderEnabled().then(enabled => {
            if (active && !enabled) timer = setTimeout(clear, 5200);
        }).catch(() => {});
        return () => {
            active = false;
            if (timer) clearTimeout(timer);
        };
    }, [result, message, clear]);
    useEffect(() => () => clear(), [clear]);

    if (!result) return null;
    return (
        <ScrollView style={styles.panel} accessibilityLiveRegion="polite">
            <Pressable accessibilityRole="button" accessibilityHint="Bildirimi kapatır" style={styles.content} onPress={clear}>
                <Text style={[styles.title, !result.success && styles.error]}>{result.title}</Text>
                {result.effects.length > 0 && <Text style={styles.effects}>
                    {result.effects.map(effect => effect.label + ' ' + effect.value).join(' · ')}
                </Text>}
                {!!result.warning && <Text style={styles.warning}>{result.warning}</Text>}
                <Text style={styles.close}>Kapat</Text>
            </Pressable>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    panel: { flexGrow: 0, maxHeight: '38%', backgroundColor: '#233649' },
    content: { paddingHorizontal: 18, paddingVertical: 10, gap: 5, minHeight: 48 },
    title: { fontSize: 16, fontWeight: '700', color: COLORS.metric.green },
    error: { color: '#FFB1A5' },
    effects: { color: COLORS.text.primary, fontSize: 14, lineHeight: 20 },
    warning: { color: COLORS.accent.gold, fontSize: 14 },
    close: { color: COLORS.text.primary, fontSize: 14, fontWeight: '600', alignSelf: 'flex-end' },
});
