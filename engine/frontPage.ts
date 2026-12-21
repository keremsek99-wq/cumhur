import { EndingType } from './types';

type Article = [headline: string, copy: string];

export const frontPage: Record<EndingType, Article> = {
    [EndingType.PeacefulTransfer]: ['İktidar el değiştirdi', 'Anahtarı yeni başkana bıraktın. Bu gece eve korumasız dönüyorsun.'],
    [EndingType.TheReformer]: ['Reformlar kalıcı oldu', 'Sabah senin imzan olmadan da işler yürüdü.'],
    [EndingType.EternalPresident]: ['Bir kuşak, tek başkan', 'İlk gününde doğanlar artık sandığa gidiyor. Pusulada hâlâ senin adın var.'],
    [EndingType.MilitaryCoup]: ['Yönetim orduda', 'Televizyonda son konuşmanı bir bildiri kesti. Stüdyoya bu kez generaller girdi.'],
    [EndingType.PeoplesRevolution]: ['Meydan kazandı', 'Son talimatını kimse uygulamadı. Kalabalık, sarayın kapılarını açtı.'],
    [EndingType.EconomicCollapse]: ['Hazine boşaldı', 'Kepenkler bir daha açılmadı. Son kabine toplantısında masaya tek bir dosya geldi. İstifa.'],
    [EndingType.MafiaState]: ['Devleti çeteler yönetiyor', 'İhaleyi alan da soruşturmayı kapatan da aynı masada. Sana oturacak yer bırakmadılar.'],
    [EndingType.DeepStatePuppet]: ['İmza senin, karar başkasının', 'Sabah dosyaları artık kapalı zarfla geliyor. İçinde tek bir seçenek var.'],
    [EndingType.Exile]: ['Sürgün başladı', 'Yeni başkanın ilk konuşmasını başka bir ülkeden izliyorsun.'],
    [EndingType.Prison]: ['Saraydan cezaevine', 'Duruşma bitti. Bir zamanlar imzaladığın evraklar bugün aleyhine delil oldu.'],
    [EndingType.Assassinated]: ['Yayın kesildi', 'Saldırıdan sağ çıkamadın. Bütün kanallar sabaha kadar aynı arşiv görüntülerini yayınladı.'],
    [EndingType.Escaped]: ['Son uçak kalktı', 'Pencereden başkentin ışıklarına baktın. İlk kez dönüş bileti almadın.'],
    [EndingType.WarDefeat]: ['Cephe düştü', 'Ateşkes metnini masaya bıraktılar. İmzayı atacak kişi artık sen değilsin.'],
};
