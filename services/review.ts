import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform } from 'react-native';
import * as StoreReview from 'expo-store-review';
import { expo } from '../app.json';

const key = '@cumhur_review_request';
let inProgress = false;
export async function requestAfterTerm(stillReading: () => boolean) {
  if (inProgress || Platform.OS !== 'ios') return;
  inProgress = true;
  try {
    const last = JSON.parse(await AsyncStorage.getItem(key) ?? 'null');
    if (last && (last.version === expo.version || Date.now() - last.at < 120 * 86400000)) return;
    if (!(await StoreReview.isAvailableAsync()) || AppState.currentState !== 'active' || !stillReading()) return;
    await StoreReview.requestReview();
    // Apple decides whether anything is shown. Record an attempt, never a rating.
    await AsyncStorage.setItem(key, JSON.stringify({version: expo.version, at: Date.now()}));
  } catch { /* A failed prompt must not interrupt play. */ }
  finally { inProgress = false; }
}
