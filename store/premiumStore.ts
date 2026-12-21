import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

export const ARCHIVE_SKU = 'cumhur.scenarios';
export const LEGACY_AP = 'cumhur.ap.refill';
const ADVISORS = 'cumhur.advisor.pack';
const GOLD = 'cumhur.theme.dark.gold';
const SLOTS = 'cumhur.save.slots';
const AD_FREE = 'cumhur.no.ads';
export const permanentProducts = new Set([ARCHIVE_SKU, ADVISORS, GOLD, SLOTS, AD_FREE]);

// Replace the whole entitlement snapshot, including an empty one after a refund.
// A legacy permanent purchase also gets the new scenarios without another charge.
export function entitlements(ids: string[]) {
  return {
    hasArchive: ids.some(id => permanentProducts.has(id)),
    allAdvisorsUnlocked: ids.includes(ADVISORS),
    goldThemeUnlocked: ids.includes(GOLD),
    extraSaveSlotsUnlocked: ids.includes(SLOTS),
    noAdsUnlocked: ids.includes(AD_FREE),
  };
}

interface Store extends ReturnType<typeof entitlements> {
  price: string | null;
  busy: 'loading' | 'buying' | 'restoring' | null;
  note: string;
  awaitingApproval: boolean;
  bonusActionPoints: number;
  useBonusAP: () => boolean;
  hasPremium: () => boolean;
}

export const usePremiumStore = create<Store>((set, get) => ({
  ...entitlements([]),
  price: null,
  busy: null,
  note: '',
  awaitingApproval: false,
  bonusActionPoints: 0,
  hasPremium: () => get().hasArchive,
  useBonusAP: () => {
    if (get().bonusActionPoints < 1) return false;
    set({ bonusActionPoints: get().bonusActionPoints - 1 });
    void writeBalance().catch(() => {
      usePremiumStore.setState({ note: 'Kalan hamleler bu cihaza kaydedilemedi.' });
    });
    return true;
  },
}));

// Only retired consumables need local persistence. StoreKit already keeps
// signed offline entitlements, so never read unlock flags from AsyncStorage.
const BALANCE_KEY = '@cumhur_legacy_ap_v1';
let delivered: string[] = [];
let loaded = false;
let saving = Promise.resolve();

export async function loadLegacyBalance() {
  if (loaded) return;
  const raw = (await AsyncStorage.getItem(BALANCE_KEY)) ??
    (await AsyncStorage.getItem('@cumhur_premium'));
  const data = JSON.parse(raw ?? '{}');
  const balance = data?.bonusActionPoints;
  delivered = Array.isArray(data?.delivered)
    ? data.delivered.filter((id: unknown) => typeof id === 'string') : [];
  usePremiumStore.setState({
    bonusActionPoints: Number.isSafeInteger(balance) && balance > 0 ? balance : 0,
  });
  loaded = true;
}

function writeBalance() {
  const data = JSON.stringify({ bonusActionPoints: usePremiumStore.getState().bonusActionPoints, delivered });
  saving = saving.catch(() => undefined).then(() => AsyncStorage.setItem(BALANCE_KEY, data));
  return saving;
}

// A purchase interrupted on an earlier version can still be waiting in StoreKit.
// Redelivery retries the write without crediting the same ID again.
export async function deliverLegacyRefill(id: string) {
  await loadLegacyBalance();
  if (!delivered.includes(id)) {
    delivered.push(id);
    usePremiumStore.setState(s => ({ bonusActionPoints: s.bonusActionPoints + 3 }));
  }
  await writeBalance();
}
