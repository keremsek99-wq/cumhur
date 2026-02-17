// ─────────────────────────────────────────
// Cumhur — IAP Service
// expo-iap wrapper for StoreKit 2 / Play Billing
// ─────────────────────────────────────────

import { Platform } from 'react-native';

// ── Product ID Constants ─────────────────────
export const PRODUCT_IDS = {
    AP_REFILL: 'cumhur.ap.refill',
    ADVISOR_PACK: 'cumhur.advisor.pack',
    THEME_GOLD: 'cumhur.theme.dark.gold',
    SAVE_SLOTS: 'cumhur.save.slots',
    NO_ADS: 'cumhur.no.ads',
} as const;

export const ALL_PRODUCT_IDS = Object.values(PRODUCT_IDS);

export const CONSUMABLE_IDS: Set<string> = new Set([PRODUCT_IDS.AP_REFILL]);
export const NON_CONSUMABLE_IDS: Set<string> = new Set([
    PRODUCT_IDS.ADVISOR_PACK,
    PRODUCT_IDS.THEME_GOLD,
    PRODUCT_IDS.SAVE_SLOTS,
    PRODUCT_IDS.NO_ADS,
]);

// ── Product Metadata (for offline / simulator display) ──
export interface ProductInfo {
    id: string;
    title: string;
    description: string;
    price: string;
    icon: string;
    isConsumable: boolean;
}

export const PRODUCT_CATALOG: ProductInfo[] = [
    {
        id: PRODUCT_IDS.AP_REFILL,
        title: 'Aksiyon Puanı Takviyesi',
        description: '+3 aksiyon puanı — bir turda daha fazla hamle yapın',
        price: '₺34.99',
        icon: '⚡',
        isConsumable: true,
    },
    {
        id: PRODUCT_IDS.ADVISOR_PACK,
        title: 'Tüm Danışmanlar',
        description: 'Her danışmanı açın — tam strateji kontrolü',
        price: '₺99.99',
        icon: '🎖️',
        isConsumable: false,
    },
    {
        id: PRODUCT_IDS.THEME_GOLD,
        title: 'Altın Tema',
        description: 'Premium altın arayüz — cumhurbaşkanlığı estetiği',
        price: '₺69.99',
        icon: '✨',
        isConsumable: false,
    },
    {
        id: PRODUCT_IDS.SAVE_SLOTS,
        title: '5 Ek Kayıt Slotu',
        description: 'Daha fazla oyun kaydedin — farklı stratejiler deneyin',
        price: '₺69.99',
        icon: '💾',
        isConsumable: false,
    },
    {
        id: PRODUCT_IDS.NO_ADS,
        title: 'Reklamsız Deneyim',
        description: 'Tüm reklamları kaldırın — kesintisiz strateji',
        price: '₺129.99',
        icon: '🛡️',
        isConsumable: false,
    },
];

// ── IAP State ────────────────────────────────
let isConnected = false;
let storeProducts: any[] = [];

// ── Dynamic imports (expo-iap may not be available in Expo Go) ──
let iapModule: any = null;

async function getIAPModule() {
    if (iapModule) return iapModule;
    try {
        iapModule = await import('expo-iap');
        return iapModule;
    } catch (e) {
        console.warn('[IAP] expo-iap not available (Expo Go?):', e);
        return null;
    }
}

// ── Initialize IAP Connection ────────────────
export async function initIAP(): Promise<boolean> {
    try {
        const iap = await getIAPModule();
        if (!iap) {
            console.log('[IAP] Module not available, running in offline mode');
            return false;
        }

        await iap.setup();
        isConnected = true;
        console.log('[IAP] Connected to store');

        // Fetch products
        const products = await iap.getProducts(ALL_PRODUCT_IDS);
        storeProducts = products || [];
        console.log(`[IAP] Fetched ${storeProducts.length} products`);

        return true;
    } catch (e) {
        console.warn('[IAP] Init failed:', e);
        isConnected = false;
        return false;
    }
}

// ── Get Products ─────────────────────────────
export function getProducts(): ProductInfo[] {
    if (storeProducts.length > 0) {
        return storeProducts.map((p: any) => ({
            id: p.productId || p.id,
            title: p.title || p.localizedTitle || 'Unknown',
            description: p.description || p.localizedDescription || '',
            price: p.localizedPrice || p.price || '?',
            icon: PRODUCT_CATALOG.find(c => c.id === (p.productId || p.id))?.icon || '🎁',
            isConsumable: CONSUMABLE_IDS.has(p.productId || p.id),
        }));
    }
    // Fallback to static catalog
    return PRODUCT_CATALOG;
}

// ── Purchase Product ─────────────────────────
export async function purchaseProduct(productId: string): Promise<{ success: boolean; error?: string }> {
    try {
        const iap = await getIAPModule();
        if (!iap || !isConnected) {
            return { success: false, error: 'Mağaza bağlantısı kurulamadı' };
        }

        const purchase = await iap.requestPurchase({ sku: productId });

        if (purchase) {
            // For consumables, finish the transaction
            if (CONSUMABLE_IDS.has(productId)) {
                await iap.finishTransaction({ purchase, isConsumable: true });
            } else {
                await iap.finishTransaction({ purchase, isConsumable: false });
            }

            console.log(`[IAP] Purchase successful: ${productId}`);
            return { success: true };
        }

        return { success: false, error: 'Satın alma iptal edildi' };
    } catch (e: any) {
        console.warn('[IAP] Purchase failed:', e);

        // User cancelled
        if (e?.code === 'E_USER_CANCELLED' || e?.message?.includes('cancel')) {
            return { success: false, error: 'İptal edildi' };
        }

        return { success: false, error: e?.message || 'Satın alma başarısız' };
    }
}

// ── Restore Purchases ────────────────────────
export async function restorePurchases(): Promise<string[]> {
    try {
        const iap = await getIAPModule();
        if (!iap || !isConnected) {
            console.warn('[IAP] Cannot restore — not connected');
            return [];
        }

        const purchases = await iap.getAvailablePurchases();
        const restoredIds = (purchases || []).map((p: any) => p.productId || p.id);

        console.log(`[IAP] Restored ${restoredIds.length} purchases`);
        return restoredIds;
    } catch (e) {
        console.warn('[IAP] Restore failed:', e);
        return [];
    }
}

// ── Disconnect ───────────────────────────────
export async function disconnectIAP(): Promise<void> {
    try {
        if (isConnected) {
            // expo-iap handles cleanup automatically
            isConnected = false;
            console.log('[IAP] Disconnected');
        }
    } catch (e) {
        console.warn('[IAP] Disconnect error:', e);
    }
}

// ── Status ───────────────────────────────────
export function isIAPConnected(): boolean {
    return isConnected;
}
