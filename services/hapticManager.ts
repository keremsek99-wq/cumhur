// ─────────────────────────────────────────
// Cumhur — Haptic Manager
// Vibration feedback for actions & danger
// ─────────────────────────────────────────

import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

let enabled = true;

/** Light tap for button press */
export function hapticTap() {
    if (!enabled || Platform.OS === 'web') return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
}

/** Medium impact for decisions */
export function hapticDecision() {
    if (!enabled || Platform.OS === 'web') return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
}

/** Success notification */
export function hapticSuccess() {
    if (!enabled || Platform.OS === 'web') return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => { });
}

/** Warning vibration */
export function hapticWarning() {
    if (!enabled || Platform.OS === 'web') return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => { });
}

/** Danger — triple heavy impact burst */
export function hapticDanger() {
    if (!enabled || Platform.OS === 'web') return;
    const burst = async () => {
        try {
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => { }), 100);
            setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => { }), 200);
        } catch { }
    };
    burst();
}

/** Toggle haptics on/off */
export function setHapticsEnabled(val: boolean) {
    enabled = val;
}

export function isHapticsEnabled() {
    return enabled;
}
