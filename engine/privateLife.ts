import { clamp, type GameState } from './types';

// Only answered messages take up space in a save. An unanswered call is never
// treated as a refusal, and never changes the national story or its journal.
const years = [2, 4, 7, 9, 11, 14] as const;
type Year = typeof years[number];
type Person = 'Ece' | 'Orhan';
export type PrivateAnswers = Partial<Record<Year, string>>;

export interface PrivateMoment {
    id: string;
    who: Person;
    role: string;
    text: string;
    choices: { id: string; label: string; hint: string }[];
    reply?: string;
}

const names = { publicSupport: 'Destek', stability: 'İstikrar', corruption: 'Yolsuzluk' };
type Changes = Partial<Record<keyof typeof names, number>>;

function answer(id: string, label: string, effects: Changes, reply: string) {
    return { id, label, effects, reply };
}

function call(who: Person, text: string, first: ReturnType<typeof answer>, second: ReturnType<typeof answer>) {
    return { who, text, choices: [first, second] };
}

// Each scene reads earlier answers only. The transcript, the offer shown on
// reload and the action applied by the store all come from the same branch.
function scene(year: Year, a: PrivateAnswers) {
    const familyOrder = a[4] === 'shop';
    const disclosed = a[7] === 'publish';
    const protectedOrhan = a[9] === 'shield';
    switch (year) {
        case 2:
            return call('Ece',
                'Annem matbaanın anahtarını yarın bana verecek. Orhan açılışa basını da çağırmış. Kurdeleyi birlikte keselim mi?',
                answer('photo', 'Yanında olacağım', { publicSupport: 2, corruption: 1 },
                    'Annem fotoğrafı kasanın üstüne astı. İkimizin de eli mürekkepli.'),
                answer('quiet', 'Kameralar gidince gelirim', { corruption: -1, publicSupport: -1 },
                    'Sana da bir anahtar yaptırdım. Arka kapıdan gelirsin.'));
        case 4: {
            const publicOpening = a[2] === 'photo';
            const privateOpening = a[2] === 'quiet';
            const pitch = publicOpening
                ? 'Gazeteler açılış fotoğrafınızı yine bastı. Ece afişlere yarı fiyat verdi. İşi ona verirsek “kardeşini kayırdı” diyecekler.'
                : privateOpening
                    ? 'Açılıştan bir fotoğrafınız bile yok. Afişleri yarı fiyatına mitinge yetiştirecek tek kişi Ece. Ama ikinci teklif almadık.'
                    : 'Afişler mitinge yetişmiyor. Ece işi yarı fiyatına bitirir. Ama ikinci teklif almadık.';
            return call('Orhan', pitch + ' Ne yapalım?',
                answer('shop', 'Ece’ye ver', { stability: 2, corruption: 3, publicSupport: publicOpening ? -3 : privateOpening ? 3 : 1 },
                    publicOpening ? 'İmzayı ben attım. Avans dekontuyla o fotoğraf şimdiden yan yana.'
                        : 'Afişler meydana yetişti. İmzayı ben attım. Avans parti hesabından çıktı.'),
                answer('bids', 'Teklifleri kurula bırak', { corruption: -2, stability: -2 },
                    'Başka bir matbaa kazandı. İl başkanları gecikmeyi bana yazdı.'));
        }
        case 7: {
            const exonerated = a[4] === 'bids';
            const headline = familyOrder ? '“Afişler aileye gitti.” Fiyatı yazmamışlar.'
                : exonerated ? 'Gazete afişleri benim bastığımı yazmış. Oysa işi başkası aldı.'
                : 'Gazetede adım çıktı. Partiden ne kadar iş aldığımı soruyorlar.';
            return call('Ece', headline + ' Orhan bekle diyor. Kayıtları göndereyim mi?',
                exonerated
                    ? answer('publish', 'Kurul kararını gönder', { publicSupport: 2, stability: -2 },
                        'Gazete düzeltme bastı. Orhan, “Keşke önce beni arasaydın” dedi.')
                    : answer('publish', 'Hesapları aç', { corruption: -2, publicSupport: -1 },
                        familyOrder ? 'Avans da haberde. Şimdi herkes Orhan’ın imzasını soruyor.'
                            : 'Hesapları yolladım. Muhabir şimdi partinin defterini istiyor.'),
                answer('wait', 'Orhan’ı dinle', { stability: 2, corruption: 2 },
                    'Muhabire dönmedim. Dükkânın telefonu bir türlü susmuyor.'));
        }
        case 9: {
            const opener = disclosed ? 'Ece belgeleri verdi. Şimdi bana hesap soruyorlar.'
                : a[7] === 'wait' ? 'Ece sözümü tuttu. Gazeteci bu sabah yine kapıdaydı.'
                : 'Partinin baskı giderleri yarın görüşülecek.';
            return call('Orhan', opener + ' Denetim bitene kadar yetkimi almak istiyorlar. Arkamda mısın?',
                answer('shield', 'Yetkin sende kalsın', { stability: 3, corruption: 2 },
                    'Grubu topladım. Yarın kürsüde yanında ben olacağım.'),
                answer('stepBack', 'Denetim bitene kadar çekil', { corruption: -2, stability: -3 },
                    'İmza yetkimi bıraktım. Grupta artık kendi adına konuşursun.'));
        }
        case 11: {
            const returning = a[2] === 'photo' ? 'O eski fotoğrafı kasanın üstünden indirdim.'
                : a[2] === 'quiet' ? 'Arka kapının anahtarı hâlâ sende mi?'
                : 'Annemin matbaasında son baskıyı yapıyoruz.';
            return call('Ece', returning + ' Dükkânı devrediyorum. Veda yemeğine Orhan’ı da çağırayım mı?',
                answer('invite', a[9] === 'stepBack' ? 'Çağır, barışalım' : 'Ona da yer aç', { stability: 2, publicSupport: -1 },
                    'Orhan geldi. Kameralar da. Annem ikinize bulaşık yıkattı.'),
                answer('family', 'Bu defa aile arasında', { publicSupport: 1, stability: -2 },
                    'Annem tabelayı indirdi. Son harfi sökmek için seni bekledik.'));
        }
        case 14: {
            const loyal = a[11] === 'invite' || (protectedOrhan && a[11] !== 'family');
            const exposed = familyOrder && !disclosed;
            const lead = exposed ? 'Afiş avansının dekontu sızdı. İmza benim, para Ece’nin hesabında.'
                : familyOrder ? 'Ece’nin açıkladığı avansı yine soruyorlar.'
                : a[4] === 'bids' ? 'Kurul tutanağı ortada ama afiş işini hâlâ Ece’ye soruyorlar.'
                : 'Bir muhabir parti harcamalarını ve Ece’nin matbaasını soruyor.';
            return call('Orhan', lead + (loyal ? ' Birlikte çıkalım mı?' : ' Bu defa kürsüye sen çıkacaksın.'),
                loyal
                    ? answer('together', 'Yanımda dur', { stability: 3, publicSupport: exposed ? -3 : -1 },
                        exposed ? 'Dekontu kameraya tuttum. Avansın hesabını artık ikimizden soruyorlar.'
                            : 'İlk soruyu sen aldın. Son mikrofon kapanana kadar yanındaydım.')
                    : answer('solo', 'Tek başıma yanıtlarım', { stability: 2, publicSupport: exposed ? -3 : -2 },
                        'Yayını evden izledim. Kürsüde ikinci mikrofonu boş bırakmışlar.'),
                a[11] === 'family'
                    ? answer('sister', 'Ece kendi adına konuşsun', { publicSupport: 3, stability: -3 },
                        'Ece eski tabelanın önünde konuştu. Partinin hazırladığı metni hiç açmadı.')
                    : answer('audit', 'Bütün partiyi denetlet', { publicSupport: 2, stability: -2 },
                        'Denetçiler ilk benim kapımı çaldı. Bu akşam grup toplantısı yok.'));
        }
    }
}

function current(state: GameState) {
    const turn = years.find(y => y === state.meta.yearsInPower);
    if (!turn || state.meta.gameOver) return null;
    const a = state.privateAnswers ?? {};
    const message = scene(turn, a);
    // Two slots of the same career can have different conversations in the same year.
    const prior = years.filter(y => y < turn).map(y => a[y] ?? '').join('.');
    const id = [state.meta.saveId, state.meta.currentYear - 1, turn, prior].join('/');
    const reply = message.choices.find(c => c.id === a[turn])?.reply;
    return { ...message, turn, id, reply };
}

export function privateMoment(state: GameState): PrivateMoment | null {
    const message = current(state);
    if (!message) return null;
    const { id, who, text, choices, reply } = message;
    return {
        id, who, text, reply, role: who === 'Ece' ? 'Kız kardeşin' : 'Partideki yardımcın',
        choices: choices.map(c => ({
            id: c.id, label: c.label,
            hint: (Object.keys(c.effects) as (keyof Changes)[]).map(key => {
                const before = state.political[key];
                const n = Math.round(clamp(before + c.effects[key]!, 0, 100)) - Math.round(before);
                return names[key] + ' ' + (n > 0 ? '+' : '') + n;
            }).join(' · '),
        })),
    };
}

export function applyPrivateAnswer(state: GameState, momentId: string, choiceId: string): GameState {
    const message = current(state);
    if (!message || message.reply || message.id !== momentId) return state;
    const choice = message.choices.find(c => c.id === choiceId);
    if (!choice) return state;
    const next = structuredClone(state);
    next.privateAnswers = { ...state.privateAnswers, [message.turn]: choiceId };
    // Year-end metrics and any election have been sealed. Only live values change.
    for (const key of Object.keys(choice.effects) as (keyof Changes)[]) {
        next.political[key] = clamp(state.political[key] + choice.effects[key]!, 0, 100);
    }
    next.public.support = next.political.publicSupport;
    return next;
}

export function privateHistory(state: GameState) {
    const a = state.privateAnswers ?? {};
    // On the newspaper, the calendar already points at next year. On an ending
    // it still points at the last completed year (including voluntary retirement).
    const first = state.meta.currentYear - state.meta.yearsInPower + Number(state.meta.gameOver);
    return years.flatMap(turn => {
        if (!a[turn] || turn > state.meta.yearsInPower) return [];
        const message = scene(turn, a);
        const choice = message.choices.find(c => c.id === a[turn]);
        return choice ? [{ year: first + turn - 1, who: message.who, choice: choice.label, reply: choice.reply }] : [];
    });
}

export function privateSummary(state: GameState): string | null {
    const a = state.privateAnswers;
    if (!a) return null;
    switch (a[14]) {
        case 'together': return 'Orhan son mikrofona kadar yanında kaldı.';
        case 'solo': return 'Son basın toplantısında Orhan’ın mikrofonu boş kaldı.';
        case 'sister': return 'Ece kendi sözlerini seçti. Partinin metni cebinde kaldı.';
        case 'audit': return 'Partinin defterleri açıldı. İlk ifadeyi Orhan verdi.';
    }
    if (a[11] === 'invite') return 'Ece’nin veda yemeğinde Orhan’la yan yana bulaşık yıkadın.';
    if (a[11] === 'family') return 'Matbaanın tabelasındaki son harfi ailece indirdiniz.';
    if (a[9] === 'shield') return 'Orhan’ın imza yetkisini korudun. O da kürsüde yanına geçti.';
    if (a[9] === 'stepBack') return 'Orhan imza yetkisini bıraktı. Parti grubunda yalnız kaldın.';
    if (a[7] === 'wait') return 'Ece, Orhan’ın sözüyle muhabiri yanıtsız bıraktı.';
    if (a[7] === 'publish') return 'Ece matbaa haberine elindeki belgelerle yanıt verdi.';
    if (a[4] === 'shop') return 'Seçim afişlerini kardeşinin matbaası bastı.';
    if (a[4] === 'bids') return 'Partinin afişleri için kurul başka bir matbaayı seçti.';
    if (a[2] === 'photo') return 'Ece, açılış fotoğrafınızı kasanın üstüne astı.';
    if (a[2] === 'quiet') return 'Ece sana matbaanın arka kapısının anahtarını verdi.';
    return null;
}
