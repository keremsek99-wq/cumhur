import { followUps } from '../events/followUps';
import type { CampaignId, CampaignProgress } from './campaign';
import type { EventChoice, GameState } from './types';

const people = ['Ece', 'Orhan', 'Nehir'] as const;
export type BackstagePerson = typeof people[number];
type Term = 2 | 3;
export type BackstageRecord = { year: number; term: Term; person: BackstagePerson };

type Offer = { person: BackstagePerson; title: string; pitch: string; trade: string; unlock: string };
type Meeting = { term: Term; until: number; options: Offer[]; record?: BackstageRecord; canMeet: boolean };

// Calendar years, including the last completed year on an ending screen.
function firstYear({ meta }: GameState) {
    return meta.currentYear - meta.yearsInPower + Number(meta.gameOver);
}

function inWindow(turn: number, term: Term) {
    return turn > (term - 1) * 5 && turn < term * 5;
}

// A legacy save can have an unrelated card in one of the years needed to
// reach the debate. Don't sell a meeting if a prerequisite is already lost.
function onTrack(p: CampaignProgress, first: number, turn: number) {
    if (turn <= 7) return true;
    const at = (step: number) => p.journal.find(row => row.year === first + step - 1);
    const arrival = at(7);
    const callback = followUps.find(e => e.followUp?.campaign === p.id && e.followUp.outcome === p.outcome);
    if (!callback || arrival?.eventId !== callback.id ||
        !callback.choices.some(c => c.id === arrival.choiceId)) return false;
    for (let step = 8; step < turn && step <= 12; step++) {
        const row = at(step);
        if (!row?.choiceId || row.eventId !== 'voice_' + p.id + '_' + step) return false;
    }
    return true;
}

export function validBackstage(state: GameState): boolean {
    const { backstage: records = [], meta, campaign } = state;
    if (!Array.isArray(records) || records.length > 2) return false;
    const first = firstYear(state);
    let last = 1;
    for (const rec of records) {
        if (!rec || !people.includes(rec.person) || (rec.term !== 2 && rec.term !== 3) ||
            rec.term <= last || rec.term > meta.termNumber || !Number.isInteger(rec.year) ||
            rec.year > meta.currentYear || !inWindow(rec.year - first + 1, rec.term) ||
            !campaign || (campaign.outcome !== 'kept' && campaign.outcome !== 'broken') ||
            !onTrack(campaign, first, rec.year - first + 1)) return false;
        last = rec.term;
    }
    // Regular debate choices are always allowed, even after a meeting.
    const earned = (year: number, event: string, id: string) =>
        typeof id !== 'string' || !id.startsWith('backstage_') ||
        (year <= meta.currentYear && records.some(r => year === first + r.term * 5 - 1 &&
            event === 'voice_' + campaign?.id + '_' + r.term * 5 && id === 'backstage_' + r.person));
    return (campaign?.journal ?? []).every(r => earned(r.year, r.eventId, r.choiceId)) &&
        state.eventHistory.every(r => earned(r.year, r.eventId, r.chosenOption));
}

// These proposals can arrive several years before the broadcast. Avoid
// predicting a specific national decision that the player has yet to make.
type Scene = [title: string, proposal: string, unlock: string, result: string];
const scenes: Record<Term, Record<CampaignId, Record<BackstagePerson, Scene>>> = {
    2: {
        mandate: {
            Ece: ['Bir aylık bilet', 'Veliler biletleri saklıyor. Yayında yol parasını üstlenir misin?',
                'Biletleri geri öde', 'Duru yoklama defterini açtı. Bir aylık bilet parası ilk veliye yattı.'],
            Orhan: ['İlçe tanıkları', 'İki şoför yayına çıkar. Servis kurulunda yer istiyorlar.',
                'Şoförlere koltuk ver', 'Şoförler yoklama defterine baktı. İlk kurul üyesi ilçe başkanının ortağı çıktı.'],
            Nehir: ['Yolun maliyeti', 'Eski ulaşım bütçemi açarım. Hangi hattı inceleyeceklerini veliler seçsin.',
                'İki bütçeyi velilere aç', 'Yoklama defteri iki bütçenin arasındaydı. Veliler önce Duru’nun hattını sordu.'],
        },
        blackout: {
            Ece: ['Yanık motor', 'Esnafın tamir fişleri bende. Sigortanın ödemediği motorları karşılar mısın?',
                'Tamir bedelini karşıla', 'Cem yük testini başlattı. Fırıncı yeni motorun parasını alacağını yayında öğrendi.'],
            Orhan: ['Gece tanıkları', 'İlçeden iki usta o geceyi anlatır. Hasar tespitinde de söz istiyorlar.',
                'Ustaları heyete al', 'Yük testi sürerken hasar heyetine giren usta, ilk dosyanın kardeşine ait olduğunu söyledi.'],
            Nehir: ['İki ayrı saat', 'Ben belediyenin kesinti dökümünü getiririm. Şirketin kaydını sen aç. Soruları esnaf seçsin.',
                'İki kaydı esnafa aç', 'Yük testi başladı. Fırıncı iki kaydı yan yana tuttu. Arada kırk dakika vardı.'],
        },
        press: {
            Ece: ['Hasta makbuzları', 'Aileler fazladan para ödemiş. Makbuzları toplarım. İadeyi sen üstlenir misin?',
                'Hasta ücretlerini iade et', 'İki bağış listesi açıldı. İlk iade, oğlunu hastaneye taşıyan bir anneye çıktı.'],
            Orhan: ['Parti veznesi', 'İlçe saymanları bağışçıları tanıyor. İnceleme kuruluna girerlerse konuşurlar.',
                'Saymanları kurula al', 'İki liste açıldı. Kurula giren sayman kendi topladığı bağışları inceleyecek.'],
            Nehir: ['Açık defter', 'İkimiz de bağış defterini getirelim. İlk soruyu hastane muhabiri seçsin.',
                'Listeleri basına teslim et', 'Selin iki bağış listesini açtı. İlk sorusu bir hastane ihalesinin tarihiydi.'],
        },
    },
    3: {
        mandate: {
            Ece: ['Kaçan servis', 'Servis gelmezse veli taksi tutabilsin. Fişi getirince ilçe hemen ödesin.',
                'Veliye taksi hakkı ver', 'İlk sabah iki araç gelmedi. Veliler fişleriyle ilçeye gitti. Çocuklar dersteydi.'],
            Orhan: ['Hat komisyonu', 'İlçedeki arkadaşlar şoförleri dinledi. Her yeni hatta partiden de bir imza istiyorlar.',
                'Hatlara parti onayı koy', 'İlk hat için üç veli ve bir parti temsilcisi imza attı. Şoförü temsilci seçti.'],
            Nehir: ['Durağın hesabı', 'İki partinin de servis giderini açalım. Pahalı hattı durdurma hakkı velilerde olsun.',
                'Veliye harcama vetosu ver', 'Duru iki partinin giderlerini okudu. İlk itirazı boş dönen bir otobüse yaptı.'],
        },
        blackout: {
            Ece: ['Soğuk depo', 'Uzun kesintide esnaf soğuk depo tutabilsin. Makbuzu mahalle onaylasın.',
                'Depo kirasını üstlen', 'Mahalle ilk kira fişini onayladı. Kasabın dolabı durduğunda etler depodaydı.'],
            Orhan: ['Nöbet masası', 'Bizim ilçeden tanıklar hazır. Kesinti sırasını belirlerken partiyi de masaya al.',
                'Nöbeti partiyle planla', 'Parti temsilcisi ilk nöbeti yazdı. Kendi dükkânının sokağını sona bıraktı.'],
            Nehir: ['Açık tarife', 'İki partinin de enerji gideri açılsın. Mahalleler haksız tarifeyi durdurabilsin.',
                'Mahalleye tarife vetosu ver', 'Cem iki partinin faturalarını astı. Mahalle ilk ek ücreti o gece durdurdu.'],
        },
        press: {
            Ece: ['Belge masrafı', 'Gazetecilerin belge masrafını yerel kurul karşılasın. Bir makbuz yeter.',
                'Belge masrafını karşıla', 'İlçe ilk kopya ücretini ödedi. Selin’in stajyeri de kendi dosyasını alabildi.'],
            Orhan: ['Arşiv anahtarı', 'Bizim tanıklar komisyonda konuşur. Dosya açılırken partiden bir imza istiyorlar.',
                'Arşive parti onayı koy', 'Tanıklar tutanağı imzaladı. Selin belgeleri görmek için il başkanını bekledi.'],
            Nehir: ['İki açık arşiv', 'İkimizin de giderleri açık olsun. Belge saklanırsa ödemeyi yerel basın durdursun.',
                'Basına ödeme vetosu ver', 'Selin iki partinin defterini açtı. İlk eksik ek yüzünden ödeme durdu.'],
        },
    },
};

function opening(state: GameState, record: BackstageRecord) {
    const turn = record.year - firstYear(state) + 1;
    const past = (n: 2 | 4 | 7 | 9 | 11) => n < turn ? state.privateAnswers?.[n] : undefined;
    switch (record.person) {
        case 'Ece':
            if (past(11) === 'family') return 'O son harfi sakladım.';
            if (past(11) === 'invite') return 'Orhan iyi bulaşık yıkıyormuş.';
            if (past(7) === 'publish') return 'Bir kez belgelerle konuştum.';
            if (past(7) === 'wait') return 'Bu kez susmak istemiyorum.';
            if (past(4) === 'shop') return 'Avansın dekontu hâlâ bende.';
            if (past(4) === 'bids') return 'Afiş işi başkasına gitti, biliyorum.';
            if (past(2) === 'quiet') return 'Arka kapıdan gel.';
            if (past(2) === 'photo') return 'Bu sefer fotoğraf çekmeyelim.';
            return record.term === 2 ? 'Bir çay içelim mi?' : 'Annem sana bir dosya bıraktı.';
        case 'Orhan':
            if (past(11) === 'invite') return 'O sofrada buzlar eridi.';
            if (past(11) === 'family') return 'Aile yemeğine çağırmadınız.';
            if (past(9) === 'stepBack') return 'İmzayı bıraktım. Hâlâ sözüm geçer.';
            if (past(9) === 'shield') return 'Arkamda durdun. Sıra bende.';
            if (past(7) === 'publish') return 'Ece benden önce konuştu.';
            if (past(7) === 'wait') return 'Ece sözümü dinledi.';
            if (past(4) === 'shop') return 'Avansa imzayı ben attım.';
            if (past(4) === 'bids') return 'Afişlerin gecikmesi bana kaldı.';
            return record.term === 2 ? 'İlçe başkanı aradı.' : 'Grubu yeniden topladım.';
        case 'Nehir':
            if (past(9) === 'shield') return 'Orhan’a güvendin. Bana da güvenir misin?';
            if (past(9) === 'stepBack') return 'Orhan’ın imzasından vazgeçtin.';
            if (past(7) === 'publish') return 'Kardeşin belgeleri gazeteye verdi.';
            if (past(4) === 'shop') return 'Afişleri kimin bastığını biliyorum.';
            if (past(4) === 'bids') return 'Kurul kararını gördüm.';
            return record.term === 2 ? 'Kameralar önünde bir teklifim var.' : 'Bu kez şartlarım farklı.';
    }
}

const trades = {
    Ece: 'Masrafı kamu öder. Aileler rahatlar.',
    Orhan: 'Parti kenetlenir. Kayırmacılık artar.',
    Nehir: 'Usulsüzlük azalır. Yayın kontrolü elinden çıkar.',
};

// The debate card can stay open while the cabinet changes the economy.
// Both previews and decisions use the value currently shown to the player.
const conditions = {
    Ece: { meter: 'Ekonomi', threshold: 70, atLeast: true, reason: 'Ödeme sözüne güven artar.' },
    Orhan: { meter: 'İstikrar', threshold: 78, atLeast: false, reason: 'İlçeler seçmeni harekete geçirir.' },
    Nehir: { meter: 'Yolsuzluk', threshold: 28, atLeast: true, reason: 'Denetim sözü seçmeni ikna eder.' },
};

export function offerCondition(state: GameState, person: BackstagePerson) {
    const {meter, threshold, atLeast, reason} = conditions[person];
    const value = Math.round(person === 'Ece' ? state.economy.score :
        person === 'Orhan' ? state.political.stability : state.political.corruption);
    const active = atLeast ? value >= threshold : value <= threshold;
    return {
        active, meter, value, reason, threshold,
        requirement: meter + ' ' + threshold + (atLeast ? ' veya üzeri' : ' veya altı'),
    };
}

export const contactForAnswer = (id: string) => people.find(person => id === 'backstage_' + person);

export function offerEffects(state: GameState, person: BackstagePerson): Record<string, number> {
    const {active} = offerCondition(state, person);
    switch (person) {
        case 'Ece': return { publicSupport: active ? 5 : 2, economy: -5 };
        case 'Orhan': return { stability: 5, corruption: 4, ...(active ? {publicSupport: 5} : {}) };
        case 'Nehir': return { corruption: -5, mediaControl: -4, stability: 2, ...(active ? {publicSupport: 5} : {}) };
    }
}

export function meetingDetail(state: GameState, record: BackstageRecord): Offer {
    const { person, term } = record;
    const [title, proposal, unlock] = scenes[term][state.campaign!.id][person];
    return { person, title, pitch: opening(state, record) + ' ' + proposal, trade: trades[person], unlock };
}

export function backstage(state: GameState): Meeting | null {
    const { meta, campaign } = state;
    const term = meta.termNumber;
    const turn = meta.yearsInPower + 1;
    const first = firstYear(state);
    if (!campaign || campaign.outcome === 'active' || meta.gameOver || (term !== 2 && term !== 3) ||
        !inWindow(turn, term) || meta.nextElectionYear !== first + term * 5 - 1 ||
        !validBackstage(state) || !onTrack(campaign, first, turn)) return null;
    const record = state.backstage?.find(r => r.term === term);
    const year = record?.year ?? meta.currentYear;
    const options = people.map(person => meetingDetail(state, { person, term, year }));
    return { term, until: meta.nextElectionYear, options, record, canMeet: !record && state.actionPoints.current >= 1 };
}

export function applyMeeting(state: GameState, person: BackstagePerson): GameState {
    const panel = backstage(state);
    if (!panel?.canMeet || !people.includes(person)) return state;
    const record = { person, year: state.meta.currentYear, term: panel.term };
    return {
        ...state,
        backstage: [...(state.backstage ?? []), record],
        actionPoints: { ...state.actionPoints, current: state.actionPoints.current - 1 },
    };
}

// Unlike the archived pitch, a live broadcast can also reflect messages
// answered between signing up and going on air.
function reaction({ privateAnswers: a = {} }: GameState, { person, term }: BackstageRecord) {
    if (term === 3) {
        switch (a[14]) {
            case 'together': return person === 'Orhan' ? 'Orhan yine yanındaydı.' : 'Orhan bu kez ön sıradaydı.';
            case 'solo': return person === 'Orhan' ? 'Orhan kuliste kaldı.' : 'İkinci mikrofon yine boştu.';
            case 'sister': return person === 'Ece' ? 'Ece yine kendi metnini okudu.' : 'Ece yayını annenle izledi.';
            case 'audit': return person === 'Nehir' ? 'Nehir kaydı denetçilere verdi.' : 'Denetçiler yayının kaydını istedi.';
        }
        if (a[11] === 'invite') return 'Ece ve Orhan bu kez stüdyoda buluştu.';
        if (a[11] === 'family') return 'Annen seni aradı. “Yemeğe yetişir misin?”';
        if (person === 'Ece') return 'Ece ilk makbuzu annene gösterdi.';
    }
    switch (person) {
        case 'Ece':
            if (a[7] === 'wait') return 'Ece sonunda sessizliğini bozdu.';
            if (a[7] === 'publish') return 'Ece aynı muhabiri aradı.';
            if (a[4] === 'shop') return 'Ece afiş dekontunu da getirdi.';
            if (a[4] === 'bids') return 'Ece kurul kararını da getirdi.';
            return 'Ece fişlerin aslını sakladı.';
        case 'Orhan':
            if (a[9] === 'shield') return 'Orhan sözünü tuttu.';
            if (a[9] === 'stepBack') return 'Orhan tanık buldu ama imza atmadı.';
            return 'Orhan tanıkları kapıda karşıladı.';
        case 'Nehir':
            if (a[4] === 'shop') return 'Nehir afişlerin bedelini de sordu.';
            if (a[7] === 'publish') return 'Nehir ilk kopyayı Ece’ye verdi.';
            return 'Nehir ilk soruyu üstlendi.';
    }
}

export function backstageChoice(state: GameState, term: Term): EventChoice | null {
    if (!state.campaign || !validBackstage(state)) return null;
    const record = state.backstage?.find(r => r.term === term);
    if (!record) return null;
    const { person } = record;
    const [, , label, result] = scenes[term][state.campaign.id][person];
    return {
        id: 'backstage_' + person, label, description: trades[person],
        immediateEffects: offerEffects(state, person), hiddenEffects: [],
        consequence: result + ' ' + reaction(state, record),
    };
}
