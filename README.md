# Cumhur · İktidarın Bedeli

**Bir aile yarın evini boşaltıyor. Bin aileye söz verdin. Beş karar sonra sandık kurulacak.**

Cumhur, iPhone için Türkçe, tek oyunculu bir siyasi strateji oyunu. İlk kararın gelecek yıl kimin kapını çalacağını belirliyor. Beşinci yılın sonunda hem sandığın sonucunu hem de sözünü tutup tutmadığını görüyorsun.

<p>
  <img src="docs/preview/home.jpg" width="23%" alt="Kaya ailesinin ilk talebi">
  <img src="docs/preview/first.jpg" width="23%" alt="İlk imzanın seçenekleri">
  <img src="docs/preview/effect.jpg" width="23%" alt="Gazete ve ilk yılın sonucu">
  <img src="docs/preview/election.jpg" width="23%" alt="Seçim gecesi">
</p>

## Bir fotoğrafın bedeli

Kız kardeşin Ece, aile matbaasının açılışına seni çağırıyor. Fotoğrafa girersen hemen destek alıyorsun. İki yıl sonra Orhan, seçim afişlerini Ece’ye bastırmayı teklif ettiğinde o kare işin rengini değiştiriyor. Özel mesajların yanıtları defterine işleniyor. Cevap vermeden devam edebilirsin.

<p>
  <img src="docs/preview/message.jpg" width="23%" alt="Ece’nin açılış daveti">
  <img src="docs/preview/callback.jpg" width="23%" alt="İki yıl sonra aynı fotoğrafın etkisi">
  <img src="docs/preview/pledge.jpg" width="23%" alt="Hedefi imkânsız kılacak kararda uyarı">
  <img src="docs/preview/ending.jpg" width="23%" alt="Dönem sonu ve karşıt ilk karar">
</p>

## Seçimi kazanırsan

Beşinci yılın gazetesi ilk günden bir anıyı geri getirir. Sözünü tuttuysan bir güven puanı kazanırsın. İlk dönemin kararlarını açıp her yıl kaç aileye ulaştığını görebilirsin.

## İkinci dönem

Mahallede yirmi ev var. Otuz aile bekliyor. Herkesi şehir dışına yerleştirirsen bu kez çocuklar ilk derse yetişemiyor. Sevim Kaya, seçim yayınında rakibin Nehir Sarp’la birlikte karşına çıkabilir. Ona mikrofonu vermek için üç güven puanından ikisini kazanman gerek. İlk sözünü tutamadıysan sekizinci ve dokuzuncu yılda hâlâ bir şansın var.

<p>
  <img src="docs/preview/return.jpg" width="23%" alt="Sevim Kaya ve otuz ailenin okul sorunu">
  <img src="docs/preview/debate.jpg" width="23%" alt="Güvenle açılan üçüncü seçenek">
  <img src="docs/preview/second-vote.jpg" width="23%" alt="Nehir Sarp ile ikinci seçim">
  <img src="docs/preview/legacy.jpg" width="23%" alt="Duru’nun haritası ve ortak imza">
</p>

<p>
  <img src="docs/preview/cabinet.jpg" width="23%" alt="Kabinede hamle önerisi">
  <img src="docs/preview/factory.jpg" width="23%" alt="Eski fabrika kararının gazetedeki sonucu">
  <img src="docs/preview/store.jpg" width="23%" alt="Satın almadan denenen gazete dosyası">
  <img src="docs/preview/first-small.jpg" width="23%" alt="Küçük ekranda iki tercih">
</p>

*Görüntüler telefon boyutundaki web testinden alındı.*

## Oyunu dene

[Başarılı bir kontrolü aç](https://github.com/keremsek99-wq/cumhur/actions/workflows/checks.yml?branch=codex%2Fcumhur-ilk-imza). GitHub hesabınla **Artifacts** bölümünden **Cumhur-Onizleme** arşivini indir. Arşivdeki **Cumhur-Oyna.html** dosyasını çıkar ve Chrome’da aç. İnternet olmadan tek başına çalışır. Çıktılar 30 gün saklanır.

İlk denemede **Kiraya kefil ol** seçeneğini kullan. İkinci denemede **Boş lojmanları aç** yolunu izle. İkinci yılın haberi farklı olacak. Oyun ücretsiz hikâye boyunca devam eder. Tarayıcı önizlemesi Apple satın alma, titreşim veya sistem değerlendirme penceresini sınamaz.

## Oyunun yapısı

- **Gündem** her yıl tek bir karar sunar. **Kabine** yedi birimden isteğe bağlı hamleler yapmanı sağlar. **Defter** kararlarının izini tutar.
- Bir tercih ilk sözünü erişilmez kılacaksa **Hedef kaçacak** uyarısı çıkar. Yıl sonunda **Neden?** ile oy değişimini incele. Anketi açarak uygun kabine hamlesine gidebilirsin.
- **İlk İmza** ve sonraki dönemler ücretsiz. İsteğe bağlı **Dosya Arşivi** iki farklı açılışı, Karanlık Şehir ve Son Baskı’yı açar. Her ikisinin de ilk kararını kayıtlı oyunu değiştirmeden ücretsiz deneyebilirsin. Reklam, abonelik ve puan satışı yok.
- Üç hikâyenin her birinde dört farklı sonuç var. Defterde kararlarını, Geçmiş’te biten oyunlarını ve 11 başarıyı görebilirsin. Kayıtlar cihazda tutulur.

[İnceleme, oyun dengesi ve TestFlight planı](GAME_DESIGN_DOCUMENT.md) · [Mağaza metinleri ve kontrol listesi](APP_STORE_METADATA.md) · [Destek](docs/support.html) · [Gizlilik](docs/privacy.html)

## Geliştirme

Node.js 22, npm ve Expo SDK 54 kullanılıyor.

```sh
npm ci
npm run typecheck
npm test
npm run bundle:ios
npm run web
```

Tarayıcı önizlemesini yerelde paketlemek için aşağıdaki iki komutu çalıştır. Tek dosyalık çıktı `dist-preview/Cumhur-Oyna.html`, klasör içi sürüm `dist-preview/Cumhur.html` olur.

```sh
npx expo export --platform web --output-dir dist-web
node scripts/preview.cjs
```

macOS ve Xcode ile yerel iPhone simülatörü için `npx expo run:ios --configuration Release` kullan. `npm run bundle:ios` yalnızca JavaScript ve varlık paketini kontrol eder. Expo Go tam StoreKit testi için yeterli değildir.

| Alan | Kaynak |
| --- | --- |
| Senaryolar, yıllık kararlar ve seçim hesabı | [campaign.ts](engine/campaign.ts), [secondTerm.ts](engine/secondTerm.ts), [gameLoop.ts](engine/gameLoop.ts), [electionEngine.ts](engine/electionEngine.ts) |
| Geçişler ve kayıt uyumluluğu | [gameStore.ts](store/gameStore.ts), [saveManager.ts](services/saveManager.ts) |
| Ana akış ve gazete | [App.tsx](App.tsx), [Briefing.tsx](screens/Briefing.tsx) |
| Mağaza ve değerlendirme | [iapService.ts](services/iapService.ts), [review.ts](services/review.ts) |
| Otomatik kontroller | [Jest](engine/__tests__), [telefon akışları](scripts/phone.cjs), [iOS simülatörü](.github/workflows/ios-simulator.yml) |

## Sürüm durumu

GitHub Actions, TypeScript, Jest, iOS paketleme ve Chromium kontrollerini çalıştırır. İmzasız simülatör derlemesi için commit mesajına `[ios-sim]` eklenebilir. Simülatör testi ilk kararı verir, oyun kapanıp açıldıktan sonra gazeteyi, bir sonraki olayı ve defterdeki kararı kontrol eder. Ece’ye yanıt verir, uygulamayı tekrar kapatır ve yanıtın kaydedildiğini doğrular. İş akışı varsayılan dala geldikten sonra elle de başlatılabilir. Bu işlem App Store Connect’e sürüm göndermez.

Ürünün kimliği `cumhur.scenarios`. Fiyatı ödeme ekranına StoreKit getirir. Yayından önce gerçek cihaz, eski kayıtlar, Sandbox hesapları, satın alma, iade, geri yükleme ve uygulama kimliği kontrol edilmeli. Destek adresi ve gizlilik beyanı son paketle doğrulanmalı. Expo ve Jest sürüm önerileri ayrıca değerlendirilmeli. Mevcut kontroller kilit dosyasındaki sürümleri kullanır.
