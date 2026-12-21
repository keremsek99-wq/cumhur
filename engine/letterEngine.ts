// ─────────────────────────────────────────
// Cumhur v2 — Letter Generator Engine
// Diplomatic letters based on game state
// ─────────────────────────────────────────

import { GameState, DiplomaticLetter, LetterOption, LetterType, clamp } from './types';

// ── Letter Templates ────────────────────

interface LetterTemplate {
    type: DiplomaticLetter['type'];
    titlePattern: string;
    contentPattern: string;
    triggerCondition: (state: GameState) => string | null; // returns countryId or null
    options: Omit<LetterOption, 'id'>[];
}

const LETTER_TEMPLATES: LetterTemplate[] = [
    {
        type: LetterType.TradeOffer,
        titlePattern: 'Ticaret Anlaşması Teklifi',
        contentPattern: 'Ekselansları, ülkelerimiz arasındaki ticari ilişkileri güçlendirmek için bir anlaşma teklif ediyoruz. Karşılıklı gümrük indirimleri ve serbest ticaret bölgeleri oluşturmayı öneriyoruz.',
        triggerCondition: (state: GameState) => {
            const candidate = state.diplomacy.countries.find(
                c => c.relation > 20 && !c.hasTradeAgreement && !c.isAtWar && !c.hasSanctions
            );
            return candidate?.countryId || null;
        },
        options: [
            { label: 'Kabul et', description: 'Ticaret anlaşması ekonomiyi destekler', effects: { economy: 3, foreignRelations: 5 } },
            { label: 'Ek şartlarla kabul et', description: 'Daha iyi koşullar iste', effects: { economy: 1, foreignRelations: 2 } },
            { label: 'Reddet', description: 'Bağımsızlığı koru', effects: { foreignRelations: -5 } },
        ],
    },
    {
        type: LetterType.Threat,
        titlePattern: 'Ciddi Uyarı',
        contentPattern: 'Hükümetinizin son eylemleri ciddi endişe yaratmaktadır. Bu yolda devam ederseniz ciddi sonuçlarla karşılaşacağınızı bildiririz. Diplomatik çözüm hâlâ mümkündür.',
        triggerCondition: (state: GameState) => {
            const hostile = state.diplomacy.countries.find(c => c.relation < -40 && !c.isAtWar);
            return hostile?.countryId || null;
        },
        options: [
            { label: 'Diplomasi ile karşılık ver', description: 'Gerilimi düşür', effects: { foreignRelations: 3, publicSupport: -3 } },
            { label: 'Sert yanıt gönder', description: 'Geri adım atma', effects: { publicSupport: 5, foreignRelations: -8 } },
            { label: 'Görmezden gel', description: 'Hiç yanıt verme', effects: { foreignRelations: -3 } },
        ],
    },
    {
        type: LetterType.Alliance,
        titlePattern: 'İttifak Teklifi',
        contentPattern: 'Ortak çıkarlarımız doğrultusunda stratejik bir ittifak kurmayı öneriyoruz. Bu ittifak askeri iş birliği, istihbarat paylaşımı ve karşılıklı savunma taahhüdünü kapsayacaktır.',
        triggerCondition: (state: GameState) => {
            const friend = state.diplomacy.countries.find(
                c => c.relation > 50 && !c.hasAlliance && c.hasTradeAgreement && !c.isAtWar && !c.hasSanctions
            );
            return friend?.countryId || null;
        },
        options: [
            { label: 'İttifak kur', description: 'Güçlü müttefik kazan', effects: { foreignRelations: 10, militaryLoyalty: 5 } },
            { label: 'Sınırlı iş birliği', description: 'Tam bağlanma', effects: { foreignRelations: 5 } },
            { label: 'Nazikçe reddet', description: 'Bağımsızlığı tercih et', effects: { foreignRelations: -5 } },
        ],
    },
    {
        type: LetterType.Sanction,
        titlePattern: 'Yaptırım Bildirimi',
        contentPattern: 'İnsan hakları ihlalleri ve demokratik gerileme gerekçesiyle ülkenize karşı ekonomik yaptırımlar uygulamaya başladık. Yaptırımlar ticari kısıtlamalar ve varlık dondurma içermektedir.',
        triggerCondition: (state: GameState) => {
            if (state.public.pressFreedom > 40 && state.political.corruption < 50) return null;
            const western = state.diplomacy.countries.find(
                c => ['usa', 'uk', 'germany', 'france'].includes(c.countryId) && c.relation < -20 && !c.hasSanctions
            );
            return western?.countryId || null;
        },
        options: [
            { label: 'Reformlara söz ver', description: 'Yaptırımları kaldırtmaya çalış', effects: { foreignRelations: 5, publicSupport: -5, corruption: -5 } },
            { label: 'Karşı yaptırım uygula', description: 'Misilleme yap', effects: { publicSupport: 5, foreignRelations: -10, economy: -5 } },
            { label: 'Sessiz kal', description: 'Zaman kazanmaya çalış', effects: { economy: -3 } },
        ],
    },
    {
        type: LetterType.Warning,
        titlePattern: 'Sınır Güvenliği Uyarısı',
        contentPattern: 'Sınır bölgesinde artan güvenlik tehditleri konusunda sizi bilgilendirmek istiyoruz. Ortak operasyonlar için koordinasyon öneriyoruz.',
        triggerCondition: (state: GameState) => {
            const neighbor = state.diplomacy.countries.find(
                c => ['syria', 'iran', 'greece'].includes(c.countryId) && c.relation < 0
            );
            return neighbor?.countryId || null;
        },
        options: [
            { label: 'Ortak operasyon öner', description: 'İş birliği yap', effects: { foreignRelations: 5, militaryLoyalty: 3 } },
            { label: 'Tek taraflı hareket et', description: 'Bağımsız operasyon düzenle', effects: { militaryLoyalty: 5, foreignRelations: -5 } },
            { label: 'İzlemeye devam et', description: 'Bekle ve gör', effects: {} },
        ],
    },
    {
        type: LetterType.Congratulation,
        titlePattern: 'Tebrik Mesajı',
        contentPattern: 'Seçimlerdeki zaferinizi tebrik ediyoruz. İlişkilerimizin daha da güçleneceğini umuyoruz. Karşılıklı saygı ve iş birliği temelinde çalışmaya hazırız.',
        triggerCondition: (state: GameState) => {
            // After winning election
            const lastElection = state.elections[state.elections.length - 1];
            if (lastElection && lastElection.won && lastElection.year === state.meta.currentYear) {
                const friendly = state.diplomacy.countries.find(c => c.relation > 30);
                return friendly?.countryId || null;
            }
            return null;
        },
        options: [
            { label: 'Sıcak karşılık ver', description: 'İlişkileri güçlendir', effects: { foreignRelations: 5 } },
            { label: 'Resmi teşekkür', description: 'Mesafeli ama kibar', effects: { foreignRelations: 2 } },
        ],
    },
];

// ── Generate Letters for Turn ───────────

export function generateLettersForTurn(state: GameState): DiplomaticLetter[] {
    const newLetters: DiplomaticLetter[] = [];
    const year = state.meta.currentYear;

    // Max 2 letters per turn
    let count = 0;

    for (const template of LETTER_TEMPLATES) {
        if (count >= 2) break;

        const countryId = template.triggerCondition(state);
        if (!countryId) continue;

        const country = state.diplomacy.countries.find(c => c.countryId === countryId);
        if (!country) continue;

        // Never stack identical unanswered offers. Give declined proposals a cooldown.
        const alreadyExists = state.letters.inbox.some(
            l => l.fromCountryId === countryId && l.type === template.type &&
                (!l.isReplied || l.year >= year - 2)
        );
        if (alreadyExists) continue;

        // Random chance (not every matching condition fires)
        if (Math.random() > 0.5) continue;

        const letter: DiplomaticLetter = {
            id: `letter_${year}_${countryId}_${template.type}`,
            fromCountryId: countryId,
            fromCountryName: country.name,
            fromFlag: country.flag,
            type: template.type,
            title: template.titlePattern,
            content: template.contentPattern,
            year,
            isRead: false,
            isReplied: false,
            options: template.options.map((opt, i) => ({
                ...opt,
                id: `opt_${i}`,
            })),
        };

        newLetters.push(letter);
        count++;
    }

    return newLetters;
}

// ── Apply Letter Reply Effects ──────────

export function isStaleOffer(state: GameState, letter: DiplomaticLetter): boolean {
    if (!letter.options.some(o => o.id.startsWith('opt_'))) return false;
    if (letter.type !== LetterType.TradeOffer && letter.type !== LetterType.Alliance) return false;
    const country = state.diplomacy.countries.find(c => c.countryId === letter.fromCountryId);
    return !country || country.hasSanctions || country.isAtWar ||
        (letter.type === LetterType.TradeOffer ? country.hasTradeAgreement : country.hasAlliance);
}

export function applyLetterReplyEffects(
    state: GameState,
    letterId: string,
    optionId: string
): GameState {
    const s = structuredClone(state);

    const letter = s.letters.inbox.find(l => l.id === letterId);
    if (!letter || letter.isReplied) return s;

    const option = letter.options.find(o => o.id === optionId);
    if (!option) return s;

    letter.isReplied = true;
    letter.isRead = true;
    s.letters.unreadCount = s.letters.inbox.filter(l => !l.isRead).length;
    if (isStaleOffer(s, letter)) return s;
    const country = s.diplomacy.countries.find(c => c.countryId === letter.fromCountryId);
    // Old offers can become stale if a treaty was signed in the cabinet.
    // The initial energy offer has named options and is not a new treaty.
    if (country && optionId.startsWith('opt_') && (
        letter.type === LetterType.TradeOffer || letter.type === LetterType.Alliance
    )) {
        if (letter.type === LetterType.TradeOffer) {
            if (optionId === 'opt_0' || optionId === 'opt_1') country.hasTradeAgreement = true;
        } else {
            if (optionId === 'opt_0') country.hasAlliance = true;
        }
    }

    // Apply effects
    const effects = option.effects;
    if (effects.economy) s.economy.score = clamp(s.economy.score + effects.economy, 0, 100);
    if (effects.publicSupport) s.political.publicSupport = clamp(s.political.publicSupport + effects.publicSupport, 0, 100);
    if (effects.foreignRelations) s.political.foreignRelations = clamp(s.political.foreignRelations + effects.foreignRelations, 0, 100);
    if (effects.militaryLoyalty) s.political.militaryLoyalty = clamp(s.political.militaryLoyalty + effects.militaryLoyalty, 0, 100);
    if (effects.corruption) s.political.corruption = clamp(s.political.corruption + effects.corruption, 0, 100);
    if (effects.stability) s.political.stability = clamp(s.political.stability + effects.stability, 0, 100);

    // Update relation with sending country
    if (country && effects.foreignRelations) {
        country.relation = clamp(country.relation + effects.foreignRelations, -100, 100);
    }

    return s;
}

// ── Master Letter Update (per turn) ─────

export function updateLetters(state: GameState): GameState {
    const s = structuredClone(state);

    // Generate new letters
    const newLetters = generateLettersForTurn(s);
    s.letters.inbox = [...s.letters.inbox, ...newLetters];
    // Remove very old letters (older than 5 years)
    s.letters.inbox = s.letters.inbox.filter(l => l.year >= s.meta.currentYear - 5);
    s.letters.unreadCount = s.letters.inbox.filter(l => !l.isRead).length;

    return s;
}
