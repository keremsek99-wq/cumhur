import { BALANCE } from './balanceConfig';
import { EventCategory } from './types';
import type { EventChoice, GameEvent, GameState } from './types';

export type CampaignId = 'mandate' | 'blackout' | 'press';

export interface JournalEntry {
    year: number;
    eventId: string;
    choiceId: string;
    title: string;
    choice: string;
    consequence: string;
    delta: number;
}

export interface CampaignProgress {
    id: CampaignId;
    progress: number;
    journal: JournalEntry[];
    outcome: 'active' | 'kept' | 'broken';
}

interface CampaignSpec {
    title: string;
    description: string;
    goal: string;
    unit: string;
    target: number;
}

export const CAMPAIGNS: Record<CampaignId, CampaignSpec> = {
    mandate: {
        title: 'İlk İmza',
        description: 'Kaya ailesi yarın taşınıyor. Bu gece imzanı bekliyorlar.',
        goal: '1.000 aileye beş yıllık kira güvencesi ver.',
        unit: 'aile',
        target: 1000,
    },
    blackout: {
        title: 'Karanlık Şehir',
        description: 'Şebeke çöktü. Hangi sokağın ışığı önce yanacak?',
        goal: '12 mahalleye yedek elektrik hattı kur.',
        unit: 'mahalle',
        target: 12,
    },
    press: {
        title: 'Son Baskı',
        description: 'Bir hastane için iki kez ödeme yapılmış. İmza tanıdık.',
        goal: '10 ihale belgesini doğrulatıp yayımla.',
        unit: 'belge',
        target: 10,
    },
};

// The event and its choices may be saved mid-turn. Keep them plain JSON.
interface StoryChoice extends EventChoice {
    pledgeDelta: number;
    consequence: string;
}

function option(
    id: string, label: string, description: string, pledgeDelta: number,
    immediateEffects: Record<string, number>, consequence: string,
): StoryChoice {
    return { id, label, description, pledgeDelta, immediateEffects, consequence, hiddenEffects: [] };
}

function scene(category: EventCategory, title: string, description: string, ...choices: StoryChoice[]) {
    return { category, title, description, choices };
}

type Chapter = (progress: CampaignProgress) => ReturnType<typeof scene>;
type Term = [Chapter, Chapter, Chapter, Chapter, Chapter];

const mandate: Term = [
    () => scene(EventCategory.EconomicCrisis, 'Kira ikiye katlandı',
        'Kaya ailesi yarın evi boşaltacak. Duru, mutfak duvarındaki boy çizgilerini bir kâğıda geçiriyor. Annesi telefonda bekliyor.',
        option('guarantee', 'Kiraya kefil ol', 'Aileler evlerinde kalır. Farkı Hazine öder.', 300,
            { publicSupport: 7, economy: -6 }, 'Nakliye kamyonu boş döndü. Duru kâğıdı çekmeceye kaldırdı.'),
        option('flats', 'Boş lojmanları aç', 'Masraf az. Yeni evler şehrin dışında.', 100,
            { economy: 4, publicSupport: -3 }, 'Kaya ailesi anahtarı aldı. Duru okula artık iki otobüsle gidiyor.')),

    p => p.journal[0].choiceId === 'guarantee'
        ? scene(EventCategory.CorruptionScandal, 'Aynı kapı, üç kira',
            'Kira garantisi duyulunca başvurular yağdı. Duru’nun annesi kendi adresine kayıtlı iki yabancı aile daha buldu.',
            option('audit', 'Tapu kayıtlarını karşılaştır', 'Ödemeler bekler. Sahte başvurular ayıklanır.', 100,
                { corruption: -7, publicSupport: -3 }, 'Duru’nun annesi itiraz masasındaki ilk gönüllü oldu.'),
            option('fast', 'Beyanla ödeme yap', 'Kışı kaçırmazsın. Denetim seneye kalır.', 300,
                { publicSupport: 6, corruption: 7 }, 'Taşınma kuyruğu kısaldı. Aynı kapıya hâlâ üç zarf geliyor.'))
        : scene(EventCategory.PublicProtest, 'Saat 05.40',
            'Duru’nun ilk otobüsü dolu geçti. Lojmanlardaki veliler durağa okul sıraları taşıdı. Belediye bir çözüm istiyor.',
            option('bus', 'Servis hattı kur', 'Ulaşım bütçesini artır. Yeni blokları da aç.', 200,
                { economy: -4, publicSupport: 7 }, 'Duru ilk kez gün doğduktan sonra yola çıktı.'),
            option('work', 'İş yerlerine ev tahsis et', 'Fabrikalar kirayı paylaşır. Sırayı onlar belirler.', 350,
                { economy: 5, corruption: 5, publicSupport: -4 }, 'Fabrika işçileri taşındı. İşsiz kalanlar listeye bile giremedi.')),

    p => scene(EventCategory.Opportunity, 'Eski iplik fabrikası',
        p.journal[1].choiceId === 'fast'
            ? 'Çifte ödemeler inşaat fonunu tüketti. Bir şirket, fabrikanın avlusuna AVM kurma izni karşılığında ev yapacak.'
            : 'Boş fabrikada konut için yer var. Bir şirket, avluya AVM kurma izni karşılığında masrafı üstlenecek.',
        option('mall', 'Şirkete izin ver', 'İş hızlanır. Mahalle tek oyun alanını kaybeder.', 300,
            { economy: 6, publicSupport: -6, corruption: 4 }, 'İlk anahtarlar dağıtıldı. Çocuklar artık otoparkta top oynuyor.'),
        option('cooperative', 'Kooperatife devret', 'Avlu korunur. İlk blok için kamu kredisi gerekir.', 200,
            { economy: p.journal[1].choiceId === 'fast' ? -8 : -4, corruption: -4, publicSupport: 4 },
            'İplik fabrikasının ustaları bu kez kendi evlerinin çatısını örttü.'),
        option('sell', 'Arsayı sat', 'Geliri bütçeye aktar. Bu yıl yeni sözleşme yok.', 0,
            { economy: 9, publicSupport: -5 }, 'Eski fabrika kapısındaki başvuru listesi indirildi.')),

    p => scene(EventCategory.CorruptionScandal, 'Listenin ilk sırası',
        'Bir bakanın yeğeni sıra beklemeden ev aldı. Duru’nun annesi canlı yayında kendi başvuru numarasını okuyor.',
        option('draw', 'Canlı kura çek', 'Tahsisleri yeniden yap. Teslimler gecikir.', 150,
            { corruption: -7, stability: -4, publicSupport: 4 }, 'Kurada ilk isim, evraklarını üç kez kaybeden gece bekçisiydi.'),
        p.journal[2].choiceId === 'cooperative'
            ? option('union', 'Kooperatife oy verdir', 'Ortaklar boş evleri açar. Bakan istifa eder.', 300,
                { stability: -6, corruption: -5 }, 'İlk oyu eski vardiya amiri verdi. Bakan kapıdan geri döndü.')
            : option('minister', 'Bakanın listesine dokunma', 'İnşaat sürer. Kime ev verildiği gizli kalır.', 300,
                { corruption: 8, stability: 5, publicSupport: -3 }, 'Bakan kurdeleyi kesti. Bekleyenler anahtarlıklarını yere bıraktı.')),

    p => scene(EventCategory.ElectionSeason, 'Bir çizgi daha',
        p.journal[0].choiceId === 'guarantee'
            ? 'Duru aynı duvarda dört çizgi daha gösteriyor. “Biz kaldık. Peki sıradakiler?” Seçimden önce son sözleşmeler önünde.'
            : 'Duru eski boy çizgilerini lojmanın duvarına kopyaladı. “Biz yerleştik. Sıradakiler?” Bugün son sözleşme günü.',
        option('fund', 'Beş yıllık fonu aç', 'Yeni kiraları üstlen. Borç gelecek döneme kalır.', 350,
            { economy: -8, publicSupport: 2 }, 'Duru, yeni komşusunun adını ilk kez apartman zilinde okudu.'),
        p.journal[3].choiceId === 'draw'
            ? option('reserve', 'Kura yedeklerini çağır', 'Vazgeçilen evleri bekleyenlere ver.', 200,
                { corruption: -3, economy: -1 }, 'Sıranın kendisine gelmeyeceğini sanan bir hemşire nöbette anahtar aldı.')
            : option('vacant', 'Boş evleri kirala', 'Kabul eden ev sahiplerine vergi indirimi ver.', 100,
                { economy: 3, corruption: 2 }, 'Aylarca kapalı kalan üst kattaki daireye bir aile taşındı.'),
        option('close', 'Yeni başvuruları durdur', 'Mevcut sözleşmeleri koru. Kalan ödeneği geri al.', 0,
            { economy: 7, publicSupport: -4 }, 'Başvuru masası kapandı. Duru’nun annesi numaratörü fişten çekti.')),
];

const blackout: Term = [
    () => scene(EventCategory.EconomicCrisis, 'Sadece bir trafo',
        'Saat 02.13. Şehir karanlık. Belediye teknisyeni Cem telsizde. “Hastanenin pili kırk dakika dayanır. Fabrikada da gece vardiyası var.”',
        option('clinic', 'Hastane hattını kur', 'Yoğun bakım güvene alınır. Üretim durur.', 2,
            { publicSupport: 7, economy: -6 }, 'Kuvözlerin ışığı yandı. Gece vardiyası ücret alamadan dağıldı.'),
        option('mill', 'Sanayiyi besle', 'Hastane için seyyar jeneratör gönder.', 3,
            { economy: 7, publicSupport: -6 }, 'Fabrika çalıştı. Cem hastanede sabaha kadar mazot taşıdı.')),

    p => p.journal[0].choiceId === 'clinic'
        ? scene(EventCategory.PublicProtest, 'Vardiya kapıda',
            'Ücretini alamayan işçiler belediye önünde. Fabrika sahibi, ucuz elektrik karşılığında yeni hatlar döşemeyi öneriyor.',
            option('discount', 'Tarife indirimi ver', 'Fabrika hat çeker. Maliyet evlere yansır.', 4,
                { economy: 3, publicSupport: -6 }, 'İşçiler işbaşı yaptı. İlk faturalar gelince bu kez aileler kapıya dayandı.'),
            option('crew', 'İşçileri belediyeye al', 'Montaj ekibi kur. Eğitim bir kış sürer.', 1,
                { economy: -3, publicSupport: 4 }, 'Cem’in atölyesinde ilk sınavı gece vardiyasının ustabaşı geçti.'))
        : scene(EventCategory.CorruptionScandal, 'Mazot makbuzu',
            'Cem’in taşıdığı yakıtın iki katı fatura edilmiş. Tedarikçi, soruşturma açılırsa hastaneye bir daha yakıt vermeyecek.',
            option('inquiry', 'Faturayı savcıya ver', 'Acil yakıtı komşu belediyeden al.', 1,
                { corruption: -8, economy: -3, publicSupport: 4 }, 'Cem ifade verirken komşu ilçenin tankeri hastaneye yanaştı.'),
            option('settle', 'Hat karşılığında uzlaş', 'Şirket borcunu kablo döşeyerek kapatır.', 3,
                { corruption: 8, stability: 4, publicSupport: -2 }, 'Cem’in makbuzu dosyadan çıktı. Tedarikçi yeni ihaleyi de aldı.')),

    p => scene(EventCategory.NaturalDisaster, 'Su yükseliyor',
        'Taşkın, iki belediyenin ortak dağıtım merkezine ulaştı. Cem’in ekibi çatıya çıktı. Yeni hatları nereye taşıyacaksın?',
        option('ridge', 'Sırta yeni merkez kur', 'Yüksekte ve güvenli. Kamulaştırma pahalı.', 3,
            { economy: -6, publicSupport: 5 }, 'Cem bu kez şalteri kuru ellerle kaldırdı.'),
        p.journal[1].choiceId === 'crew'
            ? option('local', 'Yeni ekibi sahaya sür', 'Eğittiğin işçiler çatılara küçük merkezler kurar.', 4,
                { economy: -2, stability: 3 }, 'Dün fabrikada çalışan ekip bu gece iki ilçeyi besledi.')
            : option('private', 'Özel şebekeyi kirala', 'İlk yıl ucuz. Bakım hakkı şirkette kalır.', 2,
                { economy: 5, corruption: 4, publicSupport: -3 }, 'Cem dağıtım odasının kapısında kaldı. Kilidi şirket değiştirmiş.'),
        option('patch', 'Mevcut merkezi onar', 'Yalnızca ana hattı kurtar. Yedekler beklesin.', 0,
            { economy: 7, stability: -5, publicSupport: -3 }, 'Su çekilince hat açıldı. Duvarlarda geçen kışın su izi de vardı.')),

    p => scene(EventCategory.ForeignPressure, 'Kablo yolda kaldı',
        p.journal[2].choiceId === 'private'
            ? 'Bakımı alan şirket ithal kablo kullanıyor. Limanda bekleyen mal için döviz garantisi istiyor.'
            : 'Yeni hatların kablosu gümrükte bekliyor. Tedarikçi ödeme için döviz garantisi istiyor.',
        option('import', 'Döviz garantisi ver', 'Makaraları hemen çıkar. Kur riski devlette.', 4,
            { economy: -7, foreignRelations: 5 }, 'Limanda bekleyen kamyonlar gece yarısı mahallelere girdi.'),
        option('recycle', 'Hurda bakırı işle', 'Yerli üretim başlar. İlk teslimat küçük.', 1,
            { economy: 6, foreignRelations: -4 }, 'Cem’in söktüğü eski telefon telleri yeni kabloya dönüştü.')),

    p => scene(EventCategory.ElectionSeason, 'Saat yine 02.13',
        p.journal[0].choiceId === 'clinic'
            ? 'Cem bu kez fabrikadan arıyor. “Hastane kendi hattında. Bu gece vardiyayı da bitirebilir miyiz?”'
            : 'Cem hastanenin önünde. “Dört yıl önce burada mazot taşıdım. Bu gece jeneratörü kaldırabilecek miyiz?”',
        option('ring', 'Şehir halkasını tamamla', 'İki belediyenin hatlarını birleştir. Borcu üstlen.', 4,
            { economy: -8, stability: 4 }, 'Cem telsizi kapattı. Sabahı yıllar sonra ilk kez evde karşıladı.'),
        p.journal[3].choiceId === 'recycle'
            ? option('copper', 'İkinci parti bakırı kullan', 'Geri dönüşüm tesisi artık tam kapasitede.', 3,
                { economy: 3, publicSupport: -2 }, 'Atölyedeki son makara Cem’in sokağına yetti.')
            : option('priority', 'Sadece ana hattı bağla', 'İstenen bölgeyi yedekle. Kalan kabloyu sakla.', 1,
                { economy: 3, publicSupport: -5 }, 'Cem’in aradığı sokak aydınlandı. Yan sokak hâlâ karanlık.'),
        option('fuel', 'Bir gece yakıt dağıt', 'Geceyi kurtar. Kalıcı hat kurulmaz.', 0,
            { economy: -2, publicSupport: 2 }, 'Sabah mazot bitti. Jeneratör sırası yeniden başladı.')),
];

const press: Term = [
    () => scene(EventCategory.CorruptionScandal, 'İki kez açılan hastane',
        'Muhabir Selin’in masasında aynı binaya ait iki açılış faturası var. Birinde kampanya saymanının imzası duruyor. Baskıya on dakika kaldı.',
        option('redact', 'İsimleri gizleyerek yayımla', 'Kaynağı koru. Yalnızca ilk faturayı doğrulat.', 1,
            { publicSupport: 6, corruption: -3, mediaControl: -3 }, 'Selin’in telefonu çaldı. “Adımı sakladınız. Defter de bende.”'),
        option('full', 'İki faturayı da açıkla', 'Saymanın imzası ve memurun adı görünür.', 2,
            { stability: -6, corruption: -6, publicSupport: 5 }, 'Sayman istifa etti. Evrakı getiren memurun masası sabaha boşaldı.')),

    p => p.journal[0].choiceId === 'redact'
        ? scene(EventCategory.Opportunity, 'Mavi defter',
            'İhbarcı, ödemelerin işlendiği defteri getirdi. Şartı, ailesiyle birlikte başka bir şehre atanmak.',
            option('witness', 'Tanığı koru', 'Bağımsız denetçi defteri teslim alır.', 3,
                { economy: -4, corruption: -5, mediaControl: -4, publicSupport: 2 }, 'Memur ilk duruşmaya uzaktan bağlandı. Selin üç dekontu doğruladı.'),
            option('sample', 'Tek dekontla yetin', 'Atamayı reddet. Kalan kayıtlar memurda kalır.', 1,
                { stability: 6, publicSupport: -3 }, 'Memur defteri koltuğunun altına sıkıştırıp son otobüse bindi.'))
        : scene(EventCategory.DeepStateMove, 'Boş masa',
            'Açığa alınan memurun çekmecesi mühürlü. Selin, defterin orada olduğunu söylüyor. Bakanlık arşivi taşımak üzere.',
            option('court', 'Mahkemeden izin al', 'Arşiv yerinde kalır. Bakan karşı çıkar.', 3,
                { stability: -6, corruption: -6, publicSupport: -2 }, 'Zabıt kâtibi defterin arasından üç banka makbuzu çıkardı.'),
            option('ministry', 'Bakanın raporunu bekle', 'Kabine korunur. Sadece bir ek yayımlanır.', 1,
                { stability: 6, corruption: 4 }, 'Selin’in önüne tek sayfa koydular. Ekler kutuyla birlikte kayboldu.')),

    p => scene(EventCategory.PublicProtest, 'Duvarın öte yanı',
        'Selin, hastanenin açılış fotoğrafını bugünkü koridorla karşılaştırdı. Fotoğraftaki çocuk servisi yerinde bir duvar var.',
        option('visit', 'Heyeti hastaneye gönder', 'İnşaat durur. Plan ve iki hakediş incelenir.', 3,
            { economy: -6, corruption: -5, publicSupport: 4 }, 'Heyet boş arsaya açılan kapıyı buldu. İlk fotoğrafı bir hemşire çekti.'),
        option('finish', 'Önce servisi aç', 'Hastalar yatak bulur. İnceleme gecikir.', 1,
            { economy: -3, publicSupport: 6 }, 'İlk hasta kabul edildi. Selin kapıda yalnızca ruhsatı görebildi.'),
        p.journal[1].choiceId === 'witness' || p.journal[1].choiceId === 'court'
            ? option('ledger', 'Defterdeki ustayı bul', 'Usta vardiya çizelgelerini teslim eder.', 2,
                { economy: 4, mediaControl: -4 }, 'Ustanın çizelgesinde açılış günü çalışan tek bir işçi yoktu.')
            : option('deny', 'Dosyayı kapat', 'İnşaatçıya süre tanı. Meclis gündemi değişir.', 0,
                { mediaControl: 7, publicSupport: -6 }, 'Aileler duvara boş hasta bileklikleri astı.')),

    p => scene(EventCategory.CorruptionScandal, 'Tarihsiz mühür',
        p.journal[2].choiceId === 'visit'
            ? 'Heyetin bulduğu arsayı satan şirket üç yeni belge yolladı. Selin bir mühürde tarih olmadığını fark etti.'
            : 'Yüklenici üç yeni belge yolladı. Selin bir mühürde tarih olmadığını fark etti. Gazete tekzip baskısı altında.',
        option('expert', 'Bağımsız bilirkişi çağır', 'Asılları karşılaştır. İncelemeyi kamu karşılar.', 2,
            { economy: -4, corruption: -4, foreignRelations: 3 }, 'Bilirkişi sahte mührü ayırdı. Selin iki asıl belgeyi bastı.'),
        option('delay', 'Duruşmayı ertele', 'Mühürler kasada kalır. Kampanya rahatlar.', 0,
            { mediaControl: 6, corruption: 5, publicSupport: -3 }, 'Selin yarınki manşet için gazetenin ilk sayfasını boş bıraktı.')),

    p => scene(EventCategory.ElectionSeason, 'Matbaa bekliyor',
        p.journal[0].choiceId === 'redact'
            ? 'İlk faturada gizlediğin imza bu kez seçim hesabında. Selin arıyor. “Baskıya yine on dakika var.”'
            : 'Eski saymanın seçim hesabı önünde. Selin arıyor. “Baskıya yine on dakika var. Bu kez imza kimin?”',
        option('open', 'Seçim hesabını aç', 'Dört ödeme doğrulanır. Bağışçılar çekilir.', 4,
            { economy: -5, mediaControl: -7, corruption: -6 }, 'Gazeteyi ilk satın alan, dört yıl önce evrakı getiren memur oldu.'),
        p.journal[3].choiceId === 'expert'
            ? option('evidence', 'Bilirkişi eklerini yayımla', 'Tanıklar korunur. İki işlem daha belgelenir.', 2,
                { publicSupport: 3, stability: -3 }, 'Selin son sayfaya bir cümle ekledi. “Kaynaklarımız güvende.”')
            : option('receipt', 'Son makbuzu doğrulat', 'Seçim hesabından yalnızca bir ödeme açılır.', 1,
                { stability: 4, corruption: 2 }, 'Makbuz basıldı. Selin kalan sayfalar için yeni dava açtı.'),
        option('seal', 'Kayıtları mühürle', 'Kampanya fonu korunur. Gazete mahkemeye gider.', 0,
            { mediaControl: 7, publicSupport: -5, economy: 4 }, 'Matbaa durdu. Selin haberi adliye merdivenlerinde yüksek sesle okudu.')),
];

const terms: Record<CampaignId, Term> = { mandate, blackout, press };

function newCampaign(id: CampaignId): CampaignProgress {
    return { id, progress: 0, journal: [], outcome: 'active' };
}

export function openingChoices(id: CampaignId): EventChoice[] {
    return terms[id][0](newCampaign(id)).choices;
}

// Preview only. Read the same chapter definitions without creating a game, rolling
// the economy or touching the player's current save.
export function sampleFollowUp(id: 'blackout' | 'press', openingId: string) {
    const progress = newCampaign(id);
    const opening = terms[id][0](progress);
    const choice = opening.choices.find(item => item.id === openingId);
    if (!choice) return null;
    progress.progress = choice.pledgeDelta;
    progress.journal.push({
        year: BALANCE.constants.startingYear, eventId: 'campaign_' + id + '_0', title: opening.title,
        choiceId: choice.id, choice: choice.label, consequence: choice.consequence, delta: choice.pledgeDelta,
    });
    return terms[id][1](progress);
}

export function initializeCampaign(state: GameState, id: CampaignId): GameState {
    return { ...state, campaign: newCampaign(id) };
}

export function campaignDelta(choice: EventChoice): number {
    return (choice as Partial<StoryChoice>).pledgeDelta ?? 0;
}

export function campaignEvent(state: GameState): GameEvent | null {
    const p = state.campaign;
    if (!p || p.outcome !== 'active' || state.meta.gameOver) return null;
    const turn = state.meta.yearsInPower;
    const chapter = terms[p.id]?.[turn];
    if (!chapter || p.journal.length !== turn) return null;
    const event = chapter(p);
    if (turn === terms[p.id].length - 1) {
        // Expose the electoral cost in the same preview used by the decision engine.
        for (const choice of event.choices) {
            const kept = p.progress + choice.pledgeDelta >= CAMPAIGNS[p.id].target;
            const effects = choice.immediateEffects;
            effects.publicSupport = (effects.publicSupport ?? 0) + (kept ? 6 : -6);
        }
    }
    return { ...event, id: `campaign_${p.id}_${turn}`, severity: turn < 2 ? 1 : 2 };
}

// The original pool predates choice.consequence. Key its headlines by stable
// IDs, so shuffling options or loading an older save never swaps their meaning.
const headlines: Record<string, Record<string, string>> = {
    econ_crisis_001: {
        a: 'Döviz bürosunun kepenginde elle yazılmış bir kur asılı.',
        b: 'Kredi sözleşmesindeki son rakam kırmızı kalemle değişti.',
        c: 'Ekranda suçlama sürerken kur tabelası bir kez daha değişti.',
    },
    econ_crisis_002: {
        a: 'İşçiler ilk maaş gününde fabrika önünde fotoğraf çektirdi.',
        b: 'Servis minibüsü son seferini tek yolcuyla yaptı.',
        c: 'Tercümanlar eski fabrikanın kapısında yatırımcıları bekledi.',
    },
    econ_crisis_003: {
        a: 'Kuyruk dağıldı. Bir emekli sandalyesini bankada unuttu.',
        b: 'Banka tabelası değişirken vezneler açık kaldı.',
        c: 'Veznedar, kira parasını çekmek için üç gün gerektiğini anlattı.',
    },
    econ_crisis_004: {
        a: 'Gece yarısı pompaya önce belediye otobüsleri yanaştı.',
        b: 'Dolmuşçu yeni tarifeyi aynanın altına bantladı.',
        c: 'Depodan ilk tanker çıktı. Panodaki stok sayacı azaldı.',
    },
    econ_crisis_005: {
        a: 'Kredi geldi. Bakanlar hangi yatırımları erteleyeceklerini tartışıyor.',
        b: 'Yeni banknotlar çıkmadan markette etiketler değişti.',
        c: 'Büyükelçiler kredi dosyasına kendi taleplerini ekledi.',
    },
    econ_crisis_006: {
        a: 'Mezuniyet töreninden bir gün sonra ilk atamalar geldi.',
        b: 'Fabrika muhasebesi yeni vardiyanın maliyetini hesaplıyor.',
        c: 'Pasaport kuyruğunda diplomalar havaya kaldırıldı.',
    },
    econ_crisis_007: {
        a: 'Gümrükte ilk bedeli iki taraftaki kamyoncular ödedi.',
        b: 'İki heyet görüşmeler uzayınca dönüş biletini erteledi.',
        c: 'İhracatçılar ilk kez üç dilde fiyat listesi bastı.',
    },
    econ_crisis_008: {
        a: 'Manav kilosu bir dolardan domates satmaya başladı.',
        b: 'Etikette eski fiyat duruyor. Rafta mal kalmadı.',
        c: 'Hazine ödemeleri kıstı. İlk duran inşaat okulunki oldu.',
    },
    econ_crisis_009: {
        a: 'Mazot desteğiyle köydeki son traktör de tarlaya çıktı.',
        b: 'Kiraz kasalarının üstüne yeni bir limanın adı yazıldı.',
        c: 'Okul yemekhanesinin deposu ihraç fazlası elmayla doldu.',
    },
    econ_crisis_010: {
        a: 'Yurt dışındaki öğrencilerin harçlığı da bankada kaldı.',
        b: 'Bankada ilk işlem, yıllardır bildirilmeyen bir servetti.',
        c: 'Vadeli mevduat masası doldu. Kredi masası boşaldı.',
    },
    tech_001: {
        a: 'Fabrikanın sipariş defterinde iki rakip ülke yan yana.',
        b: 'Satış listesi kısaldı. İlk teslimata müttefikler katıldı.',
        c: 'Mühendisler fuardaki prototipi örtüp binadan çıkardı.',
    },
    tech_002: {
        a: 'Eski bir garaj yazılım şirketinin ilk ofisi oldu.',
        b: 'Yeni denetim ekibi ilk başvuruyu düzeltme için geri yolladı.',
        c: 'Devlet laboratuvarının ilk modeli kamu çalışanlarıyla denendi.',
    },
    tech_003: {
        a: 'Şantiyede ilk güvenlik levhaları Türkçe ve Rusça asıldı.',
        b: 'Kredi heyeti nükleer santral için yeni şartlar getirdi.',
        c: 'Santral arsasında rüzgâr ölçüm direkleri yükseldi.',
    },
    diplo_new_001: {
        a: 'Brüksel’e giden ilk uçakta hukukçular da vardı.',
        b: 'Müzakere heyetinin otel rezervasyonları iptal edildi.',
        c: 'Havaalanında bu kez doğuya giden heyeti uğurladılar.',
    },
    diplo_new_002: {
        a: 'Büyükelçinin ailesi geceyi harekât odasının kapısında geçirdi.',
        b: 'Hazinenin gizli giderlerinde açıklamasız bir ödeme belirdi.',
        c: 'Rehine masasında ilk kez beş ülkenin telefonu birden çaldı.',
    },
    diplo_new_003: {
        a: 'Balıkçılar sis dağılınca karşılarında savaş gemilerini gördü.',
        b: 'İki kıyının kaptanları ortak telsiz kanalında anlaştı.',
        c: 'İttifakın ilk gözlemcileri limana indi.',
    },
    diplo_new_004: {
        a: 'Sınırdaki spor salonuna gece boyunca yatak taşındı.',
        b: 'Yardım fonu açıldı. Belediyeler ilk ödemenin peşinde.',
        c: 'Sınır kapısının önünde yüzlerce bavul yağmurda kaldı.',
    },
    diplo_new_005: {
        a: 'İptal edilen anlaşmanın dosyası Ankara’ya geri döndü.',
        b: 'İthal parçalar gelmeyince iki üretim hattı sustu.',
        c: 'Heyetler kameralar gittikten sonra yan kapıdan buluştu.',
    },
    war_new_001: {
        a: 'Sınır kasabasında geceyi araç konvoylarının sesi böldü.',
        b: 'Arabulucular ilk toplantıda sivil geçişleri konuştu.',
        c: 'Sınır köyünün arkasında yeni bir karakol yükseldi.',
    },
    war_new_002: {
        a: 'Aileler tüm gece tek bir numaradan gelecek haberi bekledi.',
        b: 'Takas masasına ilk kez askerlerin isimleri ulaştı.',
        c: 'Patlamalar duyuldu. Aileler hâlâ bir haber bekliyor.',
    },
    war_new_003: {
        a: 'Kesintiler bu kez sınırın iki yanında da manşet oldu.',
        b: 'Hastaneler geçici olarak kâğıt kayıt sistemine döndü.',
        c: 'Müttefik uzmanlar gece vardiyasını yerel ekiple paylaştı.',
    },
    war_new_004: {
        a: 'Yeni bölgedeki ilk çadır sınıfta ders zili çaldı.',
        b: 'Yardım konvoyu izin beklerken sınırda gece oldu.',
        c: 'Sınırın öte yanında ilk yardım sandıkları açıldı.',
    },
    econ_new_001: {
        a: 'Elektrik faturasındaki indirim bütçe cetveline gider yazıldı.',
        b: 'Mahalle fırını tek vardiyaya indi.',
        c: 'Liman ilk gaz sevkiyatı için gece mesaisine geçti.',
    },
    econ_new_002: {
        a: 'Borsa ekranı kapandı. Mağdurların mesaj grubu hâlâ açık.',
        b: 'Bankada sıra bekleyenler kayıp dekontlarını taşıyor.',
        c: 'İlk lisans başvurusunda müşteri hesapları incelemeye alındı.',
    },
    econ_new_003: {
        a: 'Yerli çip laboratuvarı kapısına mühendis ilanı asıldı.',
        b: 'İlk çip kolisi gelince montaj bandı yeniden yürüdü.',
        c: 'İşçiler ödemeyi aldı. Fabrikanın açılış tarihi hâlâ boş.',
    },
    econ_new_004: {
        a: 'Kooperatif, ilk ödemeyle tohum borçlarını kapattı.',
        b: 'Pazarda fiyat düştü. Köyde kasalar geri geldi.',
        c: 'Traktörler meydandan çıkarıldı. Kontak anahtarları havadaydı.',
    },
    econ_new_005: {
        a: 'Yabancı gazetelerin hafta sonu ekleri sahil fotoğraflarıyla doldu.',
        b: 'Yeni uçuşta pasaport kuyruğu terminalin dışına taştı.',
        c: 'Pansiyoncu yıllar sonra ilk kez yerli misafirlere oda ayırdı.',
    },
    econ_new_006: {
        a: 'Banka şubesinde ilk evini alacak çiftler sıra bekledi.',
        b: 'Satılık dairenin camındaki fiyat üçüncü kez silindi.',
        c: 'Emlakçı vitrindeki yabancı dilde ilanları indirdi.',
    },
    pol_new_001: {
        a: 'Kurumun başındaki isim gitti. Dinlenenler açıklama bekliyor.',
        b: 'Yalanlamanın ortasında kanallar kaydı tekrar oynattı.',
        c: 'Komisyon üyeleri dinleme listesini kapalı oturumda gördü.',
    },
    pol_new_002: {
        a: 'Savcılık adliyeye ikinci bir evrak odası açtı.',
        b: 'Yurda dönen ilk para için bankada tek sayfa imzalandı.',
        c: 'Bayide bir gazetenin iç sayfası kesilmişti.',
    },
    pol_new_003: {
        a: 'Bakanlık koridorunda isimlik söküldü. Kameralar kapıda kaldı.',
        b: 'Mecliste ilk protesto kendi partinin sıralarından geldi.',
        c: 'Resmî listede o isim yoktu. Gerekçe de yazmıyordu.',
    },
    pol_new_004: {
        a: 'Yargıçlar sabah cübbeleriyle adliye önünde toplandı.',
        b: 'Avukatlar ilk taslağın kenarlarını notlarla doldurdu.',
        c: 'Duruşma salonlarında aynı soru bir yıl daha cevapsız kaldı.',
    },
    pol_new_005: {
        a: 'İhale komisyonu üyeleri Mecliste tek tek ifade verdi.',
        b: 'İş makineleri durdu. Şantiye kapısında ücret kuyruğu var.',
        c: 'Muhalefet vekilleri söz alamayınca belgeleri havaya kaldırdı.',
    },
    deep_state_001: {
        a: 'Kurumda ilk sorguya fotokopi odasının görevlisi çağrıldı.',
        b: 'Yeni yönetim ilk toplantısını penceresiz bir odada yaptı.',
        c: 'Sızan dosyanın ikinci sayfası da gazetelere ulaştı.',
    },
    deep_state_002: {
        a: 'Tasarı bu kez itiraz edilen satırlar çizilerek döndü.',
        b: 'Yeni üyeler için salona sandalye taşındı.',
        c: 'Sabah yayımlanan kararnameye öğleden sonra dava açıldı.',
    },
    deep_state_003: {
        a: 'Dün imza bekleyen dosyalar bugün masa değiştirdi.',
        b: 'Prim listesi açıklanınca bekleyen evraklar hızla imzalandı.',
        c: 'Aynı başvuruya iki kurumdan iki ayrı yanıt geldi.',
    },
    deep_state_004: {
        a: 'Danışman odadan çıktığında eski not defteri sende kaldı.',
        b: 'Ertesi sabah danışmanın ismi toplantı listesinden silindi.',
        c: 'Danışmana iki ayrı toplantı için iki ayrı gündem verildi.',
    },
    deep_state_005: {
        a: 'Sabah vapurunda yolcular olağanüstü hâl kararını okudu.',
        b: 'Bakanlıkların ışıkları üç gece üst üste sönmedi.',
        c: 'Gazeteler ilk kez aynı dosyanın farklı sayfalarını bastı.',
    },
    mafia_001: {
        a: 'İş insanı makam katına bir sonraki gelişinde kart göstermedi.',
        b: 'Adliyenin önünde siyah araçlar sabaha kadar bekledi.',
        c: 'Teklif masada kaldı. Müfettişler şirket kayıtlarını istedi.',
    },
    mafia_002: {
        a: 'Limanda yükler beklerken ilk gözaltı haberi geldi.',
        b: 'Mahallelinin şikâyet dilekçesi rafta kaldı.',
        c: 'Kayıt dışı para ilk kez bir devlet görevlisine teslim edildi.',
    },
    mafia_003: {
        a: 'Yeni ihaleye bu kez küçük müteahhitler de teklif verdi.',
        b: 'Beton döküldü. Önceki keşif raporu dosyaya girmedi.',
        c: 'Şantiye yelekleri değişti. Patron aynı kaldı.',
    },
    mafia_004: {
        a: 'Hâkim sabah evden koruma eşliğinde çıktı.',
        b: 'Dosya başka şehre gitti. İlk duruşma yeniden planlandı.',
        c: 'Dava listesindeki boşluğu önce mağdur yakınları fark etti.',
    },
    mafia_005: {
        a: 'Yeni savcı ilk iş olarak kilitli delil odasını açtırdı.',
        b: 'Soruşturmanın klasörüne bir erteleme yazısı daha eklendi.',
        c: 'Koridorda evrak kutuları ve boş isimlikler kaldı.',
    },
    mafia_006: {
        a: 'Esnaf bu ay ilk kez hasılatını bölüşmeden dükkân kapattı.',
        b: 'Yeni karakol amirinin ilk ziyaretçisi çarşı temsilcisiydi.',
        c: 'Fırıncı bu hafta da kasanın altına bir zarf koydu.',
    },
    mafia_007: {
        a: 'Şehrin girişlerinde araç kuyrukları oluştu.',
        b: 'Otelin arka salonu o gece rezervasyon defterine yazılmadı.',
        c: 'Makam konvoyu uzadı. Tehdit mektubu hâlâ masanda.',
    },
    mil_unrest_001: {
        a: 'Kışlaya yeni araçlar girdi. Diğer bakanlıklar kesintiyi öğrendi.',
        b: 'Emeklilik kararları gün ağarmadan garnizonlara ulaştı.',
        c: 'Komutanlar masadan yeni bir harcama takvimiyle kalktı.',
    },
    mil_unrest_002: {
        a: 'Depo sayım defterleri savcılığa teslim edildi.',
        b: 'Birkaç komutanın adı sessizce nöbet listesinden silindi.',
        c: 'Büyükelçilikten ilk protesto notası öğleye yetişti.',
    },
    mil_unrest_003: {
        a: 'Sınır yolunda sivil araçlar konvoya yol verdi.',
        b: 'İki tarafın görevlileri hudut kapısında buluştu.',
        c: 'Sınır köyünden gelen görüntüler resmî açıklamaya uymadı.',
    },
    mil_unrest_004: {
        a: 'Celp bekleyen gençlere profesyonel kadro ilanı geldi.',
        b: 'Terhis tarihleri yeniden hesaplandı. Otobüs biletleri tükendi.',
        c: 'Yoklama salonunun önünde gece yarısı sıra başladı.',
    },
    mil_unrest_005: {
        a: 'Meclis komisyonuna ilk kez gizli brifing verildi.',
        b: 'Soruşturma sızıntıyı haber yapan muhabire kadar uzandı.',
        c: 'Yalanlamanın ertesi günü yeni bir belge yayımlandı.',
    },
    mil_unrest_006: {
        a: 'Bakan istifasını okurken kışladaki askerler radyoyu açtı.',
        b: 'Kışla kapısında aynı üniformayı giyen iki birlik karşılaştı.',
        c: 'Askerlerin temsilcisi içeri katlanmış bir listeyle girdi.',
    },
    mil_unrest_007: {
        a: 'İlk ödeme hesaba yatınca yürüyüş kolu dağıldı.',
        b: 'Gaziler verilen tarihi meydandaki takvime işaretledi.',
        c: 'Yürüyüş bittiğinde yerde bir madalya kurdelesi kaldı.',
    },
    mil_unrest_008: {
        a: 'Ortak tatbikat duyurusu iki başkentte aynı anda okundu.',
        b: 'Heyetler anlaşma dosyalarını imzasız geri götürdü.',
        c: 'Resmî açıklamadan sonra imza sayfası gazetelere sızdı.',
    },
    opp_001: {
        a: 'İlk yatırımcıya arazi tahsis edildi. Bedeli bütçeye yazıldı.',
        b: 'İmzadan önce yerli tedarikçiler de masaya çağrıldı.',
        c: 'Heyet ayrıldı. Organize sanayi bölgesindeki arsa boş kaldı.',
    },
    opp_002: {
        a: 'Köprü ve demiryolu ihaleleri aynı sabah açıldı.',
        b: 'Ana hat yenilendi. Yan yollar gelecek bütçeye kaldı.',
        c: 'İlk kazma vurulurken Hazine iç borçlanmaya çıktı.',
    },
    opp_003: {
        a: 'Liman görevlileri eski gümrük tarifelerini indirdi.',
        b: 'İhracatçıların hazırladığı istisna listesi masaya girdi.',
        c: 'Sınır kapısında sürücüler yine eski tarifeden ödeme yaptı.',
    },
    opp_004: {
        a: 'Öğretmenler yeni ders programıyla sınıflara girdi.',
        b: 'Komşu iki şehirde aynı sınava farklı kitaplarla hazırlanılıyor.',
        c: 'Okul müdürü depodan geçen yılın kitaplarını çıkardı.',
    },
    opp_005: {
        a: 'Barış metni için salona iki bayrak getirildi.',
        b: 'Gece ilk kez sessiz geçti. Görüşmeler sabaha ertelendi.',
        c: 'Karşı heyet önündeki anlaşma metnini kapattı.',
    },
    opp_006: {
        a: 'Yeni hastane tabelasında iki kurumun logosu yer aldı.',
        b: 'Doktorlar hasta kabul şartlarını yeniden yazdı.',
        c: 'İlk temel atıldı. Bütün faturalar Hazineye geldi.',
    },
    opp_007: {
        a: 'Depo binaları yazılım ofislerine dönüştü.',
        b: 'Kasaba lisesinin ilk robotik atölyesi açıldı.',
        c: 'Şirketler sunucularını taşımak için yerel tesis aramaya başladı.',
    },
    opp_008: {
        a: 'Köy meydanından ilk türbinin kanatları göründü.',
        b: 'Güneş batınca eski santral yeniden devreye girdi.',
        c: 'Enerji şirketi çekildi. İhale yerli yatırımcılara açıldı.',
    },
    pol_protest_001: {
        a: 'Meydana kurulan kürsüde ilk sözü bir işçi aldı.',
        b: 'Kalabalık dağıldı. Sloganlar ara sokaklardan duyuldu.',
        c: 'Mikrofonu eline aldığında ilk soru arka sıralardan geldi.',
    },
    pol_scandal_001: {
        a: 'Bakan canlı yayını beklemeden makam aracının anahtarını verdi.',
        b: 'Basın toplantısında bakanın sandalyesi seninkinin yanındaydı.',
        c: 'Bakan ayrıldı. Muhabirlerin soruları tutanağa geçmedi.',
    },
    pol_scandal_002: {
        a: 'Hesap listesindeki ilk isim kendi partinden çıktı.',
        b: 'İddianamede yalnızca muhalefet sıralarından isimler vardı.',
        c: 'Gazetenin o günkü sayısı elden ele dolaştı.',
    },
    pol_protest_002: {
        a: 'Vardiya zili çalınca sendika pankartı kapıdan indirildi.',
        b: 'Grev çadırları söküldü. İşçiler öğle molasında yeniden buluştu.',
        c: 'Bir vardiya işbaşı yaptı. Diğeri oylama istiyor.',
    },
    pol_protest_003: {
        a: 'Öğrenci temsilcileri ilk toplantıya yemekhane fişleri getirdi.',
        b: 'Kampüs çadırlarına bir sıra daha eklendi.',
        c: 'Derslikler boşaldı. Kampüs kapısında veliler bekliyor.',
    },
    pol_foreign_001: {
        a: 'Yabancı heyet duyurulan reformların takvimini sordu.',
        b: 'Bakanın konuşması sürerken yeni kısıtlamalar açıklandı.',
        c: 'İhracatçılar numune kolilerini başka limanlara gönderdi.',
    },
    pol_foreign_002: {
        a: 'İki büyükelçilikte aynı anda valizler toplandı.',
        b: 'Tarafsız başkentte heyetler için iki oda ayrıldı.',
        c: 'Temsilciler kameraların olmadığı bir otelde buluştu.',
    },
    pol_election_001: {
        a: 'Stüdyoda iki kürsü kuruldu. İlk soruyu bir seçmen sordu.',
        b: 'Rakibinin geçmişini anlatan dosya bu kez senin adınla manşette.',
        c: 'Rakibin mitinginde bile yeni vaatlerin konuşuldu.',
    },
    pol_foreign_003: {
        a: 'İlk yardım uçağı indi. Denetçi heyeti de içindeydi.',
        b: 'Yardım paketinin son sayfası yeniden yazıldı.',
        c: 'Depo görevlileri beklenen malzemeyi yerli üreticiden istedi.',
    },
    pol_protest_004: {
        a: 'Yerel meclis ilk bütçesini görüşmek üzere toplandı.',
        b: 'Kasaba meydanında tezgâhların yerini araçlar aldı.',
        c: 'Yeni bakan ilk toplantıya bölgeden gelen mektupları taşıdı.',
    },
    social_001: {
        a: 'Bir öğrenci bavulunu ilk kez yurt odasında açtı.',
        b: 'Kampüs kapandı. Öğrenciler çadırlarını kaldırıma taşıdı.',
        c: 'Kütüphane merdivenleri bir gece daha yatakhane oldu.',
    },
    social_002: {
        a: 'Bağlantı geri geldiğinde ilk paylaşılan eski yasak kararıydı.',
        b: 'Yeni uygulamanın ilk yorumları yine eski platformda yazıldı.',
        c: 'Küçük işletmeler siparişleri telefonda almaya başladı.',
    },
    social_003: {
        a: 'İlk zamlı bordro basıldı. Atölye yeni maliyeti hesaplıyor.',
        b: 'İşçiler grev pankartını kaldırıp boş ücret zarflarını astı.',
        c: 'İki taraf ilk kez aynı bordroyu önüne koydu.',
    },
    social_004: {
        a: 'İlk yardım konvoyunu enkaz başındaki aileler karşıladı.',
        b: 'Yabancı kurtarma ekibi havaalanından geri döndü.',
        c: 'Adliye önünde bina ruhsatı taşıyan aileler sıraya girdi.',
    },
    social_005: {
        a: 'Dere yatağında ilk kepçe çalışmaya başladı.',
        b: 'Su çekilince duvarda bir seçim afişi kaldı.',
        c: 'Yeni arama kurtarma ekibi ilk tatbikatını mahallede yaptı.',
    },
    social_006: {
        a: 'Adliyedeki ilk koruma talebi aynı gün karara bağlandı.',
        b: 'Yürüyüşe çıkamayanlar pencerelerine pankart astı.',
        c: 'Konuşma bitti. Kadın örgütleri hâlâ yasa tarihi bekliyor.',
    },
};

export function recordDecision(state: GameState, event: GameEvent, option: EventChoice): GameState {
    const p = state.campaign;
    const year = state.meta.currentYear;
    if (!p || p.journal.some(entry => entry.year === year)) return state;
    const selected = event.choices.find(choice => choice.id === option.id);
    if (!selected) return state;
    const turn = state.meta.yearsInPower;
    const branch = p.outcome === 'active' && p.journal.length === turn
        && event.id === `campaign_${p.id}_${turn}`;
    const delta = branch ? campaignDelta(selected) : 0;
    const progress = p.progress + delta;
    const final = branch && turn === terms[p.id].length - 1;
    const outcome = final ? (progress >= CAMPAIGNS[p.id].target ? 'kept' : 'broken') : p.outcome;
    const entry: JournalEntry = {
        year, eventId: event.id, choiceId: selected.id, title: event.title, choice: selected.label,
        consequence: selected.consequence ?? headlines[event.id]?.[selected.id] ?? selected.description,
        delta,
    };
    return { ...state, campaign: { ...p, progress, outcome, journal: [...p.journal, entry] } };
}
