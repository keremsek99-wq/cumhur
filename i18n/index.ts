// ─────────────────────────────────────────
// Cumhur — i18n (TR + EN support)
// ─────────────────────────────────────────

import { TR } from './tr';

export type Translations = typeof TR;

let currentLanguage: 'tr' | 'en' = 'tr';

/** Set active language */
export function setLanguage(lang: 'tr' | 'en') {
    currentLanguage = lang;
}

/** Get current language */
export function getLanguage(): 'tr' | 'en' {
    return currentLanguage;
}

/** Tüm ekranlarda kullanılan hook */
export function useTranslation() {
    // Currently only TR is implemented — EN placeholder returns TR
    return { t: TR, lang: currentLanguage };
}

/** Hook dışında kullanım */
export function getTranslations(): Translations {
    return TR;
}
