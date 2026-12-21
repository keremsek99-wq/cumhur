import type { CampaignId } from './campaign';
import { secondTerm } from './secondTerm';
import type { GameState } from './types';

export interface RivalReply {
    quote: string;
    year: number;
    choice: string;
}

const steps = [8, 9, 10, 11, 12, 15] as const;
type Arc = NonNullable<ReturnType<typeof secondTerm>>;

// A line may remember an earlier choice, never a later vote or a live poll.
function lines(id: CampaignId, arc: Arc, kept: boolean) {
    const first = arc.first === 'voice';
    const second = arc.second === 'voice';
    const joint = arc.council === 'council';
    const stayed = arc.verdict === 'stay';
    switch (id) {
        case 'mandate': return {
            8: {
                voice: kept
                    ? 'Bin aileye sözünü tuttun. Kapıdaki on aileye hangi tarihi vereyim?'
                    : 'İlk sözün yarım kaldı. Bu on aileye bari bir tarih ver.',
                scale: 'Otuz anahtarı da saydım. Şimdi gel, ilk derste yoklama alalım.',
            },
            9: {
                voice: first
                    ? 'Son on aile de yerleşti. Okulun iskelesini hangi bütçeyle sökeceğiz?'
                    : 'Servisi erkene alman iyi oldu. Duru seneye de aynı saatte binebilecek mi?',
                scale: first
                    ? 'Pencerelerden bakınca hâlâ ev bekleyen on aileyi görüyorum.'
                    : 'Yeni pencereden ilk otobüsü görebilirsin. Dersin ortasında geçiyor.',
            },
            10: {
                live: second
                    ? 'Defteri açtın, sağ ol. Şimdi gelecek yılın bütçesinde bu çocukları bulalım.'
                    : 'Boş sıraları gördük. O çocukların adlarını da tek tek okuyalım mı?',
                spot: 'Törenin sesini kısalım. Sevim ilk otobüsün saatini söylesin.',
                mic: 'Sevim haklı. Ben de belediyedeyken evleri saydım, biletleri unuttum.',
                backstage_Ece: 'İlk velinin bilet parasını verdin. Gelecek ay o otobüse kim para ayıracak?',
                backstage_Orhan: 'Şoförleri dinlerim. İlçe başkanının ortağı nasıl kurul üyesi oldu?',
                backstage_Nehir: 'Veliler Duru’nun hattını seçti. Önce benim belediye bütçemi açalım.',
            },
            11: {
                council: 'Duru’nun çizdiği durağa ben de imza atarım. Yolu her sabah o yürüyor.',
                office: 'Kâğıtta en kısa yol bu. Yarın çantayı sen taşı, yokuşu birlikte çıkalım.',
            },
            12: {
                stay: joint
                    ? 'Bugün herkes sınıfta. Ben olsam o rampayı bütün servislerde şart koşarım.'
                    : 'Durağı aşağı aldın. Keşke o yokuşu ilk imzadan önce yürüseydik.',
                expand: joint
                    ? 'İkinci hattı açtın. İlk otobüse hâlâ sandalyesiyle binemeyen bir çocuk var.'
                    : 'Yeni ilçeye giderken şu yokuştan geç. Durakta kimin eksik olduğunu gör.',
            },
            15: {
                local: stayed
                    ? 'Duru ilk oyunu verecek. Şimdi başka okulların yol parasında da sözü var.'
                    : 'Duru o boş sıranın fotoğrafını sakladı. İlk bütçede nereye para ayırdınız?',
                central: joint
                    ? 'Velilere durak seçtirdin. Bütçeyi konuşurken neden kapıda kaldılar?'
                    : 'Duru artık seçmen. Bize oy verebiliyor, kendi hattına bütçe ayıramıyor.',
                backstage_Ece: 'Çocuklar derse yetişti. Peki taksi parasını peşin veremeyen veli ne yapacak?',
                backstage_Orhan: 'Üç veli imza attı. Şoförü tek başına parti temsilcisi mi seçti?',
                backstage_Nehir: 'Duru, boş dönen otobüs benim partiminse de o ödemeyi durdur.',
            },
        };
        case 'blackout': return {
            8: {
                voice: 'Sütü kurtardın. Bir yevmiyesi eksilen işçi o sütü nasıl alacak?',
                scale: kept
                    ? 'On iki mahalleye hat çektin. Balıkçı bu sabah tezgâhını neden açamadı?'
                    : 'Gemi vaktinde kalktı. Çarşıya söz verdiğin elektrik ne zaman gelecek?',
            },
            9: {
                voice: first
                    ? 'Yeni trafoya itirazım yok. Eksik yevmiyeleri de o dosyadan çıkaralım.'
                    : 'Cem’in trafosu hazır. Balıkçının zararını hangi gün ödeyeceksin?',
                scale: first
                    ? 'Yevmiyeleri ödedin. Cem iki kat nöbet tutunca trafonun gücü artıyor mu?'
                    : 'Bu yazın zararını ödedin. Gelecek yaz balıkçı yine fişi mi çekecek?',
            },
            10: {
                live: second
                    ? 'İbre yeşilde, Cem’in hakkını teslim edelim. Tazminat dosyası nerede?'
                    : 'Yayını kurtarmak için iki dükkânı kıstık. Kamerayı şimdi oraya çevirin.',
                spot: second
                    ? 'Ödeme takvimi ekranda. Bir de hesabına para yatan birini görelim.'
                    : 'Ödeme tarihlerini okudum. Bu akşam ışıklar kaçta sönecek?',
                mic: 'Cem altı kez sigorta değiştirmiş. Biz iki aday bir vardiya tutalım mı?',
                backstage_Ece: 'Fırıncıya motorun parasını söz verdin. Tamir fişini ödeme gelene dek saklasın.',
                backstage_Orhan: 'Usta kardeşinin zararını hesaplayacak. O dosyaya başka kim bakabilir?',
                backstage_Nehir: 'İki kayıt arasında kırk dakika var. Fırıncı önce benim kaydımı sorgulasın.',
            },
            11: {
                council: 'Sayacı mahalleye açtın. Ben de bu akşam nöbeti bakkalın camından okuyacağım.',
                office: 'Fırıncının saatiyle şirketinki tutmuyor. Hakem de mi şirket olacak?',
            },
            12: {
                stay: joint
                    ? 'Mahalle haber verdi, yeni usta yetişti. Cem’in bu gece uyumasına sevindim.'
                    : 'Cem sokağı aydınlattıktan sonra şirket arızayı gördü. Hangi saate güvenelim?',
                expand: joint
                    ? 'Mahalle gece haber verdi. Sabah raporunda o pişmemiş ekmek de var mı?'
                    : 'Şirketin ekranında arıza yoktu. Fırıncının fotoğrafını oraya asalım.',
            },
            15: {
                local: stayed
                    ? 'Nöbeti tutanlar artık parasına da karar veriyor. Bu konuda yanındayım.'
                    : 'Fırıncının dilekçesini ilk bütçe toplantısında ben okuyacağım.',
                central: joint
                    ? 'Sayacı mahalleye açmıştın. Bütçe konuşulunca o kapı neden kapandı?'
                    : 'Bütçeyi bir gecede geçirdin. Gece nöbetindekileri ne zaman dinleyeceksin?',
                backstage_Ece: 'Kasabın eti kurtuldu. Soğuk deponun kira fişini mahalleye açman iyi oldu.',
                backstage_Orhan: 'Partinin temsilcisi kendi sokağını sona yazmış. İlk kesintiyi kim üstlendi?',
                backstage_Nehir: 'Cem iki faturayı da astı. Mahalle o ek ücreti durdurmakta haklı.',
            },
        };
        case 'press': return {
            8: {
                voice: 'Üç teklif daha geldi. Başka şehre giden hastaların yol parasını da hesapladın mı?',
                scale: kept
                    ? 'On belgeyi de açtın. Şu iki katına çıkan faturayı da görelim.'
                    : 'İlk dosyada hâlâ eksik var. Bu kez bakım faturasını tam görelim.',
            },
            9: {
                voice: first
                    ? 'Aynı seri numarası iki satırda. Bir hasta kaç kez yola çıktı?'
                    : 'İkinci satırı bulduk. Şimdi o parçayı kimin teslim aldığını soralım.',
                scale: first
                    ? 'Selin’in sorusunu tutanağa ben geçireyim. Bir sevke kaç kez para verdik?'
                    : 'Acil ödeneği imzaladın. Takılmayan parçanın parasını da mı ödedik?',
            },
            10: {
                live: 'O isim benim listemde de var. Selin, sicil numarasını önce benden iste.',
                spot: 'Bedeli üç kez okudun. Parayı alan şirketin adını bir kez söyler misin?',
                mic: 'Selin, ilk soruyu bana sor. Benim saymanım da bu yayını izlesin.',
                backstage_Ece: 'Bir anne parasını geri aldı. Kaç ailenin makbuzu hâlâ Ece’nin elinde?',
                backstage_Orhan: 'Sayman kendi topladığı bağışları denetleyecek. Benimkine de bu yetkiyi verir misin?',
                backstage_Nehir: 'Selin ihale tarihini sordu. İki liste de önünde, önce benim bağışçılarıma bakalım.',
            },
            11: {
                council: 'Kendi partim de itiraz etti. Heyet iki şirketi de incelesin.',
                office: 'İki imza atmışlar. Şirketin adresini yazacak üçüncü birini mi bekliyoruz?',
            },
            12: {
                stay: joint
                    ? 'İsim aynı, sahipler farklı. Ben de düzeltmemi ilk sayfadan yapacağım.'
                    : 'Boş haneyi Selin doldurdu. Bakanlık bu belgeyi neden sakladı?',
                expand: joint
                    ? 'Heyetin eklerini hâlâ bekliyoruz. Yeni ihalede kiminle masaya oturacağız?'
                    : 'Bakanlık adresi boş bıraktı. Sen de iki satırla dosyayı kapattın.',
            },
            15: {
                local: stayed
                    ? 'Selin artık kapımızda izin beklemeyecek. Benim partimin hesabını da sorsun.'
                    : 'Kurulun ilk tutanağına Selin’in üç yıldır beklediği dosya numarasını yazalım.',
                central: joint
                    ? 'Heyete iki partiyi de incelettin. Bütçeyi emanet ederken ne değişti?'
                    : 'Tek imzayla bütçe geçti. Selin bir belge için kaç imza toplasın?',
                backstage_Ece: 'Stajyerin kopya parasını ilçe ödedi. O dosyada benim adım varsa da basın.',
                backstage_Orhan: 'Tanıklar imza attı. Selin arşive girmek için il başkanını neden bekliyor?',
                backstage_Nehir: 'Selin eksik eki buldu. Ödeme dursun, önce benim partim hesabını versin.',
            },
        };
    }
}

// Anchor the calendar to the recorded return, just as continuationEvent does.
// A gap ends the arc. Unrelated decisions in years 13 and 14 are not part of it.
function latestThrough(state: GameState, until: number): RivalReply | null {
    const p = state.campaign;
    if (!p || !Array.isArray(p.journal)) return null;
    const arc = secondTerm(p);
    if (!arc) return null;
    const script = lines(p.id, arc, p.outcome === 'kept');
    let reply: RivalReply | null = null;
    for (const step of steps) {
        const year = arc.start + step - 7;
        if (year > until || year > state.meta.currentYear) break;
        const row = p.journal.find(entry => entry.year === year && entry.eventId === `voice_${p.id}_${step}`);
        const choices: Record<string, string> = script[step];
        if (!row || typeof row.choice !== 'string' || !row.choice.trim() ||
            !Object.prototype.hasOwnProperty.call(choices, row.choiceId)) break;
        reply = { quote: choices[row.choiceId], year, choice: row.choice };
    }
    return reply;
}

export function rivalReply(state: GameState, year: number): RivalReply | null {
    const reply = latestThrough(state, year);
    return reply?.year === year ? reply : null;
}

export function latestRivalReply(state: GameState): RivalReply | null {
    return latestThrough(state, state.meta.currentYear);
}
