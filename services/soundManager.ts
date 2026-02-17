// ─────────────────────────────────────────
// Cumhur — Sound Manager v2
// Web Audio API for programmatic SFX (no files needed)
// ─────────────────────────────────────────

import { Platform } from 'react-native';

// ── Sound IDs ────────────────────────────
export type SfxId =
    | 'decision_tap'
    | 'year_advance'
    | 'warning'
    | 'game_over_good'
    | 'game_over_bad'
    | 'button_tap'
    | 'event_appear'
    | 'election';

// ── SFX Definitions ──────────────────────
interface ToneConfig {
    frequency: number;
    duration: number;
    type: OscillatorType;
    volume: number;
    detune?: number;
    // For multi-tone sequences
    sequence?: { freq: number; delay: number }[];
}

const SFX_MAP: Record<SfxId, ToneConfig> = {
    button_tap: { frequency: 900, duration: 40, type: 'sine', volume: 0.15 },
    decision_tap: { frequency: 700, duration: 100, type: 'triangle', volume: 0.25 },
    year_advance: {
        frequency: 500, duration: 200, type: 'sine', volume: 0.2,
        sequence: [{ freq: 700, delay: 100 }, { freq: 900, delay: 200 }],
    },
    warning: { frequency: 350, duration: 250, type: 'sawtooth', volume: 0.15 },
    game_over_good: {
        frequency: 600, duration: 400, type: 'sine', volume: 0.25,
        sequence: [{ freq: 800, delay: 150 }, { freq: 1000, delay: 300 }],
    },
    game_over_bad: { frequency: 200, duration: 500, type: 'sawtooth', volume: 0.2, detune: -10 },
    event_appear: { frequency: 650, duration: 120, type: 'triangle', volume: 0.2 },
    election: {
        frequency: 440, duration: 400, type: 'sine', volume: 0.2,
        sequence: [{ freq: 550, delay: 200 }, { freq: 660, delay: 400 }],
    },
};

// ── AudioContext Singleton ───────────────
let audioCtx: AudioContext | null = null;
let muted = false;
let masterVolume = 0.7;

function getAudioContext(): AudioContext | null {
    if (Platform.OS !== 'web') return null;
    if (!audioCtx) {
        try {
            audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        } catch {
            return null;
        }
    }
    // Resume if suspended (browser autoplay policy)
    if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => { });
    }
    return audioCtx;
}

function playTone(ctx: AudioContext, freq: number, duration: number, type: OscillatorType, vol: number, startTime: number, detune = 0) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (detune) osc.detune.setValueAtTime(detune, startTime);

    const effectiveVol = vol * masterVolume;
    gain.gain.setValueAtTime(effectiveVol, startTime);
    // Fade out for smooth ending
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration / 1000);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration / 1000);
}

// ── Public API ───────────────────────────

export function playSfx(id: SfxId): void {
    if (muted) return;

    const ctx = getAudioContext();
    if (!ctx) return; // Not on web or AudioContext unavailable

    const config = SFX_MAP[id];
    if (!config) return;

    const now = ctx.currentTime;

    // Play main tone
    playTone(ctx, config.frequency, config.duration, config.type, config.volume, now, config.detune);

    // Play sequence (arpeggios, chords)
    if (config.sequence) {
        config.sequence.forEach(s => {
            playTone(ctx, s.freq, config.duration * 0.8, config.type, config.volume * 0.8, now + s.delay / 1000, config.detune);
        });
    }
}

export function setMuted(val: boolean): void {
    muted = val;
}

export function isMuted(): boolean {
    return muted;
}

export function toggleMute(): boolean {
    muted = !muted;
    return muted;
}

export function setVolume(vol: number): void {
    masterVolume = Math.max(0, Math.min(1, vol));
}

// Legacy compat exports
export const soundManager = {
    playSfx,
    setMuted,
    isMuted,
    init: async () => { },
    cleanup: async () => { },
};
