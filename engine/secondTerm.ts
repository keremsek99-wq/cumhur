import { backstageChoice } from './backstage';
import { EventCategory, type EventChoice, type GameEvent, type GameState } from './types';
import type { CampaignId, CampaignProgress } from './campaign';

export const rival = 'Nehir Sarp';

const cast = {
    mandate: { name: 'Sevim Kaya', title: 'Okul yolu', subject: 'Veliler' },
    blackout: { name: 'Cem', title: 'Gece nöbeti', subject: 'Mahalle ekibi' },
    press: { name: 'Selin', title: 'İki liste', subject: 'Gazeteciler' },
};

// A first-term response uses the same trust credit as the later live debate.
// It is derived from the journal, never added to mutable save data on reload.
const firstCredit = (p:CampaignProgress) => Number(p.outcome === 'kept');

export function electionNightNote(p:CampaignProgress) {
    if (p.outcome === 'active') return null;
    const opening = p.journal.find(row=>row.eventId === 'campaign_' + p.id + '_0');
    if (!opening) return null;
    const trust = firstCredit(p);
    const memory = {
        mandate: opening.choiceId === 'guarantee'
            ? 'Duru’nun boyunu hâlâ aynı duvarda ölçüyorum.'
            : 'Duru’nun ilk otobüs biletini sakladım.',
        blackout: opening.choiceId === 'clinic'
            ? 'O gece kuvözlerin ışığı yanınca hepimiz alkışladık.'
            : 'Hastaneye mazot taşıdığım geceyi hatırlıyor musun?',
        press: opening.choiceId === 'redact'
            ? 'O ilk haberde adını sakladığımız memur aradı.'
            : 'İki faturayı da bastığımız günün gazetesini sakladım.',
    }[p.id];
    const reply = {
        mandate: trust ? 'Şimdi velilerle okul yolunu konuşuyoruz. Sana bir harita göndereceğim.'
            : 'Daha ev bekleyenler var. Yarın onlarla aynı masaya oturacağım.',
        blackout: trust ? 'On iki mahalle de tamam. Bu kez gece nöbetini kimin tutacağını konuşalım.'
            : 'Yedek hattı bekleyenlerin adresleri hâlâ cebimde.',
        press: trust ? 'On belgeyi de gördük. Şimdi sırada bu dosyayı kimin kapattığı var.'
            : 'Söz verdiğin belgelerin hepsini görene kadar bu dosya masamda kalacak.',
    }[p.id];
    return { name:cast[p.id].name, trust, message:memory + ' ' + reply };
}

const memories: Record<CampaignId, Record<string, string>> = {
    mandate: {
        municipal: 'Belediye çatıyı onardı.',
        cooperative: 'İlk aidat makbuzu masada.',
        bus: 'Minibüsteki altı çocuktan biri yine taşınıyor.',
        rent: 'Yeni başvuru masasının önü doldu.',
    },
    blackout: {
        share: 'Komşu şehirden bir usta Cem’i aradı.',
        school: 'Cem’in ilk öğrencisi mezun oldu.',
        mobile: 'Kiralık trafonun süresi doluyor.',
        shifts: 'Fırıncı yeni kesinti saatlerini soruyor.',
    },
    press: {
        trial: 'Selin duruşma defterindeki soyadını tanıdı.',
        settlement: 'Selin yeni cihazın bakım faturasını getirdi.',
        open: 'Selin makbuzlardaki şirketi tanıdı.',
        summary: 'Boş sayfaları gören bir hemşire Selin’i aradı.',
    },
};

function key(id: CampaignId, year: number) {
    return 'voice_' + id + '_' + year;
}

// Decision IDs also occur in earlier chapters. Resolve only the exact event and year.
// No mutable trust counters or extra save keys. Reopening a newspaper cannot earn trust.
export function secondTerm(p?: CampaignProgress) {
    if (!p || p.outcome === 'active') return null;
    const arrival = p.journal.find(row => row.eventId === 'return_' + p.id + '_' + p.outcome);
    if (!arrival || !Object.prototype.hasOwnProperty.call(memories[p.id], arrival.choiceId)) return null;
    const answer = (step: number) => p.journal.find(row =>
        row.year === arrival.year + step - 7 && row.eventId === key(p.id, step))?.choiceId;
    const first = answer(8);
    const second = answer(9);
    const debate = answer(10);
    const council = answer(11);
    const verdict = answer(12);
    const trust = firstCredit(p) + Number(first === 'voice') + Number(second === 'voice');
    const joint = council === 'council';
    const stayed = verdict === 'stay';
    const legacy = !verdict ? null : joint
        ? (stayed ? 'Ortak imza' : 'Yarım kalan ortaklık')
        : (stayed ? 'Son söz merkezde' : 'Büyümenin bedeli');
    return {
        ...cast[p.id], memory: memories[p.id][arrival.choiceId], start: arrival.year,
        first, second, debate, council, verdict, trust, legacy, later: answer(15),
    };
}

type Arc = NonNullable<ReturnType<typeof secondTerm>>;
type Chapter = [string, string, ...EventChoice[]];

function choice(id: string, label: string, description: string,
    immediateEffects: Record<string, number>, consequence: string): EventChoice {
    return { id, label, description, immediateEffects, consequence, hiddenEffects: [] };
}

function crossroads(id: CampaignId, a: Arc): Chapter {
    switch (id) {
        case 'mandate': return ['On anahtar eksik', a.memory +
            ' Duru’nun annesi Sevim, otuz başvuruyu önüne serdi. “Çocuklar aynı okulda kalsın istiyorum. Burada kaç ev tutabiliriz?”',
            choice('voice', 'Mahallede 20 ev tut', 'Çocuklar okulda kalır. On aile daha bekler.',
                { publicSupport: -3, stability: 5 }, 'Duru sınıfta yer açtı. On ailenin anahtarlığı boş kaldı.'),
            choice('scale', 'Şehir dışında 30 ev tut', 'Herkes taşınır. İlk otobüs derse yetişmiyor.',
                { publicSupport: 5, economy: 3, stability: -4 }, 'Otuz anahtar dağıtıldı. Yoklama alınırken çocuklar hâlâ yoldaydı.')];
        case 'blackout': return ['Sıcakta son vardiya', a.memory +
            ' Akşam yükü hattın sınırında. Cem, “Çarşıdaki soğuk depoları kapatırsak sabaha her şey bozulur” diyor.',
            choice('voice', 'Gece vardiyasını durdur', 'Depolar çalışır. Fabrika siparişi gecikir.',
                { economy: -6, publicSupport: 3 }, 'Sütler soğuk kaldı. İşçiler bordroda bir gece eksik gördü.'),
            choice('scale', 'Çarşıyı sırayla kapat', 'İhracat yetişir. Esnaf stoklarını kaybedebilir.',
                { economy: 7, publicSupport: -3 }, 'Gemi zamanında kalktı. Sabah balıkçı tezgâhını açmadı.')];
        case 'press': return ['Tek zarflı ihale', a.memory +
            ' Hastanenin yeni bakım ihalesine tek teklif geldi. Selin yeniden ihale istiyor. Başhekim ameliyat listesini gösteriyor.',
            choice('voice', 'İhaleyi yenile', 'Rakip firmalara süre ver. Hastalar bekler.',
                { corruption: -6, publicSupport: -4 }, 'Üç teklif daha geldi. Hastalar başka şehrin yolunu tuttu.'),
            choice('scale', 'Üç aylık sözleşme yap', 'Ameliyatlar sürer. Bakımın fiyatı şirkete kalır.',
                { publicSupport: 5, corruption: 4 }, 'İlk hasta taburcu oldu. Bakım faturası iki katına çıktı.')];
    }
}

function bill(id: CampaignId, a: Arc): Chapter {
    const listened = a.first === 'voice';
    switch (id) {
        case 'mandate': return ['Yoklama defteri', listened
            ? 'Bekleyen on aileden biri kapıda. “Oğlum adresimiz değişirse okuldan ayrılacak.” Sevim son ödeneği istiyor.'
            : 'Otuz evin anahtarı dağıtıldı ama ilk zil otobüsten önce çalıyor. Sevim her sabah boş sıraların fotoğrafını çekiyor.',
            listened
                ? choice('voice', 'On evin kirasını üstlen', 'Son ödeneği kullan. Okulun onarımı bekler.',
                    { publicSupport: 4, economy: -8 }, 'Son on aile de yerleşti. Koridordaki iskele sökülmedi.')
                : choice('voice', 'Erken servis koy', 'Sözleşmeyi kamu öder. Her sabah iki sefer.',
                    { publicSupport: 4, economy: -6 }, 'Duru ilk kez otobüsün zilini okulunkinden önce duydu.'),
            choice('scale', 'Ödeneği okula ayır', 'Okul onarılır. Ulaşımı ve kirayı ilçe çözsün.',
                { economy: 4, stability: 4, publicSupport: -3 }, 'Pencereler değişti. Sevim, ilçenin bütçe toplantısında tek başına kaldı.')];
        case 'blackout': return ['Aynı para iki yere yetmez', listened
            ? 'İşçiler eksik yevmiyelerin bordrolarını getirdi. Cem bu parayla daha büyük bir trafo alabileceğini söylüyor.'
            : 'Esnaf, bozulan malların faturalarını getirdi. Cem trafo büyümezse bu yaz yine aynı sırayı kuracağınızı söylüyor.',
            choice('voice', 'Trafoyu büyüt', 'Gelecek yazı güvenceye al. Zararlar bekler.',
                { stability: 7, publicSupport: -3, economy: -3 }, 'Cem yeni ibreyi taktı. Tazminat dosyaları aynı rafta.'),
            choice('scale', 'Kayıpları öde', 'Parayı bugün dağıt. Kapasite aynı kalır.',
                { publicSupport: 6, stability: -5, economy: -5 }, 'Ödemeler hesaplara geçti. Cem yaz nöbetlerini iki katına çıkardı.')];
        case 'press': return ['Kayıp satır', listened
            ? 'İhaleye katılanlardan biri hasta sevklerini de üstlenmiş. Selin, “Aynı yolculuğa kaç kez para verdik?” diye soruyor.'
            : 'Yeni faturada bakım ücreti ikiye katlandı. Selin, takılmayan parçalar için de para istendiğini söylüyor.',
            choice('voice', listened ? 'Sevk kayıtlarını denetlet' : 'Faturaları denetlet',
                'Bağımsız inceleme başlar. Ödemeler durur.',
                { corruption: -7, stability: -4, publicSupport: 2 }, 'Müfettişler iki ayrı satırda aynı seri numarasını buldu.'),
            choice('scale', 'Acil ödeneği imzala', 'Hizmet kesilmez. Hesap seçimin sonrasına kalır.',
                { publicSupport: 5, economy: -4, corruption: 5 }, 'Başhekim nöbet listesini yazdı. Selin’in sorusu tutanağa girmedi.')];
    }
}

function debate(id: CampaignId, a: Arc): Chapter {
    const direct = a.second === 'voice';
    const lines = {
        mandate: {
            question: direct ? '“Bu çocukların yol masrafını seneye kim ödeyecek?”' : '“Evi saydın. Okula yetişemeyen çocuğu hangi tabloda saydın?”',
            show: 'Yoklama defterini aç', pitch: 'Anahtar törenini yayınla',
            reply: 'Sevim masaya bir anahtar ve bir otobüs bileti bıraktı. “Bizim için ikisi bir.”',
            risk: 'Ekrandaki boş sıraları ilk fark eden Duru oldu.',
            prepared: 'Stüdyo alkışladı. Sevim, sabah otobüsünün saatini ekrana tuttu.',
        },
        blackout: {
            question: direct ? '“Yeni trafoyu aldın. Geçen yazın zararını kim ödeyecek?”' : '“Parayı ödedin. Bu akşam kimi karanlıkta bırakacaksın?”',
            show: 'Yük testini canlı yap', pitch: 'Ödeme takvimini duyur',
            reply: 'Cem ceketinden eski bir sigorta çıkardı. “Bunu bir gecede altı kez değiştirdim.”',
            risk: direct ? 'İbre yeşilde kaldı. Bu kez ilk soru tazminatlardı.' : 'İbre kırmızıya dayandı. Cem yayında iki dükkânın ışığını kıstı.',
            prepared: 'Rakamlar ekrana sığdı. Kesinti saatlerine yer kalmadı.',
        },
        press: {
            question: direct ? '“Aynı numara iki faturada. Bağışçılarımızın adlarını birlikte açalım mı?”' : '“Hastaneye ödemeyi yaptın. İki partinin bağışçılarını da açıklayalım mı?”',
            show: 'İki listeyi karşılaştır', pitch: 'İhale bedelini ilan et',
            reply: 'Selin iki dosyayı yan yana koydu. “Şimdi aynı soruyu ikinize de soracağım.”',
            risk: 'İki listede de aynı ticari ad vardı. Selin şirket numaralarını istedi.',
            prepared: 'İhale bedeli alt yazıda üç kez geçti. Şirket adı hiç görünmedi.',
        },
    }[id];
    const choices = [
        choice('live', lines.show, 'Soruları kabul et. Belgeler herkese açılır.',
            { publicSupport: direct ? 4 : -4, corruption: -5, mediaControl: -4 }, lines.risk),
        choice('spot', lines.pitch, 'Hazır filmi göster. Karşılıklı sorular iptal.',
            { mediaControl: 7, stability: 3, publicSupport: -3 }, lines.prepared),
    ];
    if (a.trust >= 2) {
        choices.push(choice('mic', 'Sözü ' + ({ mandate: 'Sevim’e', blackout: 'Cem’e', press: 'Selin’e' })[id] + ' ver',
            'İkinize de soru soracak. Yayına müdahale edemezsin.',
            { publicSupport: 6, stability: -5, mediaControl: -6 }, lines.reply));
    }
    return ['Canlı yayında', 'Eski belediye başkanı Nehir Sarp bu seçimde rakibin. Kameraya döndü. ' + lines.question,
        ...choices];
}

// Only a proposal actually used on air carries into the next year.
function airedProposal(id: CampaignId, debate?: string) {
    switch (debate) {
        case 'backstage_Ece': return {
            mandate: 'İlk veli bilet parasını aldı. Ece’ye bir harita getirdi. “Otobüs şu yokuşa kadar çıkamaz mı?”',
            blackout: 'Fırıncı tamir fişini Ece’ye verdi. Şirket, motorun yandığı saatte kesinti olmadığını söylüyor.',
            press: 'Parasını geri alan anne Ece’ye makbuzu uzattı. Selin aynı şirket adını iki bağış listesinde de buldu.',
        }[id];
        case 'backstage_Orhan': return {
            mandate: 'Orhan’ın kurula aldığı şoför, ilçe başkanının ortağı. Çizdiği rotada Duru’nun durağı yok.',
            blackout: 'Orhan’ın heyete aldığı usta kardeşinin dosyasını açtı. Kesinti şirkete göre bir saat, ustaya göre üç.',
            press: 'Orhan’ın kurula aldığı sayman kendi topladığı bağışı onayladı. Selin aynı adı rakip listede de buldu.',
        }[id];
        case 'backstage_Nehir': return {
            mandate: 'Veliler Nehir’le açtığın iki bütçeyi inceledi. Duru’nun hattında parası ödenmiş bir durak kayıp.',
            blackout: 'Nehir’le açtığın iki kayıt arasında kırk dakika var. Fırıncı o arada duran sayacın fotoğrafını getirdi.',
            press: 'Nehir’le açtığın iki listede aynı şirket adı var. Selin ihale tarihini işaretledi. “Bağışlar o gün mü geldi?”',
        }[id];
        default: return undefined;
    }
}

function handoff(id: CampaignId, a: Arc, crossedBallot: boolean): Chapter {
    const mic = a.debate === 'mic';
    const open = a.debate !== 'spot';
    const lead = crossedBallot ? 'Sarp seçim tutanağını da dosyaya ekledi. ' : '';
    const proposal = airedProposal(id, a.debate);
    switch (id) {
        case 'mandate': return ['Haritada görünmeyen yokuş', lead + (proposal ?? (mic
            ? 'Sevim yayındaki bileti Duru’ya verdi. Velilerle birlikte servis rotası çizdiler.'
            : open ? 'Yoklama defteri açılınca veliler Duru’yla yeni durakları işaretledi.'
            : 'Tören görüntülerinde olmayan yolu Duru yürüyerek ölçtü. Veliler haritayı sana getirdi.')),
            choice('council', 'Rotayı veliler seçsin', 'Mahalle kendi duraklarını belirler. Hat uzar.',
                { economy: -4, publicSupport: 5 }, 'Duru’nun çizdiği durak okulun yeni haritasına girdi.'),
            choice('office', 'En kısa hattı onayla', 'Merkezden tek güzergâh çıkar. Yakıt azalır.',
                { economy: 6, publicSupport: -4 }, 'Yeni durak açıldı. Duru yokuşun haritada görünmediğini söyledi.')];
        case 'blackout': return ['Saat kimin saati?', lead + (proposal ?? (open
            ? a.second === 'voice' ? 'Yeni trafo sınavı geçti. Eski kesintilerin süresi tartışılıyor.' : 'Yayın bitti, hat yine zorlandı. Kesinti saati konusunda iki ayrı kayıt var.'
            : 'Ödeme takvimi açıklandı. İlk başvurudaki süre şirket kayıtlarıyla uyuşmuyor.')),
            choice('council', 'Sayaçları mahalleye aç', 'Herkes kendi sokağını görür. Şirket itiraz eder.',
                { stability: -4, corruption: -5, publicSupport: 4 }, 'Cem ilk nöbet çizelgesini bakkalın vitrinine astı.'),
            choice('office', 'Şirket kaydını esas al', 'Ödemeler hızlanır. İtirazlar şirkete gider.',
                { economy: 5, corruption: 5, publicSupport: -3 }, 'Tek bir saat geçerli oldu. Fırıncı duvar saatini fotoğrafladı.')];
        case 'press': return ['Aynı tabela', lead + (proposal ?? (open
            ? 'Selin iki bağış listesinde aynı ticari adı buldu. Şirketlerin sahiplerini gösteren kayıt sende.'
            : 'Selin’in elinde iki benzer şirket adı var. Seçimde yayımlamadığın kayıtları tekrar istiyor.')),
            choice('council', 'Bağımsız heyete teslim et', 'Gazeteciler incelemeyi izler. İki parti de itiraz eder.',
                { corruption: -6, stability: -4, publicSupport: 3 }, 'Heyet iki farklı şirket numarası buldu. Selin ticaret siciline gitti.'),
            choice('office', 'Bakanlıktan yanıt iste', 'İnceleme içeride kalır. Kabine rahatlar.',
                { stability: 6, mediaControl: 4, publicSupport: -4 }, 'Bakanlığın mektubunda iki imza vardı. Adres hanesi boştu.')];
    }
}

function closing(id: CampaignId, a: Arc): Chapter {
    const joint = a.council === 'council';
    switch (id) {
        case 'mandate': return ['İlk durakta', joint
            ? 'Duru’nun durağında bir tekerlekli sandalye bekliyor. Yeni minibüsün rampası yok.'
            : 'Yokuştaki ilk sabah. Bir öğrenci sandalyesiyle durağa ulaşamadı. Sevim aynı hattı seninle yürümek istiyor.',
            choice('stay', joint ? 'Rampalı aracı getir' : 'Durağı aşağı taşı',
                'Yeni ilçeyi beklet. Önce bu hattı tamamla.',
                { economy: -5, publicSupport: 5 }, joint
                    ? 'Duru kapıya kendi çizdiği haritayı astı. Bugün sınıfta boş sıra yoktu.'
                    : 'Sevim düzeltilmiş haritayı oğlanın annesine götürdü. Bu kez durağa birlikte geldiler.'),
            choice('expand', 'Yeni ilçeye geç', 'Bir hat daha aç. Bu durak için ödenek kalmaz.',
                { economy: 4, publicSupport: -4 }, 'İkinci ilçede ilk otobüs kalktı. Duru yoklama defterinde bir kutuyu boş bıraktı.')];
        case 'blackout': return ['Gece 02.13', joint
            ? 'Cem’in telefonu çalmadan mahalle aradı. Sayaçlar durmuş ama hastanede ışık var.'
            : 'Fırıncı Cem’in kapısında. Sokak karanlık. Şirketin ekranında arıza görünmüyor.',
            choice('stay', 'Gece ekibini çıkar', 'Nöbet bütçesini kullan. Yeni hat beklesin.',
                { economy: -5, stability: 6, publicSupport: 3 }, joint
                    ? 'Yeni usta arızayı buldu. Cem bu kez çırak koltuğunda eve döndü.'
                    : 'Cem sokağı aydınlattı. Şirketin arıza kaydı sabah açıldı.'),
            choice('expand', 'Sabah raporunu bekle', 'Yeni hattın bütçesini koru. Sokak sabaha kadar bekler.',
                { economy: 5, publicSupport: -5 }, 'Sabah ilk dilekçe fırından geldi. İçinde pişmemiş bir somunun fotoğrafı vardı.')];
        case 'press': return ['Düzeltme baskısı', joint
            ? 'Adresler aynı, sahipler farklı. Selin başlığı değiştirecek. “Baskıya on dakika var. Raporun ekleri de gelecek mi?”'
            : 'Adres hanesi hâlâ boş. Selin dizgiyi durdurdu. “İki ayrı şirket mi? Belgeyi görmeden basmam.”',
            choice('stay', 'Sicil eklerini yayımla', 'Kişisel bilgileri çıkar. İki parti de açıklama yapsın.',
                { corruption: -7, stability: -4, publicSupport: 3 }, joint
                    ? 'Selin iki şirketi ayıran kaydı bastı. Gazetenin altına heyetin düzeltmesini ekledi.'
                    : 'Ekler iki ayrı şirketi gösterdi. Selin, bakanlığın boş bıraktığı haneyi ilk sayfaya koydu.'),
            choice('expand', 'Kısa açıklamayla yetin', 'Yeni ihalelere geç. Gazete belgeyi bekler.',
                { stability: 5, publicSupport: -4, mediaControl: 3 }, 'İhale takvimi basıldı. Selin’in masasında iki şirket için hâlâ tek dosya vardı.')];
    }
}

function reunion(id: CampaignId, a: Arc): Chapter {
    const stayed = a.verdict === 'stay';
    const joint = a.council === 'council';
    const question = {
        mandate: stayed ? 'Duru artık seçmen. “Bizim durağı düzelttin. Şimdi diğer okullar da bekliyor.”' :
            'Duru ilk oyunu kullanacak. Elinde o sabah boş kalan sıranın fotoğrafı var.',
        blackout: stayed ? 'Cem bu kez stüdyoya elinde yeni ustaların nöbet çizelgesiyle geldi.' :
            'Cem, fırıncının o sabah yazdığı dilekçeyi ilk kez kameraya gösteriyor.',
        press: stayed ? 'Selin iki sicil kaydını getirdi. “Her ihalede sizden ayrıca izin mi isteyeceğiz?”' :
            'Selin üç yıldır bekleyen eklerin dosya numarasını canlı yayında okudu.',
    }[id];
    return ['İkinci karşılaşma', question + ' Nehir Sarp soruyor. “Karar yetkisini yerel kurullara bırakıyor musun?”',
        choice('local', joint ? 'Kurulları kalıcı yap' : 'Yetkiyi yerelde paylaş',
            'Kurullar kendi harcamasını yayımlar. Merkez yetki kaybeder.',
            { corruption: -6, publicSupport: joint ? 4 : 2, stability: -5 },
            a.subject + ' ilk bütçeyi oyladı. Sarp tutanağın bir kopyasını istedi.'),
        choice('central', 'Bütçeyi merkezde tut',
            'Tek imzayla ilerle. Yerel itirazları bakanlık dinler.',
            { economy: 4, stability: 6, publicSupport: stayed ? -2 : -5 },
            'Bütçe aynı gece geçti. Yerel kurullar koridorda söz sırası bekledi.')];
}

// A previous build may already have dealt a different card for a given year.
// Only continue an unbroken chain. Never invent a missing choice in an old save.
export function continuationEvent(state: GameState): GameEvent | null {
    const p = state.campaign;
    const step = state.meta.yearsInPower + 1;
    if (!p || state.meta.gameOver || step < 8 || (step > 12 && step !== 15)) return null;
    const arc = secondTerm(p);
    if (!arc || state.meta.currentYear !== arc.start + step - 7 ||
        p.journal.some(row => row.year === state.meta.currentYear)) return null;
    const election = step === 10 || step === 15;
    if (election !== (state.meta.nextElectionYear === state.meta.currentYear)) return null;
    if ((step >= 9 && !arc.first) || (step >= 10 && !arc.second) ||
        (step >= 11 && !arc.debate) || (step >= 12 && !arc.council) ||
        (step === 15 && !arc.verdict)) return null;
    const chapter = step === 8 ? crossroads(p.id, arc)
        : step === 9 ? bill(p.id, arc)
        : step === 10 ? debate(p.id, arc)
        : step === 11 ? handoff(p.id, arc, state.elections.some(e => e.year === arc.start + 3 && (!e.won || e.fraudDiscovered)))
        : step === 12 ? closing(p.id, arc)
        : reunion(p.id, arc);
    const [title, description, ...choices] = chapter;
    // Existing indices (including the trust-gated microphone) must never move.
    if (election) {
        const extra = backstageChoice(state, step === 10 ? 2 : 3);
        if (extra) choices.push(extra);
    }
    return {
        id: key(p.id, step), title, description, choices, severity: 2, maxOccurrences: 1,
        category: election ? EventCategory.ElectionSeason : EventCategory.Opportunity,
    };
}
