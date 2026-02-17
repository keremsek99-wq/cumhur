// ─────────────────────────────────────────
// Cumhur — Sparkline (Mini Trend Chart)
// Pure RN View-based sparkline, no SVG needed
// ─────────────────────────────────────────

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { COLORS, RADIUS } from './theme';

interface SparklineProps {
    data: number[];
    width?: number;
    height?: number;
    color?: string;
}

export default function Sparkline({
    data,
    width = 60,
    height = 20,
    color = COLORS.accent.gold,
}: SparklineProps) {
    if (!data || data.length < 2) return null;

    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const barWidth = Math.max(2, (width - (data.length - 1) * 1) / data.length);

    return (
        <View style={[styles.container, { width, height }]}>
            {data.map((val, i) => {
                const normalized = (val - min) / range;
                const barHeight = Math.max(2, normalized * height);
                const isLast = i === data.length - 1;

                return (
                    <View
                        key={i}
                        style={[
                            styles.bar,
                            {
                                width: barWidth,
                                height: barHeight,
                                backgroundColor: isLast ? color : color + '50',
                                borderRadius: 1,
                            },
                        ]}
                    />
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 1,
    },
    bar: {
        borderRadius: 1,
    },
});
