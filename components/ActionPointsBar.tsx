import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useGameStore } from '../store/gameStore';
import { usePremiumStore } from '../store/premiumStore';
import { COLORS } from './theme';

export default function ActionPointsBar() {
    const points = useGameStore(s => s.gameState?.actionPoints);
    const bonus = usePremiumStore(s => s.bonusActionPoints);
    if (!points) return null;
    const { current, max } = points;

    function redeem() {
        // Only already purchased points remain available. Never redeem against a full pool.
        const { gameState, phase } = useGameStore.getState();
        if (!gameState || (phase !== 'event' && phase !== 'playing')) return;
        const ap = gameState.actionPoints;
        if (ap.current >= ap.max || !usePremiumStore.getState().useBonusAP()) return;
        useGameStore.setState({
            gameState: { ...gameState, actionPoints: { ...ap, current: ap.current + 1 } },
        });
    }

    return (
        <View style={styles.bar}>
            <View style={styles.row} accessible accessibilityLabel={'Bu yıl kalan aksiyon puanı ' + current + ' / ' + max}>
                <Text style={styles.label}>Aksiyon puanı</Text>
                <View style={styles.pips}>
                    {Array.from({ length: max }, (_, i) => (
                        <View key={i} style={[styles.pip, i < current && styles.filled]} />
                    ))}
                </View>
                <Text style={styles.count}>{current}/{max} AP</Text>
            </View>
            {current === 0 && <Text style={styles.hint}>Yılın kararını verince puanların yenilenir.</Text>}
            {bonus > 0 && current < max && (
                <Pressable style={styles.redeem} accessibilityRole="button" onPress={redeem}>
                    <Text style={styles.count}>1 bonus puan kullan · {bonus} kaldı</Text>
                </Pressable>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    bar: { paddingHorizontal: 18, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#415160' },
    row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
    label: { flex: 1, fontSize: 14, fontWeight: '600', color: COLORS.text.primary },
    pips: { flexDirection: 'row', gap: 4 },
    pip: { width: 14, height: 6, borderRadius: 2, backgroundColor: '#475868' },
    filled: { backgroundColor: COLORS.accent.gold },
    count: { fontSize: 14, color: COLORS.accent.gold, fontWeight: '700' },
    hint: { color: '#C0CAD3', fontSize: 13, marginTop: 6 },
    redeem: { minHeight: 44, justifyContent: 'center' },
});
