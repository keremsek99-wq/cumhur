// ─────────────────────────────────────────
// Cumhur — Premium Store (Zustand)
// Persistent premium unlock state
// ─────────────────────────────────────────

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PRODUCT_IDS, NON_CONSUMABLE_IDS } from '../services/iapService';

const STORAGE_KEY = '@cumhur_premium';

// ── Types ────────────────────────────────────
interface PremiumState {
    // Non-consumable unlock flags
    allAdvisorsUnlocked: boolean;
    goldThemeUnlocked: boolean;
    extraSaveSlotsUnlocked: boolean;
    noAdsUnlocked: boolean;

    // Consumable balances
    bonusActionPoints: number;

    // Meta
    purchaseHistory: { productId: string; timestamp: number }[];
    isHydrated: boolean;
}

interface PremiumActions {
    // Unlock a non-consumable product
    unlockProduct: (productId: string) => void;

    // Consume action points refill
    consumeAPRefill: () => void;

    // Use bonus AP (returns true if available)
    useBonusAP: () => boolean;

    // Restore multiple purchases at once
    restoreProducts: (productIds: string[]) => void;

    // Hydrate from AsyncStorage on app launch
    hydrate: () => Promise<void>;

    // Check if a product is owned
    isOwned: (productId: string) => boolean;

    // Check if user has any premium content
    hasPremium: () => boolean;
}

type PremiumStore = PremiumState & PremiumActions;

// ── Persist helper ───────────────────────────
async function persistState(state: PremiumState) {
    try {
        const data = {
            allAdvisorsUnlocked: state.allAdvisorsUnlocked,
            goldThemeUnlocked: state.goldThemeUnlocked,
            extraSaveSlotsUnlocked: state.extraSaveSlotsUnlocked,
            noAdsUnlocked: state.noAdsUnlocked,
            bonusActionPoints: state.bonusActionPoints,
            purchaseHistory: state.purchaseHistory,
        };
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
        console.warn('[Premium] Persist failed:', e);
    }
}

// ── Store ────────────────────────────────────
export const usePremiumStore = create<PremiumStore>((set, get) => ({
    // ── Initial State ────────────────
    allAdvisorsUnlocked: false,
    goldThemeUnlocked: false,
    extraSaveSlotsUnlocked: false,
    noAdsUnlocked: false,
    bonusActionPoints: 0,
    purchaseHistory: [],
    isHydrated: false,

    // ── Unlock Non-Consumable ────────
    unlockProduct: (productId: string) => {
        set((state) => {
            const updates: Partial<PremiumState> = {
                purchaseHistory: [
                    ...state.purchaseHistory,
                    { productId, timestamp: Date.now() },
                ],
            };

            switch (productId) {
                case PRODUCT_IDS.ADVISOR_PACK:
                    updates.allAdvisorsUnlocked = true;
                    break;
                case PRODUCT_IDS.THEME_GOLD:
                    updates.goldThemeUnlocked = true;
                    break;
                case PRODUCT_IDS.SAVE_SLOTS:
                    updates.extraSaveSlotsUnlocked = true;
                    break;
                case PRODUCT_IDS.NO_ADS:
                    updates.noAdsUnlocked = true;
                    break;
                case PRODUCT_IDS.AP_REFILL:
                    updates.bonusActionPoints = (state.bonusActionPoints || 0) + 3;
                    break;
            }

            const newState = { ...state, ...updates };
            persistState(newState as PremiumState);
            return updates;
        });
    },

    // ── Consume AP Refill ────────────
    consumeAPRefill: () => {
        set((state) => {
            const newState = {
                ...state,
                bonusActionPoints: (state.bonusActionPoints || 0) + 3,
                purchaseHistory: [
                    ...state.purchaseHistory,
                    { productId: PRODUCT_IDS.AP_REFILL, timestamp: Date.now() },
                ],
            };
            persistState(newState as PremiumState);
            return { bonusActionPoints: newState.bonusActionPoints, purchaseHistory: newState.purchaseHistory };
        });
    },

    // ── Use Bonus AP ─────────────────
    useBonusAP: () => {
        const { bonusActionPoints } = get();
        if (bonusActionPoints > 0) {
            set((state) => {
                const updated = { ...state, bonusActionPoints: state.bonusActionPoints - 1 };
                persistState(updated as PremiumState);
                return { bonusActionPoints: updated.bonusActionPoints };
            });
            return true;
        }
        return false;
    },

    // ── Restore Multiple ─────────────
    restoreProducts: (productIds: string[]) => {
        set((state) => {
            const updates: Partial<PremiumState> = {};
            const newHistory = [...state.purchaseHistory];

            for (const id of productIds) {
                if (NON_CONSUMABLE_IDS.has(id)) {
                    switch (id) {
                        case PRODUCT_IDS.ADVISOR_PACK:
                            updates.allAdvisorsUnlocked = true;
                            break;
                        case PRODUCT_IDS.THEME_GOLD:
                            updates.goldThemeUnlocked = true;
                            break;
                        case PRODUCT_IDS.SAVE_SLOTS:
                            updates.extraSaveSlotsUnlocked = true;
                            break;
                        case PRODUCT_IDS.NO_ADS:
                            updates.noAdsUnlocked = true;
                            break;
                    }
                    // Only add to history if not already there
                    if (!newHistory.some(h => h.productId === id)) {
                        newHistory.push({ productId: id, timestamp: Date.now() });
                    }
                }
            }

            updates.purchaseHistory = newHistory;
            const newState = { ...state, ...updates };
            persistState(newState as PremiumState);
            return updates;
        });
    },

    // ── Hydrate from Disk ────────────
    hydrate: async () => {
        try {
            const json = await AsyncStorage.getItem(STORAGE_KEY);
            if (json) {
                const data = JSON.parse(json);
                set({
                    allAdvisorsUnlocked: data.allAdvisorsUnlocked ?? false,
                    goldThemeUnlocked: data.goldThemeUnlocked ?? false,
                    extraSaveSlotsUnlocked: data.extraSaveSlotsUnlocked ?? false,
                    noAdsUnlocked: data.noAdsUnlocked ?? false,
                    bonusActionPoints: data.bonusActionPoints ?? 0,
                    purchaseHistory: data.purchaseHistory ?? [],
                    isHydrated: true,
                });
            } else {
                set({ isHydrated: true });
            }
        } catch (e) {
            console.warn('[Premium] Hydrate failed:', e);
            set({ isHydrated: true });
        }
    },

    // ── Ownership Check ──────────────
    isOwned: (productId: string) => {
        const state = get();
        switch (productId) {
            case PRODUCT_IDS.ADVISOR_PACK:
                return state.allAdvisorsUnlocked;
            case PRODUCT_IDS.THEME_GOLD:
                return state.goldThemeUnlocked;
            case PRODUCT_IDS.SAVE_SLOTS:
                return state.extraSaveSlotsUnlocked;
            case PRODUCT_IDS.NO_ADS:
                return state.noAdsUnlocked;
            default:
                return false;
        }
    },

    // ── Has Any Premium ──────────────
    hasPremium: () => {
        const state = get();
        return (
            state.allAdvisorsUnlocked ||
            state.goldThemeUnlocked ||
            state.extraSaveSlotsUnlocked ||
            state.noAdsUnlocked
        );
    },
}));
