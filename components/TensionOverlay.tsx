// ─────────────────────────────────────────
// Cumhur — Tension Overlay
// Visual atmospheric effects based on hidden danger levels
// ─────────────────────────────────────────

import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';
import { useGameStore } from '../store/gameStore';
import { COLORS } from './theme';

const { width: W, height: H } = Dimensions.get('window');

export default function TensionOverlay() {
    const gameState = useGameStore(s => s.gameState);
    const glitchAnim = useRef(new Animated.Value(0)).current;
    const vignetteAnim = useRef(new Animated.Value(0)).current;
    const glowAnim = useRef(new Animated.Value(0)).current;

    if (!gameState) return null;

    const {
        hidden: { assassinationRisk, mafiaPower, deepStatePressure },
        military: { coupRisk },
        public: { revoltRisk },
    } = gameState;

    // Compute intensities (0–1)
    const glitchIntensity = assassinationRisk > 30 ? Math.min((assassinationRisk - 30) / 70, 1) : 0;
    const vignetteIntensity = coupRisk > 50 ? Math.min((coupRisk - 50) / 50, 1) : 0;
    const shadowIntensity = mafiaPower > 50 ? Math.min((mafiaPower - 50) / 50, 1) : 0;
    const revoltGlow = revoltRisk > 50 ? Math.min((revoltRisk - 50) / 50, 1) : 0;

    const hasAnyEffect = glitchIntensity > 0 || vignetteIntensity > 0 || shadowIntensity > 0 || revoltGlow > 0;

    // Glitch animation (random flicker)
    useEffect(() => {
        if (glitchIntensity > 0) {
            const speed = 3000 - glitchIntensity * 2000; // faster when more danger
            const loop = Animated.loop(
                Animated.sequence([
                    Animated.timing(glitchAnim, { toValue: glitchIntensity * 0.15, duration: 80, useNativeDriver: true }),
                    Animated.timing(glitchAnim, { toValue: 0, duration: 80, useNativeDriver: true }),
                    Animated.delay(speed),
                ])
            );
            loop.start();
            return () => loop.stop();
        } else {
            glitchAnim.setValue(0);
        }
    }, [glitchIntensity]);

    // Vignette pulse
    useEffect(() => {
        if (vignetteIntensity > 0) {
            const loop = Animated.loop(
                Animated.sequence([
                    Animated.timing(vignetteAnim, { toValue: vignetteIntensity * 0.3, duration: 2000, useNativeDriver: true }),
                    Animated.timing(vignetteAnim, { toValue: vignetteIntensity * 0.1, duration: 2000, useNativeDriver: true }),
                ])
            );
            loop.start();
            return () => loop.stop();
        } else {
            vignetteAnim.setValue(0);
        }
    }, [vignetteIntensity]);

    // Bottom glow pulse
    useEffect(() => {
        if (revoltGlow > 0) {
            const loop = Animated.loop(
                Animated.sequence([
                    Animated.timing(glowAnim, { toValue: revoltGlow * 0.25, duration: 1500, useNativeDriver: true }),
                    Animated.timing(glowAnim, { toValue: revoltGlow * 0.08, duration: 1500, useNativeDriver: true }),
                ])
            );
            loop.start();
            return () => loop.stop();
        } else {
            glowAnim.setValue(0);
        }
    }, [revoltGlow]);

    if (!hasAnyEffect) return null;

    return (
        <View style={styles.container} pointerEvents="none">
            {/* Assassination Risk → Screen glitch flicker */}
            {glitchIntensity > 0 && (
                <Animated.View
                    style={[styles.fullOverlay, {
                        backgroundColor: '#fff',
                        opacity: glitchAnim,
                    }]}
                />
            )}

            {/* Coup Risk → Red vignette pulse at top */}
            {vignetteIntensity > 0 && (
                <Animated.View
                    style={[styles.vignetteTop, {
                        opacity: vignetteAnim,
                    }]}
                />
            )}

            {/* Mafia Power → Darkened corners */}
            {shadowIntensity > 0 && (
                <View
                    style={[styles.fullOverlay, {
                        backgroundColor: `rgba(0, 0, 0, ${shadowIntensity * 0.12})`,
                    }]}
                />
            )}

            {/* Revolution Risk → Bottom red glow */}
            {revoltGlow > 0 && (
                <Animated.View
                    style={[styles.glowBottom, {
                        opacity: glowAnim,
                    }]}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 100,
    },
    fullOverlay: {
        ...StyleSheet.absoluteFillObject,
    },
    vignetteTop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: H * 0.3,
        backgroundColor: 'rgba(220, 38, 38, 0.5)',
        // Gradient effect via border radius
        borderBottomLeftRadius: W,
        borderBottomRightRadius: W,
    },
    glowBottom: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: H * 0.15,
        backgroundColor: 'rgba(220, 38, 38, 0.6)',
        borderTopLeftRadius: W,
        borderTopRightRadius: W,
    },
});
