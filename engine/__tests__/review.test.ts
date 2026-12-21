import AsyncStorage from '@react-native-async-storage/async-storage';
import {AppState} from 'react-native';
import * as StoreReview from 'expo-store-review';
import {requestAfterTerm} from '../../services/review';

jest.mock('react-native', () => ({Platform: {OS: 'ios'}, AppState: {currentState: 'active'}}));
jest.mock('expo-store-review', () => ({
  isAvailableAsync: jest.fn(async () => true),
  requestReview: jest.fn(async () => undefined),
}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
}));

beforeEach(() => {
  jest.clearAllMocks();
  AppState.currentState = 'active';
});

test('no prompt after navigation away, backgrounding, or a failed StoreKit availability check', async () => {
  await requestAfterTerm(() => false);
  AppState.currentState = 'background';
  await requestAfterTerm(() => true);
  AppState.currentState = 'active';
  jest.mocked(StoreReview.isAvailableAsync).mockResolvedValueOnce(false);
  await requestAfterTerm(() => true);
  expect(StoreReview.requestReview).not.toHaveBeenCalled();
});

test('a previous request prevents the same version and a 120 day cooldown spans upgrades', async () => {
  jest.mocked(AsyncStorage.getItem)
    .mockResolvedValueOnce(JSON.stringify({version: require('../../app.json').expo.version, at: 0}))
    .mockResolvedValueOnce(JSON.stringify({version: '0.1',at: Date.now()}));
  await requestAfterTerm(() => true);
  await requestAfterTerm(() => true);
  expect(StoreReview.requestReview).not.toHaveBeenCalled();
});

test('concurrent requests are collapsed to one attempt', async () => {
  await Promise.all([requestAfterTerm(() => true),requestAfterTerm(() => true)]);
  expect(StoreReview.requestReview).toHaveBeenCalledTimes(1);
  expect(AsyncStorage.setItem).toHaveBeenCalledTimes(1);
});
