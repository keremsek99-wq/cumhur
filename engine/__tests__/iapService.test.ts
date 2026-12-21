import {
  disconnectIAP, initIAP, purchaseArchive, refreshCatalog, restorePurchases,
} from '../../services/iapService';
import { ARCHIVE_SKU, LEGACY_AP, entitlements, usePremiumStore } from '../../store/premiumStore';

jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
  AppState: { addEventListener: () => ({ remove() {} }) },
}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: async () => '{"hasArchive":true,"goldThemeUnlocked":true}',
  setItem: async () => undefined,
}));
jest.mock('expo-iap', () => mockKit);

const product = { id: ARCHIVE_SKU, type: 'in-app', platform: 'ios', typeIOS: 'non-consumable', displayPrice: '€2,99' };
const item = { id: '123', productId: ARCHIVE_SKU, store: 'apple', purchaseState: 'purchased' };
type Item = typeof item & { revocationDateIOS?: number };
let catalog: typeof product[];
let active: Item[];
let pending: Item[];
let acknowledgements: string[];
let requests: number;
let syncs: number;
let errorCode: string;
let syncOK: boolean;
let finishOK: boolean;
let deliver: (value: Item) => void;
const state = usePremiumStore.getState;

const mockKit = {
  initConnection: async () => true,
  endConnection: async () => true,
  fetchProducts: async () => catalog,
  purchaseUpdatedListener: (listener: typeof deliver) => {
    deliver = listener;
    return { remove() {} };
  },
  purchaseErrorListener: () => ({ remove() {} }),
  getAvailablePurchases: async () => active,
  getPendingTransactionsIOS: async () => pending,
  syncIOS: async () => { syncs++; return syncOK; },
  requestPurchase: async (args: { request: { apple: { sku: string } } }) => {
    requests++;
    expect(args.request.apple.sku).toBe(ARCHIVE_SKU);
    if (errorCode) throw { code: errorCode };
    deliver(item);
    return item;
  },
  finishTransaction: async ({ purchase }: { purchase: Item }) => {
    if (!finishOK) throw Error('Store temporarily unavailable');
    if (purchase.productId === ARCHIVE_SKU && !state().hasArchive) throw Error('Not delivered');
    acknowledgements.push(purchase.id);
  },
};

beforeEach(async () => {
  active = [];
  pending = [];
  catalog = [product];
  acknowledgements = [];
  requests = syncs = 0;
  syncOK = true;
  finishOK = true;
  errorCode = '';
  usePremiumStore.setState({
    ...entitlements([]), busy: null, note: '', price: null, awaitingApproval: false, bonusActionPoints: 0,
  });
  await initIAP();
});
afterEach(async () => { await disconnectIAP(); });

it('ignores writable local unlocks and never prompts for sync on launch', () => {
  expect(syncs).toBe(0);
  expect(state().hasArchive).toBe(false);
  expect(state().goldThemeUnlocked).toBe(false);
});

it('requires a matching permanent product and a localized App Store price', async () => {
  for (const override of [{ id: 'wrong' }, { typeIOS: 'consumable' }, { displayPrice: ' ' }]) {
    catalog = [{ ...product, ...override }];
    await refreshCatalog();
    await purchaseArchive();
    expect(state().price).toBe(null);
  }
  expect(requests).toBe(0);
  catalog = [product];
  await refreshCatalog();
  expect(state().price).toBe('€2,99');
});

it('does not grant or finish based on the purchase response alone', async () => {
  await refreshCatalog();
  await purchaseArchive();
  await initIAP();
  expect(requests).toBe(1);
  expect(state().hasArchive).toBe(false);
  expect(acknowledgements).toEqual([]);
});

it('deduplicates taps, the request promise, the event listener and unfinished redeliveries', async () => {
  await refreshCatalog();
  active = pending = [item];
  await Promise.all([purchaseArchive(), purchaseArchive()]);
  await initIAP();
  expect(requests).toBe(1);
  expect(state().hasArchive).toBe(true);
  expect(acknowledgements).toEqual(['123']);
});

it('never grants a pending, revoked, unrelated or non-Apple transaction', async () => {
  active = [
    { ...item, purchaseState: 'pending' }, { ...item, revocationDateIOS: 123 },
    { ...item, productId: 'unknown' }, { ...item, store: 'google' },
  ];
  expect(await restorePurchases()).toEqual([]);
  expect(state().hasArchive).toBe(false);
});

it('restores legacy purchases and removes access after a successful empty refresh', async () => {
  active = [{ ...item, productId: 'cumhur.theme.dark.gold' }];
  expect(await restorePurchases()).toEqual(['cumhur.theme.dark.gold']);
  expect(syncs).toBe(1);
  expect(state().hasArchive).toBe(true);
  expect(state().goldThemeUnlocked).toBe(true);
  active = [];
  syncOK = false;
  await expect(restorePurchases()).rejects.toThrow();
  expect(state().hasArchive).toBe(true);
  await initIAP();
  expect(state().hasArchive).toBe(false);
  expect(state().goldThemeUnlocked).toBe(false);
});

it('handles cancellation, Ask to Buy and subsequent approval outside the purchase screen', async () => {
  await refreshCatalog();
  errorCode = 'user-cancelled';
  await purchaseArchive();
  expect(state().awaitingApproval).toBe(false);
  expect(state().busy).toBe(null);
  errorCode = 'deferred-payment';
  await purchaseArchive();
  await purchaseArchive();
  expect(requests).toBe(2);
  expect(state().awaitingApproval).toBe(true);
  expect(state().hasArchive).toBe(false);
  active = [item];
  deliver(item);
  await initIAP();
  expect(state().awaitingApproval).toBe(false);
  expect(state().hasArchive).toBe(true);
  expect(acknowledgements).toEqual(['123']);
});

it('delivers an unfinished legacy refill once without granting premium', async () => {
  pending = [{ ...item, productId: LEGACY_AP, id: 'ap1' }];
  await initIAP();
  await disconnectIAP();
  await initIAP();
  expect(state().bonusActionPoints).toBe(3);
  expect(state().hasArchive).toBe(false);
});

it('keeps verified access and retries an unfinished acknowledgement without another charge', async () => {
  active = pending = [item];
  finishOK = false;
  await initIAP();
  expect(state().hasArchive).toBe(true);
  expect(acknowledgements).toEqual([]);
  finishOK = true;
  await initIAP();
  await purchaseArchive();
  expect(acknowledgements).toEqual(['123']);
  expect(requests).toBe(0);
});

it('allows restore with an empty product listing and no live price', async () => {
  catalog = [];
  await refreshCatalog();
  expect(state().price).toBe(null);
  active = [item];
  expect(await restorePurchases()).toEqual([ARCHIVE_SKU]);
  expect(state().hasArchive).toBe(true);
  expect(requests).toBe(0);
});
