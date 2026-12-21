# Cumhur · İktidarın Bedeli

**Tasarım kararı**  ·  21 Aralık 2026

Bir aileye verdiğin sözü tutmak için kaç oy kaybetmeyi göze alırsın? Oyuncunun ilk beş kararını bu soru taşıyor. Her yılın sonunda bir insanın hayatında ne değiştiğini görüyor. Seçim gecesinde iki ayrı sonuç alıyor. Sözünü tuttu mu? İktidarda kaldı mı?

Eski tasarımın kaynağı [ilk depo sürümünde](https://github.com/keremsek99-wq/cumhur/blob/d02d21a258e9e06713cff85c236709a30e858a01/GAME_DESIGN_DOCUMENT.md) duruyor. Bu belge oynanabilen sürümü ve sonraki denemeleri ayırır.

## 1. Depo incelemesi

| İlk sürümdeki bulgu | Yeni davranış | Nasıl sınanır |
| --- | --- | --- |
| Ana menü, beş giriş adımı ve ek öğretici kararın önündeydi. İsim ve ekip seçiminin sonucu belirsizdi. | Tek dokunuşla ilk olay açılır. İsim, dört ittifak ve dört zorluk Senaryolar ekranında isteğe bağlıdır. | Sıfır kurulumda ilk karara kadar geçen süreyi gözle. |
| 11 yatay sekme ana kararı, ayarları, mağazayı ve tüm devlet birimlerini aynı sıraya koyuyordu. | Gündem, Kabine, Defter sabittir. Yedi ayrıntı ekranı Kabine altındadır. | Küçük ekranda tüm birimlere girip karara dön. |
| Seçenekler bazen yalnız puan değiştiriyordu. Sonucun hangi tercihten geldiği unutuluyordu. | İlk beş karar birbirine bağlandı. Sonraki olaylara özgü sonuç metinleri ve yedinci yıl geri dönüşü var. | Aynı başlangıcı iki farklı yoldan oyna, ikinci olayı ve defteri karşılaştır. |
| Seçim puanında kullanılmayan hilenin etkisi vardı. Dar farkla kayıpta görev devri ilerlemeyebiliyordu. | Adil sonuç, müdahale ve itiraz ayrı. Sonuç kayıtta tutulur. Adil yenilgide görev devri ve arşivleme var. | Seçimden önce ve sonuçtan sonra yeniden yükle, oy sayımı değişmemeli. |
| Tur yenileme, birikmiş etkiler ve yetersiz eylem kontrolü tekrar hesaplamaya açıktı. | Yıl başı işlemleri bir kez yürür. Puan ve bekleme süresi motor düzeyinde kontrol edilir. Her mektup bir kez cevaplanır. | Aynı düğmeye art arda bas. Yıl, aksiyon puanı ve etki sayısını karşılaştır. |
| Otomatik kayıt ve elle kaydedilen ilk yuva farklı anahtarlardaydı. Seçim ve kriz bilgileri eksikti. | Sürüm 3 kontrol noktaları bekleyen kararı, seçim, kriz ve yıl sonunu taşır. Eski veriler tarih sırasıyla okunur. Son sağlam yedek korunur. | Bozuk, eski ve ileri sürüm kayıtlarıyla test et. |
| Beş ayrı ürün arasında reklam kaldırma ve puan satışı da vardı. Uygulamada etkin reklam ağı yoktu. | Ana oyun ücretsiz ve reklamsız. Tek ürün, iki farklı hikâye. İade ve geri yükleme StoreKit hakları üzerinden izlenir. | Ürün bulunmadığında tutar ve ödeme düğmesi sunulmamalı. |
| İngilizce seçeneği tekrar Türkçe döndürüyordu. Ses motoru tarayıcıya özeldi. Eski sürüm bilgisi ve örnek Expo simgesi kalmıştı. | Türkçe arayüz, çalışan titreşim tercihi, uygulama yapılandırmasından sürüm, özgün simge. | Ayarı değiştir, kapatıp aç. İngilizce ve yerel ses vaat edilmez. |

İlk depo sürümünde TypeScript ve iOS JavaScript paketi başarılıydı. Yedi Jest grubunda 88 testin altısı geçmiyordu. Dördü gizli tehdit eşikleri, ikisi başlangıç takvimiyle ilgiliydi. [İlk kontrol kaydı](https://github.com/keremsek99-wq/cumhur/actions/runs/50821487558).

## 2. Örneklerden alınan kararlar

| Ürün | Kamuya açık kanıt | Cumhur’daki karşılık |
| --- | --- | --- |
| [BitLife](https://apps.apple.com/us/app/bitlife-life-simulator/id1374403536) | ABD mağaza sayfası metin ve seçim temelli kişisel yaşamı öne çıkarıyor. İnceleme anında yaklaşık 1,8 milyon değerlendirme ve 4,8 puan vardı. | Karar defteri, kişisel sonuç, alternatif ilk karar ve tekrar oynama. |
| [Reigns](https://apps.apple.com/us/app/reigns/id1114127463) | Apple editör seçimi. Yıllık dilekler, karşıt gruplar ve geciken bedeller oyunun temelinde. | Ana ekranda tek mesele ve birkaç anlaşılır tercih. Ekonomi ile halk desteği aynı anda kazandırmak zorunda değil. |
| [Suzerain](https://apps.apple.com/us/app/suzerain/id1590033408) | Siyasi hikâyeleri ayrı paketler halinde sunuyor. | Oyuncu alternatif siyasi hikâyeleri seçtiğinde içerik paketiyle karşılaşır. |

Bunlar ürünlerde gözlenen özelliklerdir. Rakiplerin özel satış hunisi, geri dönüş, fiyat esnekliği veya dönüşüm verileri elimizde yok. Ürün sayfaları belirli bir ekranın başarıya sebep olduğunu kanıtlamaz. Metinler, çizim ve senaryolar Cumhur için üretildi.

## 3. İlk oturum

| An | Oyuncunun gördüğü ve yaptığı |
| --- | --- |
| Açılış | Kaya ailesi yarın taşınacak. Devam eden kayıt varsa önce kaldığı yıl gösterilir. |
| 2024 | Kiraya kefil olmak 300 aileyi kapsar, Hazineye yük getirir. Boş lojmanlar 100 aileyi kapsar, yeni ulaşım sorunu yaratır. |
| 2025 | İlk tercihe göre mükerrer başvurular veya okul otobüsü gündemi gelir. Oyuncu önceki kararın bedelini görür. |
| 2026–2027 | Fabrikanın kullanımı ve kayırmacılık iddiası, kamu yararıyla seçimin maliyetini karşı karşıya getirir. |
| 2028 | Son imza, verilen sözün sonucu ve seçim ayrı değerlendirilir. Kazanmak için en az %50 oy gerekir. |
| Sonraki dönem | Bir yıl ulusal gündemden sonra, yedinci görev yılında ilk hikâyeden bir karakter geri döner. Tutulan ve bozulan sözler için farklı sahneler vardır. |
| Dönem sonu | Oyuncu gazete manşetini, puanını, karnesini ve alternatif açılışı görür. Kendi isteğiyle yeni bir dosya seçebilir veya kimliğini içermeyen özetini paylaşabilir. |

Kabine kullanımı zorunlu değildir. Her yıl üç puan verilir. Birimlerden hamle yapılabilir. Mektuplar ücretsizdir. Krizlerin bir kısmı oyuncunun hareketleriyle önlenebilir. Örneğin düşük destekte başlayan gösteriye müdahale etmeyip sonraki yıla %35’in altında girildiğinde baskı artar. İstihbarat ve örgütlerle ilişkiler farklı tehditleri etkiler.

**İlk dönem sonrası kalıcılık.** On dört başarının tamamı ücretsiz hikâyede kazanılabilir. Açık mikrofon yayında sözü hikâyedeki kişiye bırakarak, Ortak imza yerel kararı tamamlamakla, Rövanş ise 15. yıldaki karşılaşmayla kazanılır. Çifte zafer için sözü tutmak ve ilk seçimi hilesiz kazanmak gerekir. Geçmiş ekranı son 50 biten oyunu gösterir. Başarı koleksiyonu bu sınırdan bağımsız saklanır.

### Oyuncunun göreceği sonuçlar

- İlk karardan önce iki ayrı hedef görünür. Halk desteği seçimi etkileyen değerlerden biri. Gündemdeki anket, o anki değerlerle sandıktan çıkacak oy tahminidir. Kabine, hamle puanlarına ve bekleme sürelerine göre bir öneri sunar. Öneriye dokunmak puan harcamaz.
- Seçim sözü için kalan tüm karar dizileri taranır. Bir imza son olası yolu kapatıyorsa seçeneğin üzerinde **Hedef kaçacak** yazar. Örneğin **Boş lojmanları aç → Servis hattı kur → Arsayı sat** yolu en fazla 950 aileye ulaşır. Seçim yine kazanılabilir. Söz artık hiçbir yolda bozulamıyorsa **Söz güvende** yazar.
- Gazetenin görseli ilk karara göre değişir. **Tüm etkiler** o karar öncesinden yıl sonuna kadar oluşan net farkı açar. **Neden?** aynı aralığı seçim hesabıyla açıklar. Puanların yuvarlanması ve oy oranının 0–100 arasında kalması, parçaların toplamında küçük fark yaratabilir. Seçim gecesi kesin sonuç ayrı gösterilir.
- 2, 4, 7, 9, 11 ve 14. yıllarda aile matbaası ve parti harcamaları gündeme gelir. İsteğe bağlı mesajın iki cevabı ve sessiz kalma yolu var. Mesaja cevap vermemek puan değiştirmez. Yanıt oyunu bir yıl ilerletmez, aynı mesaj ikinci kez uygulanmaz. Karar defteri verilen cevapları, geçmiş dönemler son kişisel sonucu saklar.
- İlk seçimden sonra görevi sürdürürsen Sevim, Cem ya da Selin’in notu ilk imzanı ve tuttuğun veya tutamadığın sözü hatırlatır. Beş kararın dökümü açılır. Aynı söz, ikinci dönem canlı yayınında kullanılacak ilk güven puanını belirler.
- Kaybeden oyuncu oy farkını, sözünün sonucunu ve ilk kararının alternatifini görür. Alternatife dokunmak aynı kimlik ve zorlukta yeni oyun başlatır, karşıt imzayı atar ve ilk gazeteyi doğrudan gösterir.

## 4. Denge ve içerik

Bu testte Normal zorluk ve İstikrar Bloku ile beş kararın tüm kombinasyonları sayıldı. Sandık adil. Kabine hamleleri, özel mesajlara verilen yanıtlar ve rastgele erken krizler hesaba katılmıyor. Her rota eşit ağırlıktadır. 72 rota, 72 ayrı bölüm anlamına gelmez.

| İlk dönem | Hedef | Rota | Seçimi kazandı | Sözü tuttu | İkisini birden başardı |
| --- | --- | ---: | ---: | ---: | ---: |
| İlk İmza | 1.000 aileye kira güvencesi | 72 | 49 | 38 | 34 |
| Karanlık Şehir | 12 mahalleye yedek hat | 72 | 55 | 31 | 30 |
| Son Baskı | 10 ihale belgesini doğrulayıp yayımlamak | 72 | 53 | 22 | 22 |
| **Toplam** | | **216** | **157** | **91** | **86** |

İlk İmza’da 15 rota seçimi kazandırıp sözü bozduruyor. Dört rota ise sözü tutup seçimi kaybettiriyor. Bu ayrım korunmalı. Zor ve Gerçekçi düzeylerde bazı hikâyeleri kabine hamlesi kullanmadan kazanmak çok güç. Gerçekçi düzey ilk kez oynayanlara önerilmemeli.

İlk dönemden sonraki havuzda 87 olay ve 253 seçenek var. Altı olay ilk söze bağlı alternatif geri dönüşler. Her oyuncu hepsini tek oyunda görmez. Olay havuzu aynı kartı art arda sunmamak için uygunluk, tekrar ve kategori koşullarını uygular.

### Aile matbaasının ilk seçime etkisi

[İlk seçim deneyi](engine/__tests__/firstElectionPaths.test.ts) her senaryonun 72 ulusal karar dizisini iki mesajın dokuz cevap birleşimiyle gezer. Üç senaryoda toplam 1.944 yol var. Rastgele erken krizler dışarıda, kabine hamlesi yok, zorluk Normal, parti İstikrar Bloku ve sandık adil. Her hücredeki ilk sayı kazanılan seçimleri, ikincisi hem kazanılan hem de sözün tutulduğu seçimleri gösterir. Hücre başına 216 yol karşılaştırılır.

| Ece’nin açılışı | Orhan’a cevap yok | Afişler Ece’de | Teklifler kurulda |
| --- | --- | --- | --- |
| Cevap yok | 157 / 86 | 166 / 87 | 158 / 86 |
| Kameralar önünde | 178 / 89 | 133 / 81 | 178 / 89 |
| Kameralar gittikten sonra | 144 / 83 | 177 / 88 | 146 / 83 |

Önceki tasarımda kameralara çıkmak hangi matbaa seçilirse seçilsin daha çok oy getiriyordu. Artık fotoğrafın ardından işi Ece’ye vermek desteği üç puan azaltıyor. Kameralar gittikten sonra buluşulduysa afişleri ucuza ve zamanında yetiştirmek desteği üç puan artırıyor. Her iki durumda da aileye iş vermek yolsuzluğu artırıyor. Kurula gitmek daha az yolsuzluk ve kısa vadeli istikrar kaybı getiriyor. Bu karşılaşmalar gerçek oyuncu kazanma oranlarını ölçmüyor.

### İkinci seçim ve Nehir Sarp

Yedinci yıldaki cevabın sonraki olayın girişini belirler. Örneğin servis verdiğin altı öğrenciden birinin yeniden taşınması ile onardığın çatının faturası farklı sahnelerdir. Eski sözün sonucu değişmez. O sözü tutmak ilk güven puanını kazandırır. 8. ve 9. yılda birer puan daha kazanabilirsin. İki puanla canlı yayında mikrofonu başkasına bırakabilirsin.

| Dosya | 8–9. yılda karar | 10. yılda yayına katılabilen kişi | 11–12. yılda sonuç |
| --- | --- | --- | --- |
| İlk İmza | Aynı mahallede 20 ev veya uzakta 30 ev. Bekleyenleri ve ulaşımı nasıl çözeceksin? | Sevim Kaya | Durakları kim seçecek? İlk sabah otobüse binemeyen çocuğa ne olacak? |
| Karanlık Şehir | Hangi hattı keseceksin? Kayıpları ödemek mi, trafoyu büyütmek mi? | Cem | Sayaçları kim doğrulayacak? Gece gelen çağrıya kim çıkacak? |
| Son Baskı | Tek teklif için yeniden ihale mi, kısa sözleşme mi? Ne kadarını inceleyeceksin? | Selin | İki benzer şirket adı doğrulanabilecek mi? Hangi belgeler açıklanacak? |

Nehir Sarp’ın normal zorluktaki kampanyası oy tahminini başlangıçta 15 puan azaltır. Her güven puanı bu etkiyi 2 puan azaltır. Etki Kabine ve seçim ekranında gösterilir. Oyuncunun oyu hesaplanırken bir kez uygulanır. Aynı hesap sandıkta ve tahminde kullanılır. İlk seçimi ve bu olay dizisine başlamayan eski kayıtları etkilemez.

12. yılda yerel karar ile merkezî kararın, önceki işi bitirme ile sıradaki işe geçmenin dört birleşimi vardır. Sonuçlar **Ortak imza**, **Yarım kalan ortaklık**, **Son söz merkezde** ve **Büyümenin bedeli**. Üçüncü seçimden önce her yerel yetki ve işi tamamlama kararı, rakibin etkisini 2 puan azaltır. Yarım iş ayrıca 3 puana mal olur. Sarp’ın üçüncü döneme karşı kampanyası Rahat düzeyinde 3, diğer düzeylerde 7 puan daha güçlüdür. 15. yıla kadar görevde kalırsan aynı konuyu Sarp’la yeniden tartışırsın. Ekranda 11. yılda kime yetki verdiğini görürsün. O çizgiyi savunmak 2 oy puanı getirir. Bu etki tahminin içinde bir kez sayılır. Seçim yenilgisi ve krizler oyunu daha önce bitirebilir. Reformcu finalini hak ettiğinde 12–14. yılların gazetesinde görevi kendi isteğinle devredebilirsin. Yılın sonunda ekonomi ve istikrar 65’in üzerinde, yolsuzluk 25’in altında olmalı. Devam etmek bu sonucu riske atar. Seçimi kaybedersen reform koşulları seni kurtarmaz. Üçüncü seçimde ve sonrasında olağan final kuralları geçerli.

### Kulis ve anlaşmalar

İlk seçimi kazanan oyuncu için iki görüşme aralığı var. 6–9. yıllar 10. yıldaki yayın, 11–14. yıllar 15. yıldaki rövanş için. Her aralıkta sadece bir kişiyi seçebilirsin. Teklifler ücretsiz okunur. Onay, o yılki üç hamleden birini harcar. Görüşmenin güvene ve ankete doğrudan etkisi yoktur. Yayından önceki son yıl bir hatırlatma görünür.

| Kişi | İlk İmza’da 10. yıl | 15. yılda | Verdiğin kararın bedeli |
| --- | --- | --- | --- |
| Ece | Otobüs bileti iadesi | Servis gelmezse taksi | Kamu öder. Ekonomi zayıflar. |
| Orhan | İlçeden tanıklar | Hatlarda parti onayı | Partinin etkisi ve kayırmacılık artar. |
| Nehir | İki bütçeyi de açmak | Velinin harcama vetosu | Denetim artar. Yayın kontrolü azalır. |

Üç dosya, üç kişi ve iki yayın için 18 ayrı teklif var. Mikrofonu güvenle açma hakkı ve olağan seçenekler saklı kalır. Ek yanıtı kullanmak seçim gecesinde Sarp’ın tepkisini belirler. 10. yılda bu yolu seçip kazanırsan aynı teklif 11. yıldaki gündemin açılışını değiştirir. Ece, Orhan ve Nehir’in portreleri oyun bitince işlenir. Yalnız görüştüğün ama teklifini uygulamadığın kişilerin portresi açılmaz.

Görüşmede açıklanan ek destek koşulu, yayında seçim yapılırken ekrandaki yuvarlanmış değerle karşılaştırılır. Ece’nin ödeme sözü ekonomi en az 70 ise daha çok destek toplar. İstikrar 78 veya altına inerse Orhan ilçe örgütünü harekete geçirir. Yolsuzluk en az 28 ise Nehir’in kamu denetimi çağrısı ek destek sağlar. Kabine bir değeri değiştirirse önizleme ve gerçek etki birlikte güncellenir. Halk desteği 100 iken ek destek birikmez.

### Dönem başına dönüş

İkinci dönemden itibaren yılın ilk kartı ve ekonomi belirlendikten sonra, oyuncu henüz hamle yapmadan bir kopya saklanır. Yeni dönem başladığında önceki kopya değişir. Finalden sonra bu ilk karara dönebilirsin. Önceki sonuç arşivde kalır. Yeniden oynarken kartın, ekonomin ve önceki yıllardaki kararların değişmez. Bundan sonraki rastlantısal olaylar ve seçimler yeniden oynanır.

Son biten oyunda bir başlangıç kopyası varsa uygulama kapandıktan sonra da **Geçmiş** ekranından açılır. Bu yol yalnızca otomatik kayıt boşken kullanılabilir. Eski bir kayıt ya da yedek varsa üzerine yazılmaz. Tekrar için yeni oyun kimliği ve ilk otomatik kayıt oluşturulduktan sonra oyun açılır. Yeni bir oyun tamamlandığında tekrar hakkı son biten oyuna aittir.

### İkinci seçimde denge kontrolü

İlk prototipte ilk seçimi kazanmış tüm rotalar ikinci seçimi de kazanıyordu. Aşağıdaki sonuçlar rakibin etkisi eklendikten sonraki tekrarlanabilir motor testinden geliyor. Her senaryoda 72 başlangıç rotasının galipleriyle devam edildi. 6. yılda ekonomi işledi, gündem kartı oynanmadı. Kulis görüşmesi, ek kabine hamlesi, seçim müdahalesi ve rastgele erken kriz olmadan 7–10. yıllardaki tüm seçenekler sayıldı. Mikrofon açılınca bir seçenek daha geldiği için her başlangıç aynı sayıda rota üretmez.

| Senaryo | İkinci seçime giren rota | Kazandı | Kaybetti | Mikrofonu devretti |
| --- | ---: | ---: | ---: | ---: |
| İlk İmza | 1.018 | 855 | 163 | 234 |
| Karanlık Şehir | 1.110 | 479 | 631 | 230 |
| Son Baskı | 1.042 | 737 | 305 | 194 |
| **Toplam** | **3.170** | **2.071** | **1.099** | **658** |

Bu sayılar oyuncu davranışını ölçmez. Özellikle Karanlık Şehir’de yeni oyuncuların dar elektrik bütçesini anlayıp anlamadığını gözle. İlk söz bozulduktan sonra da her senaryoda güveni geri kazanmak mümkün.

### Bir görüşme seçimi nasıl değiştiriyor?

[Karşılaştırma testi](engine/__tests__/meetingBalance.test.ts) 10. yıla gelen 1.256 ayrı durumda aynı yayını her kişi için yeniden oynatır. Oyuncu bir oyunda bir kişiyle görüşebilir. Testte aynı ekonomi, aynı kararlar ve aynı güven düzeyinde her teklifi ayrı ayrı kullanarak çıkan oylar karşılaştırıldı. Ortak birincilikler hariç tutuldu. İlk sürümde Ece tek başına 960 kez en çok oyu getiriyordu. Üç koşul eklendikten sonraki dağılım aşağıda.

| Yayın yanıtı | Kullanılabildiği durum | Tek başına en yüksek oy | Seçimi kazandı |
| --- | ---: | ---: | ---: |
| Ece | 1.256 | 248 | 867 |
| Orhan | 1.256 | 264 | 898 |
| Nehir | 1.256 | 196 | 859 |
| Soruları kabul et | 1.256 | 55 | 755 |
| Hazır filmi göster | 1.256 | 0 | 768 |
| Mikrofonu devret | 658 | 364 | 548 |

129 durumda en yüksek oyu birden fazla yanıt aldı. Hazır film, medya ve istikrarı koruyabiliyor ancak bu deneyde en fazla oyu hiçbir zaman vermedi. Tekrar oynama testlerinde oyuncuların bu tercihi neden yaptıkları izlenmeli.

Olağan yanıtların en iyisi 856 durumda kazanıyor. Üç görüşmeden en iyisi kullanıldığında bu sayı 947. Olağan yanıtların hepsinin kaybettiği 105 durumda en az bir Kulis teklifi galip geliyor. 14 durumda yalnızca olağan bir yanıtla kazanılabiliyor. Oyuncu kendisini teklife bağlamadığı için seçimi kazanabileceği toplam 961 durum var. Bu rakamlar her sonucu önceden bildiğimiz karşılaştırma sınırlarıdır. Gerçek oyuncuların başarı oranı ölçülmedi.

**Kalan risk.** Geç seçimlerde kriz sıklığı oyun tarzına çok bağlı. 96 karma simülasyonlu kayıt denemesinde 1.171 karar, 2.477 geri yükleme ve yalnız bir etkileşimli kriz gözlendi. Ayrı bir deneyde 120 oyunda örgütlerle tekrar tekrar çatışmak 65 suikast girişimi üretti. Bu ikinci deneme, zorlayıcı davranışın gerçekten sonuç yarattığını gösterir. Normal oyuncuların bunu göreceği sıklığı göstermez. Rastgele ölüm ihtimalini artırmadan önce ikinci dönemin ne kadar gerilim yarattığı ölçülmeli.

## 5. Satın alma ve değerlendirme

- **Tek ürün**  ·  `cumhur.scenarios`, tüketilmeyen Dosya Arşivi. Karanlık Şehir ve Son Baskı. Her biri beş kararlık bir açılış, kişiye bağlı devam ve üçüncü döneme uzanan ikinci bir seçim içerir. İlerleme, puan, seçim kazanma ve sınırsız devam satılmaz.
- **Fiyat hipotezi**  ·  İlk test için ABD karşılığı 1,99 ABD doları. Ek hikâyelerin fiyatını doğrulayacak satış verisi yok. Fiyat kodda sabitlenmedi. Apple panelinde fiyat veya satış değişikliği yapılmadı.
- **Teklif anı**  ·  Kilitli dosyaya isteyerek dokunulduğunda o hikâyenin ilk iki yılı ücretsiz açılır. Her birinde ilk karara göre iki farklı ikinci yıl ve dört sonuç var. Tam oyun birinci yılda başlar. Bu deneme otomatik kaydı ve sahipliği değiştirmez. Geri dönüş açık, geri yükleme mağazada ve ayarlarda. Yeni oyun için kayıt üstüne yazma kararı satın alma işleminden ayrıdır.
- **Eski haklar**  ·  Dört eski kalıcı üründen birini doğrulayan hesap arşivi de açar. Eski yuvalar, altın başlık, danışman sayısal tahminleri ve varsa kullanılmamış ek puanlar korunur. Bu geçişin gerçek hesaplarla sınanması gerekir.
- **Değerlendirme**  ·  Seçimden sonra yıl sonu ekranında en az üç saniye kalan aktif iOS oturumunda sistemden istek yapılır. Aynı sürüm ve 120 gün içinde tekrarlanmaz. Puan karşılığında ödül veya önce memnuniyet sorusu yoktur. Apple çağrıya rağmen istemi göstermeyebilir. [Apple yönergesi](https://developer.apple.com/documentation/storekit/requesting-app-store-reviews).

## 6. TestFlight kararı

Önce 12–15 yeni oyuncuyu yönlendirmeden izle. Sonra daha geniş davetli grupla tekrar oynamayı ölç. Aşağıdaki eşikler ekip için ilk deneme hedefleridir. Piyasa ortalaması veya tahmin değildir.

| Soru | İlk hedef | Altında kalırsa |
| --- | --- | --- |
| İlk karara ne zaman dokunuyorlar? | Ortanca 20 saniye veya daha az | Açılış metnini azalt, ilk kararı doğrudan gösteren sürümle karşılaştır. |
| İkinci olayın nedenini açıklayabiliyorlar mı? | 12 kişiden en az 10’u | Sonuç ekranında önceki imzayı ve sebep olduğu sorunu birlikte vurgula. |
| İlk mesajı yanıtlayanlar iki yıl sonra Orhan’ın sözünü açıklayabiliyor mu? | 12 kişiden en az 9’u | Fotoğraf veya davete gönderme yapan ilk cümleyi yeniden yaz. |
| İlk seçime ulaşanların payı ne? | İlk oyunu başlatanların en az %65’i | Önce üçüncü ve dördüncü karardaki okuma yükünü dene. |
| Aynı oturumda tekrar başlayanların payı ne? | Final görenlerin en az %25’i | İlk kararın alternatifini daha belirgin anlat. |
| Bir görüşme yapanlar ek yanıtın isteğe bağlı olduğunu biliyor mu? | 12 kişiden en az 10’u | Onayı kısalt ve diğer yayın seçeneklerini görünür tut. |
| İkinci dönemden sonra oyunu kapatanlar son döneme dönebiliyor mu? | 12 kişiden en az 9’u yönlendirmesiz bulsun | Ana menüdeki Geçmiş girişine yıl ekle. |
| Paket içeriği doğru anlaşılıyor mu? | 12 kişiden en az 10’u iki hikâyeyi ve tek ödemeyi açıklayabilsin | Satın alma metnini sadeleştir. Fiyatı hemen düşürme. |

TestFlight ödemeleri gerçek satış değildir. Gerçek fiyat deneyi, gelir ve D1/D7 hesabı yalnız yeterli üretim verisiyle değerlendirilmeli. D1 ve D7 için aynı gün oyuna başlayanları bir grup olarak izle. Ertesi gün ve yedinci gün dönen tekil oyuncu sayılarını ayrı ayrı grubun başlangıçtaki büyüklüğüne böl. Bu sürüm üçüncü taraf analitik servisi kurmaz. Gözlem notları, TestFlight geri bildirimleri ve uygun olduğunda App Store Connect ölçümleriyle başla.

**Yayın öncelikleri**

1. Gerçek iPhone’da temiz kurulum, eski kayıttan geçiş, ödeme, bekleyen onay, iptal, iade, geri yükleme ve uygulama kapanışını doğrula.
2. İlk dönemin anlaşılması ve tekrar oynama hedefleri tutmadan ücretli trafik alma.
3. İkinci seçime kalan oyunculardan canlı yayın seçeneğinin nasıl açıldığını açıklamalarını iste. İlk dönem tekrarları düşerse bağımsız ikinci bir ücretsiz açılışı dene.
