import { EventCategory, type EventChoice, type GameEvent } from '../engine/types';
import type { CampaignId } from '../engine/campaign';

function choice(id: string, label: string, description: string,
    immediateEffects: Record<string, number>, consequence: string): EventChoice {
    return { id, label, description, immediateEffects, consequence, hiddenEffects: [] };
}

// A year of unrelated national business separates the election from the
// return of a familiar person. The original pledge verdict stays on record.
function revisit(campaign: CampaignId, outcome: 'kept' | 'broken', title: string,
    description: string, ...choices: EventChoice[]): GameEvent {
    return {
        id: `return_${campaign}_${outcome}`,
        category: outcome === 'kept' ? EventCategory.Opportunity : EventCategory.PublicProtest,
        severity: 2, maxOccurrences: 1, title, description, choices,
        followUp: { campaign, outcome, yearInOffice: 7 },
    };
}

export const followUps: GameEvent[] = [
    revisit('mandate', 'kept', 'Duru’nun yeni listesi',
        'Bin aile için sözünü tuttun. Duru’nun annesi bu kez ev sahipleriyle geldi. Kiralar sabit ama apartmanın çatısı akıyor. Ustalar peşin istiyor.',
        choice('municipal', 'Onarımı belediyeye ver', 'Fatura Hazineye gider. Kiralar değişmez.',
            { publicSupport: 7, economy: -7 }, 'Yağmurlu gecede Duru ilk kez yatağını pencerenin altına çekti.'),
        choice('cooperative', 'Apartman fonu kur', 'Ev sahipleri ve kiracılar masrafı paylaşır.',
            { economy: 5, publicSupport: -4, stability: 3 }, 'İlk aidat tartışıldı. İkinci toplantıda çatı ustası da masadaydı.')),
    revisit('mandate', 'broken', 'Duru’nun boş sırası',
        'Verdiğin kira sözü yarım kaldı. Duru’nun sınıfından altı çocuk uzak mahallelere taşındı. Öğretmen, boş sıraların fotoğrafını gönderdi.',
        choice('bus', 'Okul servisi ayarla', 'Çocuklar aynı sınıfa döner. Kira sorunu sürer.',
            { publicSupport: 5, economy: -3 }, 'Altı çocuk pazartesi sabahı aynı minibüsten indi.'),
        choice('rent', 'Yeni konut bütçesi aç', 'Kalıcı çözüm için başka yatırımları ertele.',
            { economy: -8, publicSupport: 9, stability: -3 }, 'Duru’nun annesi yeni başvuru masasının ilk gönüllüsü oldu.')),
    revisit('blackout', 'kept', 'Cem’in izin kâğıdı',
        'On iki mahallede yedek hat var. Komşu şehir kendi şebekesini kurmak için Cem’in ekibini bir yıllığına istiyor. Bakımı kim yapacak?',
        choice('share', 'Ekibi altı ay gönder', 'Komşular iş öğrenir. Yerel bakım gecikir.',
            { publicSupport: 7, stability: -5 }, 'Cem’in ilk öğrencileri dönüşte onu istasyondan aldı.'),
        choice('school', 'Ustalar için okul aç', 'Yeni bir kuşak yetişir. Maliyeti sen ödersin.',
            { economy: -6, stability: 7 }, 'Cem ders zilini, eski trafonun alarm düğmesinden yaptı.')),
    revisit('blackout', 'broken', 'Cem gene gece vardiyasında',
        'Tüm mahallelere yedek hat götüremedin. Cem, iki sokak arasına uzatılmış yüzlerce kablonun fotoğrafını gönderdi. İlk yağmur yaklaşıyor.',
        choice('mobile', 'Seyyar trafo kirala', 'Yeni hat kurulana kadar masrafı kamu üstlenir.',
            { publicSupport: 7, economy: -6 }, 'Cem gece boyunca söktüğü kabloları bir kamyona zor sığdırdı.'),
        choice('shifts', 'Dönüşümlü kesintiye geç', 'Herkes aynı saatleri paylaşır. Gece mesaisi aksar.',
            { stability: 7, publicSupport: -5 }, 'Fırıncı hamuru, elektrik takvimine göre yoğurmaya başladı.')),
    revisit('press', 'kept', 'On birinci belge',
        'On ihale belgesini yayımladın. Selin bu sabah bir zarf daha getirdi. Taşeron, bütün hastane ödemelerini geri vermek için davanın kapanmasını istiyor.',
        choice('trial', 'Davayı sürdür', 'Para bekler. Bütün tanıklar dinlenir.',
            { corruption: -8, economy: -5, stability: -3 }, 'Duruşma defterine ilk kez taşeronun gerçek sahibinin adı yazıldı.'),
        choice('settlement', 'Parayı geri al', 'Hastane borçlarını kapatır. Dosya kapanır.',
            { economy: 9, corruption: 5, publicSupport: -4 }, 'Hastaneye yeni cihaz alındı. Selin’in son sorusu yanıtsız kaldı.')),
    revisit('press', 'broken', 'Baskısı tükenen sayı',
        'İhale belgelerinin bir kısmı hâlâ kapalı. Selin’in son haberi bir saatte tükendi. Mahkeme, eksik belgeler için bugün yanıt bekliyor.',
        choice('open', 'Arşivi mahkemeye aç', 'Soruşturma yeniden başlar. Ortakların huzursuz.',
            { corruption: -7, stability: -6, publicSupport: 4 }, 'Selin, duruşma çıkışında kameraya bir tomar makbuz gösterdi.'),
        choice('summary', 'Özet raporu gönder', 'Kabine dağılmaz. Gazete itiraza hazırlanır.',
            { stability: 6, publicSupport: -6, corruption: 3 }, 'Gazete boş bıraktığı iki sayfayla ikinci baskıyı yaptı.')),
];
