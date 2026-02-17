// ─────────────────────────────────────────
// Cumhur — Save Manager v2
// Multi-slot save system with premium support
// ─────────────────────────────────────────

import AsyncStorage from '@react-native-async-storage/async-storage';
import { GameState } from '../engine/types';

// ── Constants ────────────────────────────────
const SAVE_KEY = '@cumhur_autosave';
const SAVE_META_KEY = '@cumhur_autosave_meta';
const SLOT_KEY_PREFIX = '@cumhur_save_slot_';
const SLOT_META_PREFIX = '@cumhur_save_meta_';
const ACTIVE_SLOT_KEY = '@cumhur_active_slot';

const FREE_SLOTS = 1;
const PREMIUM_SLOTS = 6;

export interface SaveMeta {
    playerName: string;
    year: number;
    yearsInPower: number;
    support: number;
    timestamp: number;
    slotId?: number;
    slotLabel?: string;
}

// ═══════════════════════════════════════════
// LEGACY API (backward compatible)
// ═══════════════════════════════════════════

/** Persist game state to AsyncStorage (autosave = slot 0) */
export async function saveGame(state: GameState): Promise<void> {
    try {
        const json = JSON.stringify(state);
        const meta: SaveMeta = {
            playerName: state.meta.playerName,
            year: state.meta.currentYear,
            yearsInPower: state.meta.yearsInPower,
            support: state.political.publicSupport,
            timestamp: Date.now(),
            slotId: 0,
            slotLabel: 'Otomatik Kayıt',
        };
        await AsyncStorage.multiSet([
            [SAVE_KEY, json],
            [SAVE_META_KEY, JSON.stringify(meta)],
        ]);
    } catch (e) {
        console.warn('[SaveManager] save failed:', e);
    }
}

/** Load game state from AsyncStorage (autosave) */
export async function loadGame(): Promise<GameState | null> {
    try {
        const json = await AsyncStorage.getItem(SAVE_KEY);
        if (!json) return null;
        return JSON.parse(json) as GameState;
    } catch (e) {
        console.warn('[SaveManager] load failed:', e);
        return null;
    }
}

/** Get save metadata without loading full state */
export async function getSaveMeta(): Promise<SaveMeta | null> {
    try {
        const json = await AsyncStorage.getItem(SAVE_META_KEY);
        if (!json) return null;
        return JSON.parse(json) as SaveMeta;
    } catch (e) {
        return null;
    }
}

/** Delete saved game (autosave) */
export async function deleteSave(): Promise<void> {
    try {
        await AsyncStorage.multiRemove([SAVE_KEY, SAVE_META_KEY]);
    } catch (e) {
        console.warn('[SaveManager] delete failed:', e);
    }
}

/** Check if a saved game exists */
export async function hasSaveGame(): Promise<boolean> {
    try {
        const json = await AsyncStorage.getItem(SAVE_KEY);
        return json !== null;
    } catch {
        return false;
    }
}

// ═══════════════════════════════════════════
// MULTI-SLOT API (premium)
// ═══════════════════════════════════════════

/** Get max available slots (1 free, 6 with premium) */
export function getMaxSlots(hasPremiumSlots: boolean): number {
    return hasPremiumSlots ? PREMIUM_SLOTS : FREE_SLOTS;
}

/** Save game to a specific slot (1-5 are premium slots) */
export async function saveToSlot(
    slotId: number,
    state: GameState,
    label?: string,
): Promise<void> {
    try {
        const slotKey = `${SLOT_KEY_PREFIX}${slotId}`;
        const metaKey = `${SLOT_META_PREFIX}${slotId}`;
        const json = JSON.stringify(state);

        const meta: SaveMeta = {
            playerName: state.meta.playerName,
            year: state.meta.currentYear,
            yearsInPower: state.meta.yearsInPower,
            support: state.political.publicSupport,
            timestamp: Date.now(),
            slotId,
            slotLabel: label || `Kayıt Slotu ${slotId + 1}`,
        };

        await AsyncStorage.multiSet([
            [slotKey, json],
            [metaKey, JSON.stringify(meta)],
        ]);

        console.log(`[SaveManager] Saved to slot ${slotId}`);
    } catch (e) {
        console.warn(`[SaveManager] saveToSlot(${slotId}) failed:`, e);
    }
}

/** Load game from a specific slot */
export async function loadFromSlot(slotId: number): Promise<GameState | null> {
    try {
        const slotKey = `${SLOT_KEY_PREFIX}${slotId}`;
        const json = await AsyncStorage.getItem(slotKey);
        if (!json) return null;
        return JSON.parse(json) as GameState;
    } catch (e) {
        console.warn(`[SaveManager] loadFromSlot(${slotId}) failed:`, e);
        return null;
    }
}

/** Delete a specific slot */
export async function deleteSlot(slotId: number): Promise<void> {
    try {
        const slotKey = `${SLOT_KEY_PREFIX}${slotId}`;
        const metaKey = `${SLOT_META_PREFIX}${slotId}`;
        await AsyncStorage.multiRemove([slotKey, metaKey]);
    } catch (e) {
        console.warn(`[SaveManager] deleteSlot(${slotId}) failed:`, e);
    }
}

/** Get metadata for all slots */
export async function getAllSlotMetas(
    hasPremiumSlots: boolean,
): Promise<(SaveMeta | null)[]> {
    const maxSlots = getMaxSlots(hasPremiumSlots);
    const results: (SaveMeta | null)[] = [];

    // Slot 0 = autosave
    const autoMeta = await getSaveMeta();
    results.push(autoMeta);

    // Slots 1-5 = manual saves (premium only)
    for (let i = 1; i < maxSlots; i++) {
        try {
            const metaKey = `${SLOT_META_PREFIX}${i}`;
            const json = await AsyncStorage.getItem(metaKey);
            results.push(json ? JSON.parse(json) : null);
        } catch {
            results.push(null);
        }
    }

    return results;
}

/** Get/set active slot */
export async function getActiveSlot(): Promise<number> {
    try {
        const val = await AsyncStorage.getItem(ACTIVE_SLOT_KEY);
        return val ? parseInt(val, 10) : 0;
    } catch {
        return 0;
    }
}

export async function setActiveSlot(slotId: number): Promise<void> {
    try {
        await AsyncStorage.setItem(ACTIVE_SLOT_KEY, String(slotId));
    } catch (e) {
        console.warn('[SaveManager] setActiveSlot failed:', e);
    }
}
