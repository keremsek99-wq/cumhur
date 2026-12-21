import { AppState, Platform } from 'react-native';
import type { Purchase, PurchaseIOS } from 'expo-iap';
import {
  ARCHIVE_SKU, LEGACY_AP, deliverLegacyRefill, entitlements,
  loadLegacyBalance, permanentProducts, usePremiumStore,
} from '../store/premiumStore';

type IAP = typeof import('expo-iap');
type Listener = { remove(): void };
const { setState: update, getState: state } = usePremiumStore;
let api: IAP | undefined;
let foreground: Listener | undefined;
let listeners: Listener[] = [];
const finished = new Set<string>();

// Expo can emit the same purchase on the listener and the request promise.
// Serialize both paths with restore, foreground checks and teardown.
let queue = Promise.resolve();
function serial<T>(work: () => Promise<T>): Promise<T> {
  const result = queue.then(work);
  queue = result.then(() => undefined, () => undefined);
  return result;
}

function purchaseError(error: unknown) {
  if (state().hasArchive) return;
  const code = String((error as { code?: string })?.code ?? '')
    .toLowerCase().replace(/_/g, '-').replace(/^e-/, '');
  if (code === 'user-cancelled') {
    update({ note: 'Satın alma iptal edildi.' });
  } else if (code === 'deferred-payment' || code === 'pending') {
    update({ awaitingApproval: true, note: 'Onay bekleniyor. Arşiv onaydan sonra otomatik açılacak.' });
  } else {
    update({ note: 'İşlem doğrulanamadı. Ödeme yaptıysan satın alımlarını geri yükle.' });
  }
}

function isCurrent(item: Purchase): item is PurchaseIOS {
  return item.store === 'apple' && item.purchaseState === 'purchased' &&
    !!item.id && !('revocationDateIOS' in item && item.revocationDateIOS != null) &&
    !('expirationDateIOS' in item && item.expirationDateIOS != null && item.expirationDateIOS <= Date.now());
}

async function reconcile(iap: IAP, incoming?: Purchase) {
  // expo-iap 3.4.9 uses OpenIAP's checkVerified over Transaction.currentEntitlements.
  // Use the signed active set, never a purchase promise, as proof of ownership.
  const active = (await iap.getAvailablePurchases({
    onlyIncludeActiveItemsIOS: true, alsoPublishToEventListenerIOS: false,
  })).filter(p => permanentProducts.has(p.productId) && isCurrent(p));
  const ids = Array.from(new Set(active.map(p => p.productId)));
  const rights = entitlements(ids);
  if (rights.hasArchive !== state().hasArchive) update({ note: '' });
  update({ ...rights, ...(rights.hasArchive ? { awaitingApproval: false } : {}) });

  // On launch, OpenIAP stores verified unfinished transactions in its pending
  // snapshot without necessarily emitting a new purchase event.
  const pending = await iap.getPendingTransactionsIOS().catch(() => []);
  const deliveries = incoming ? [incoming, ...pending] : pending;
  for (const item of deliveries) {
    if (!isCurrent(item) || finished.has(item.id)) continue;
    const refill = item.productId === LEGACY_AP;
    if (!refill && !active.some(p => p.productId === item.productId && p.id === item.id)) continue;
    try {
      if (refill) await deliverLegacyRefill(item.id);
      await iap.finishTransaction({ purchase: item, isConsumable: refill });
      finished.add(item.id);
    } catch {
      // Keep verified access. StoreKit will redeliver the unfinished item.
      update({ note: 'İşlemin son adımı daha sonra tekrar denenecek.' });
    }
  }
  return ids;
}

async function connect(): Promise<IAP> {
  if (api) return api;
  if (Platform.OS !== 'ios') throw new Error('iOS only');
  // Keep the game usable on Expo Go and in web previews.
  const iap = await import('expo-iap');
  listeners.push(iap.purchaseUpdatedListener(purchase => {
    if (!permanentProducts.has(purchase.productId) && purchase.productId !== LEGACY_AP) return;
    if (purchase.purchaseState === 'pending') {
      purchaseError({ code: 'pending' });
      return;
    }
    void serial(async () => {
      if (api === iap) await reconcile(iap, purchase);
    }).catch(purchaseError);
  }));
  try {
    listeners.push(iap.purchaseErrorListener(error => {
      if (state().busy === 'buying' && (!error.productId || error.productId === ARCHIVE_SKU)) {
        purchaseError(error);
      }
    }));
    if (!await iap.initConnection()) throw new Error('StoreKit unavailable');
    api = iap;
    return iap;
  } catch (error) {
    listeners.splice(0).forEach(listener => listener.remove());
    throw error;
  }
}

async function refreshRights() {
  await loadLegacyBalance().catch(() => undefined);
  if (Platform.OS === 'ios') await reconcile(await connect());
}

export function initIAP() {
  if (!foreground && Platform.OS === 'ios') {
    foreground = AppState.addEventListener('change', next => {
      if (next === 'active') void serial(refreshRights).catch(() => undefined);
    });
  }
  // No AppStore.sync(), authentication prompt or catalog fetch during startup.
  return serial(refreshRights).then(() => true, () => false);
}

export function disconnectIAP() {
  foreground?.remove();
  foreground = undefined;
  return serial(async () => {
    listeners.splice(0).forEach(listener => listener.remove());
    const iap = api;
    api = undefined;
    finished.clear();
    await iap?.endConnection().catch(() => undefined);
  });
}

export async function refreshCatalog() {
  if (state().busy || Platform.OS !== 'ios') return;
  update({ busy: 'loading', price: null, note: state().awaitingApproval ? state().note : '' });
  try {
    await serial(async () => {
      const iap = await connect();
      await reconcile(iap);
      if (state().hasArchive) return;
      const products = await iap.fetchProducts({ skus: [ARCHIVE_SKU], type: 'in-app' });
      const archive = products?.find(p => p.id === ARCHIVE_SKU && p.type === 'in-app' &&
        p.platform === 'ios' && p.typeIOS === 'non-consumable');
      const price = archive?.displayPrice?.trim();
      if (!price) throw new Error('Missing non-consumable');
      update({ price });
    });
  } catch {
    if (!state().hasArchive && !state().awaitingApproval) {
      update({ note: 'App Store fiyatı şu anda alınamıyor.' });
    }
  } finally {
    update({ busy: null });
  }
}

export async function purchaseArchive() {
  const { busy, price, hasArchive, awaitingApproval } = state();
  if (busy || !price || hasArchive || awaitingApproval || Platform.OS !== 'ios') return;
  update({ busy: 'buying', note: '' });
  try {
    await serial(async () => {
      const iap = await connect();
      if (state().hasArchive) return;
      const result = await iap.requestPurchase({
        type: 'in-app',
        request: { apple: { sku: ARCHIVE_SKU, andDangerouslyFinishTransactionAutomatically: false } },
      });
      const item = (Array.isArray(result) ? result : [result]).find(p => p?.productId === ARCHIVE_SKU);
      if (item?.purchaseState === 'pending') {
        purchaseError({ code: 'pending' });
        return;
      }
      await reconcile(iap, item ?? undefined);
      if (!state().hasArchive && !state().note) purchaseError(null);
    });
  } catch (error) {
    // Some native versions reject with a generic error after a specific event.
    if (!state().note) purchaseError(error);
  } finally {
    update({ busy: null });
  }
}

export async function restorePurchases(): Promise<string[]> {
  if (state().busy) throw new Error('Mağazada devam eden bir işlem var.');
  update({ busy: 'restoring', note: '' });
  try {
    return await serial(async () => {
      const iap = await connect();
      // Explicit user action only. The library's restorePurchases helper swallows
      // sync failures, which must not be reported to players as an empty history.
      if (!await iap.syncIOS()) throw new Error('StoreKit sync failed');
      const ids = await reconcile(iap);
      update({ note: ids.length ? 'Satın alımların geri yüklendi.' :
        state().awaitingApproval ? 'Henüz onaylanan bir işlem yok.' :
        'Bu Apple Hesabında geri yüklenecek bir satın alma bulunamadı.' });
      return ids;
    });
  } catch {
    const message = 'Satın alımlar geri yüklenemedi. App Store bağlantını kontrol et.';
    update({ note: message });
    throw new Error(message);
  } finally {
    update({ busy: null });
  }
}
