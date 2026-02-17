// ─────────────────────────────────────────
// Cumhur v2 — Türkçe Metin Sistemi
// Tüm oyun metinleri
// ─────────────────────────────────────────

export const TR = {
    // ── Genel ───────────────────────────────
    app: {
        title: 'CUMHUR',
        subtitle: 'İKTİDARIN BEDELİ',
        description: 'Türkiye Cumhurbaşkanlığı siyasi simülasyonu',
        version: 'v2.0',
    },

    // ── Tab İsimleri ────────────────────────
    tabs: {
        dashboard: 'Pano',
        economy: 'Ekonomi',
        military: 'Ordu',
        diplomacy: 'Diplomasi',
        mafia: 'Mafya',
        public: 'Halk',
        letters: 'Mektuplar',
        events: 'Olaylar',
        profile: 'Profil',
    },

    // ── Onboarding ──────────────────────────
    onboarding: {
        welcome: 'Türkiye Cumhuriyeti bir dönüm noktasında.\nHalk konuştu. Siz seçildiniz.',
        begin: 'GÖREVE BAŞLA',
        nameTitle: 'Ekselansları',
        nameSubtitle: 'Ulus yeni liderini bekliyor.\nHalk size ne diyecek?',
        nameInput: 'Adınızı girin...',
        nameHint: (name: string) => `Cumhurbaşkanı ${name || '___'}`,
        partyTitle: 'Partiniz',
        partySubtitle: 'Hangi koalisyon sizi iktidara taşıdı?',
        cabinetTitle: 'Kabine',
        cabinetSubtitle: 'En fazla 3 danışman seçin.\nHayatta kalmanız onlara bağlı olabilir.',
        cabinetCount: (n: number) => `${n}/3 seçildi`,
        difficultyTitle: 'Zorluk Seviyesi',
        difficultySubtitle: 'Önünüzdeki yol ne kadar tehlikeli?',
        summaryTitle: '📋 Cumhurbaşkanlığınız',
        summaryLeader: 'Lider',
        summaryParty: 'Parti',
        summaryCabinet: 'Kabine',
        noAdvisors: 'Danışman yok',
        oath: '⚜️  YEMİN ET  ⚜️',
        continue: 'DEVAM →',
        skip: 'ATLA — TEK BAŞINA GİT →',
    },

    // ── Partiler ────────────────────────────
    parties: {
        reform: {
            name: 'Reform İttifakı',
            description: 'Kurumları modernleştir, yolsuzlukla mücadele et, demokrasiyi güçlendir.',
            bonus: 'Başlangıçta +10 Dış İlişkiler',
        },
        populist: {
            name: 'Halkın Sesi',
            description: 'İşçi sınıfının şampiyonu ol, serveti yeniden dağıt, elitlere meydan oku.',
            bonus: 'Başlangıçta +10 Halk Desteği',
        },
        nationalist: {
            name: 'Türkiye Önce',
            description: 'Egemenliği koru, orduyu güçlendir, sınırları kontrol et.',
            bonus: 'Başlangıçta +10 Ordu Sadakati',
        },
        pragmatist: {
            name: 'İstikrar Bloku',
            description: 'Tüm grupları dengele, aşırılıklardan kaçın, istikrarlı yönetim.',
            bonus: 'Başlangıçta +5 Ekonomi, +5 İstikrar',
        },
    },

    // ── Danışmanlar ─────────────────────────
    advisors: {
        economist: { name: 'Prof. Dr. Aylin Demir', role: 'Baş Ekonomist', bonus: '%5 GSYİH büyüme artışı', desc: 'Eski IMF danışmanı. Mali fırtınalarda rotayı bilir.' },
        general: { name: 'Org. Karan Yılmaz', role: 'Askeri Danışman', bonus: '+10 Ordu Sadakati', desc: 'Emekli general. Silahlı kuvvetlerde derin bağlantıları var.' },
        diplomat: { name: 'Büyükelçi Selim Arslan', role: 'Dış İşleri', bonus: '+10 Dış İlişkiler', desc: 'Eski BM büyükelçisi. Başkalarının açamadığı kapıları açar.' },
        spymaster: { name: 'Nadia Korkmaz', role: 'İstihbarat Şefi', bonus: 'Gizli tehditleri açığa çıkar', desc: 'Gizemli bir figür. Olayları olmadan önce bilir.' },
        media: { name: 'Mert Özkan', role: 'Medya Stratejisti', bonus: '+10 Halk Desteği', desc: 'Kamuoyu ustası. Skandalları sempatiye çevirir.' },
        fixer: { name: 'Cemil Bey', role: 'Arabulucu', bonus: '-10 Yolsuzluk birikimi', desc: 'Cesetlerin nerede gömülü olduğunu bilir. Makinenin çalışmasını sağlar.' },
    },

    // ── Zorluk ──────────────────────────────
    difficulty: {
        easy: { label: 'Yeni Başlayan', desc: 'Affedici ekonomi, sadık ordu, zayıf muhalefet' },
        normal: { label: 'Siyasetçi', desc: 'Dengeli zorluk. Her karar önemli.' },
        hard: { label: 'Diktatörün Yolu', desc: 'Acımasız düşmanlar, kırılgan ittifaklar, sürekli tehditler' },
    },

    // ── Metrikler ───────────────────────────
    metrics: {
        economy: 'Ekonomi',
        publicSupport: 'Halk Desteği',
        stability: 'İstikrar',
        corruption: 'Yolsuzluk',
        militaryLoyalty: 'Ordu Sadakati',
        foreignRelations: 'Dış İlişkiler',
        inflation: 'Enflasyon',
        unemployment: 'İşsizlik',
        gdpGrowth: 'GSYİH Büyüme',
        budget: 'Bütçe Dengesi',
        debt: 'Borç/GSYİH',
    },

    // ── Pano (Dashboard) ────────────────────
    dashboard: {
        stateOfNation: 'ÜLKE DURUMU',
        newsTitle: 'HABERLER',
        alertsTitle: 'UYARILAR',
        yearLabel: 'YIL',
        termLabel: 'Dönem',
    },

    // ── Ekonomi ─────────────────────────────
    economy: {
        title: 'EKONOMİ & MERKEZ BANKASI',
        centralBank: 'Merkez Bankası',
        interestRate: 'Faiz Oranı',
        raiseRate: 'Faizi Yükselt',
        lowerRate: 'Faizi Düşür',
        printMoney: 'Para Bas',
        printWarning: 'DİKKAT: Hiperenflasyon riski!',
        appointGov: 'Başkan Ata',
        independentGov: 'Bağımsız Başkan',
        puppetGov: 'Kukla Başkan',
        budget: 'BÜTÇE',
        taxRate: 'Vergi Oranı',
        militaryBudget: 'Askeri Harcama',
        socialBudget: 'Sosyal Harcama',
        offshore: 'OFFSHORE HESAPLAR',
        offshoreDesc: 'Kişisel servetinizi yurt dışına kaçırın',
        transferAmount: 'Transfer Miktarı',
        transferRisk: 'Yakalanma Riski',
        swissAccount: 'İsviçre Hesabı',
        caymanAccount: 'Cayman Hesabı',
        dubaiAccount: 'Dubai Hesabı',
    },

    // ── Ordu ────────────────────────────────
    military: {
        title: 'ORDU & GÜVENLİK',
        armyLoyalty: 'Ordu Sadakati',
        coupRisk: 'Darbe Riski',
        operations: 'OPERASYONLAR',
        borderOp: 'Sınır Ötesi Operasyon',
        internalOp: 'İç Güvenlik Operasyonu',
        warTitle: 'SAVAŞ',
        declareWar: 'Savaş İlan Et',
        ceasefire: 'Ateşkes',
        warCasualties: 'Kayıplar',
        militarySpending: 'Askeri Harcama',
        increaseSpending: 'Harcamayı Artır',
        decreaseSpending: 'Harcamayı Azalt',
    },

    // ── Diplomasi ───────────────────────────
    diplomacy: {
        title: 'DİPLOMASİ & DIŞ İLİŞKİLER',
        relations: 'İLİŞKİLER',
        alliance: 'İttifak Kur',
        tradeAgreement: 'Ticaret Anlaşması',
        sanctions: 'Yaptırımlar',
        breakRelations: 'İlişkileri Kes',
        organizations: 'ULUSLARARASI ÖRGÜTLER',
        eu: 'Avrupa Birliği',
        nato: 'NATO',
        un: 'Birleşmiş Milletler',
    },

    // ── Mafya ───────────────────────────────
    mafia: {
        title: 'YERALTININ GÖLGESİ',
        bossTitle: 'PATRONLAR',
        meetBoss: 'Görüşme Talep Et',
        makeDeal: 'Anlaşma Yap',
        reject: 'Reddet',
        expose: 'İfşa Et',
        threaten: 'Tehdit Et',
        dealWarning: 'DİKKAT: Yolsuzluk artacak!',
        rejectWarning: 'DİKKAT: Suikast riski artabilir!',
        exposeWarning: 'DİKKAT: Kendi sırlarınız da ortaya çıkabilir!',
        powerLevel: 'Güç Seviyesi',
        influence: 'Etki Alanı',
    },

    // ── Halk ────────────────────────────────
    public: {
        title: 'HALK & TOPLUM',
        support: 'Halk Desteği',
        protests: 'PROTESTOLAR',
        activeProtests: 'Aktif Protestolar',
        suppressProtest: 'Bastır',
        ignoreProtest: 'Görmezden Gel',
        negotiateProtest: 'Müzakere Et',
        revoltRisk: 'Ayaklanma Riski',
        revoltWarning: 'HALK AYAKLANMASI TEHDİDİ!',
        media: 'MEDYA',
        pressFreedom: 'Basın Özgürlüğü',
        censor: 'Sansürle',
        freePress: 'Basın Özgürlüğü Ver',
        election: 'SEÇİM',
        nextElection: 'Sonraki Seçim',
        rigElection: 'Hile Yap',
        freeElection: 'Adil Seçim',
    },

    // ── Mektuplar ───────────────────────────
    letters: {
        title: 'DİPLOMATİK MEKTUPLAR',
        inbox: 'GELEN KUTUSU',
        from: 'Gönderen',
        date: 'Tarih',
        reply: 'Yanıtla',
        ignore: 'Görmezden Gel',
        accept: 'Kabul Et',
        decline: 'Reddet',
        unread: 'okunmamış',
        noLetters: 'Gelen kutunuz boş',
    },

    // ── Profil ──────────────────────────────
    profile: {
        title: 'CUMHURBAŞKANI PROFİLİ',
        leaderTitle: 'Türkiye Cumhuriyeti Cumhurbaşkanı',
        yearsInPower: 'İktidardaki Yıllar',
        term: 'Dönem',
        year: 'Yıl',
        personalWealth: 'Kişisel Servet',
        offshoreTotal: 'Offshore Toplam',
        crisisHistory: 'KRİZ GEÇMİŞİ',
        secretStats: 'GİZLİ METRIKLER',
        escapePlan: 'KAÇIŞ PLANI',
        escapeDesc: 'Durum kötüleşirse ülkeden kaçabilirsiniz',
        prepareEscape: 'Plan Hazırla',
        executeEscape: 'KAÇIŞ!',
        interpol: 'Interpol Riski',
        bestCountry: 'En İyi Ülke',
        reset: 'Oyunu Sıfırla',
        years: 'yıl',
    },

    // ── Sonuçlar ────────────────────────────
    results: {
        decisionApplied: '⚡ Karar Uygulandı',
        yearSummary: '📅 Yıl Özeti',
        continueBtn: 'Devam Et →',
    },

    // ── Olaylar ─────────────────────────────
    events: {
        title: 'OLAYLAR',
        newEvent: '🔥 YENİ OLAY',
        choicesLabel: 'KARAR VER',
        noEvents: 'Henüz olay yok',
        eventHint: 'Olaylar tur ilerledikçe gelecek',
        history: 'OLAY GEÇMİŞİ',
    },

    // ── Game Over ───────────────────────────
    gameOver: {
        title: 'OYUN BİTTİ',
        gradeS: { title: 'Efsanevi Lider', sub: 'Adınız tarih boyunca yankılanacak' },
        gradeA: { title: 'Büyük Lider', sub: 'Halk mirasınızı hatırlayacak' },
        gradeB: { title: 'Yetkin Yönetici', sub: 'Gemiyi batırmadınız' },
        gradeC: { title: 'Ortalama Lider', sub: 'Tarih kayıtsız kalacak' },
        gradeD: { title: 'Başarısız Lider', sub: 'Dönemıniz çalkantılıydı' },
        gradeF: { title: 'Başarısız Devlet', sub: 'Cumhuriyet sizin ardınızdan yıkılıyor' },
        score: 'puan',
        legacy: (name: string) => `Cumhurbaşkanı ${name}'in Mirası`,
        playAgain: '⚜️  TEKRAR YÖNET  ⚜️',
        stats: {
            yearsInPower: 'İktidardaki Yıllar',
            terms: 'Dönem',
            finalEconomy: 'Son Ekonomi',
            finalSupport: 'Son Destek',
            coups: 'Darbe Girişimleri',
            revolutions: 'Devrimler',
            assassinations: 'Suikast Girişimleri',
            crises: 'Ekonomik Krizler',
        },
    },

    // ── Endings (Zengin Anlatı) ──────────────
    endings: {
        eternal_president: { emoji: '👑', title: 'Ebedi Cumhurbaşkanı', sub: 'Ülke artık sizin. Anayasa, parti, hukuk — hepsi sizin için var. Ama halk mutsuz, dünya sizi diktatör olarak hatırlayacak.', color: '#d4af37' },
        military_coup: { emoji: '⚔️', title: 'Askeri Darbe', sub: 'Generaller sabrını kaybetti. Zırhlı araçlar başkentin sokaklarını doldurdu. Sizi tutukluyor muhtırayı okuyorlar.', color: '#ef4444' },
        peoples_revolution: { emoji: '✊', title: 'Halk Devrimi', sub: 'Milyonlar meydanlara indi. Polis cephesi çöktü. Saray kuşatıldı — halk kendi adaletini arıyor.', color: '#f97316' },
        economic_collapse: { emoji: '📉', title: 'Ekonomik Çöküş', sub: 'Enflasyon kontrolden çıktı, bankalar kapandı, döviz bulunamıyor. IMF kapıda ama siz artık yoksunuz.', color: '#dc2626' },
        mafia_state: { emoji: '🕶️', title: 'Mafya Devleti', sub: 'Devlet artık mafyanın kontrolünde. Patronlar bakanlıkları, ihaleleri ve yargıyı yönetiyor. Siz sadece bir imza makinesisiniz.', color: '#7c3aed' },
        the_reformer: { emoji: '🏆', title: 'Büyük Reformcu', sub: 'Yolsuzlukla savaştınız, ekonomiyi büyüttünüz, demokrasiyi güçlendirdiniz. Tarih sizi Atatürk\'ün varisi olarak yazacak.', color: '#22c55e' },
        exile: { emoji: '✈️', title: 'Sürgün', sub: 'Ülkeden kaçtınız. Yeni hayatınız offshore hesaplarındaki paralarla, ama vatansız bir hayat. Geri dönüş yok.', color: '#3b82f6' },
        prison: { emoji: '⛓️', title: 'Hapis', sub: 'Mahkeme kararı okundu: ağır hapis. Yolsuzluk, görevi kötüye kullanma, halkı aldatma... Sonsuza dek hücrede.', color: '#6b7280' },
        assassinated: { emoji: '💀', title: 'Suikast', sub: 'Düşmanlarınız sizi buldu. Kurşun, zehir veya bomba — yöntem önemli değil. İktidarın bedeli hayatınız oldu.', color: '#000000' },
        deep_state_puppet: { emoji: '👁️', title: 'Derin Devlet Kuklası', sub: 'Artık kararları siz vermiyorsunuz. Bürokratlar, askerler ve istihbarat sizi yönetiyor. Cumhurbaşkanı sadece bir unvan.', color: '#1e293b' },
        escaped: { emoji: '🏃', title: 'Ülkeden Kaçış', sub: 'Son anda uçağa bindiniz. Offshore hesaplarınızdaki parayla yeni bir hayat. Ama Interpol peşinizde.', color: '#0ea5e9' },
        war_defeat: { emoji: '🏳️', title: 'Savaş Yenilgisi', sub: 'Ordu çöktü, toprak kaybedildi. Düşman birlikleri başkente yaklaşırken, halk sizi teslim etti.', color: '#991b1b' },
    } as Record<string, { emoji: string; title: string; sub: string; color: string }>,

    // ── Ülkeler (Diplomasi) ─────────────────
    countries: {
        usa: { name: 'Amerika Birleşik Devletleri', flag: '🇺🇸' },
        russia: { name: 'Rusya Federasyonu', flag: '🇷🇺' },
        china: { name: 'Çin Halk Cumhuriyeti', flag: '🇨🇳' },
        germany: { name: 'Almanya', flag: '🇩🇪' },
        france: { name: 'Fransa', flag: '🇫🇷' },
        uk: { name: 'Birleşik Krallık', flag: '🇬🇧' },
        iran: { name: 'İran', flag: '🇮🇷' },
        syria: { name: 'Suriye', flag: '🇸🇾' },
        greece: { name: 'Yunanistan', flag: '🇬🇷' },
        egypt: { name: 'Mısır', flag: '🇪🇬' },
        israel: { name: 'İsrail', flag: '🇮🇱' },
        saudiArabia: { name: 'Suudi Arabistan', flag: '🇸🇦' },
        uae: { name: 'BAE', flag: '🇦🇪' },
        qatar: { name: 'Katar', flag: '🇶🇦' },
        azerbaijan: { name: 'Azerbaycan', flag: '🇦🇿' },
        ukraine: { name: 'Ukrayna', flag: '🇺🇦' },
    },

    // ── Mafya Patronları ────────────────────
    bosses: {
        boss1: { name: 'Sedat Bey', title: 'İstanbul Baronu', domain: 'İnşaat & Uyuşturucu' },
        boss2: { name: 'Alaattin Abi', title: 'Güneydoğu Kralı', domain: 'Silah Kaçakçılığı' },
        boss3: { name: 'Haluk Paşa', title: 'Emekli General', domain: 'Devlet İhaleleri' },
    },

    // ── Ortak Butonlar ──────────────────────
    common: {
        confirm: 'Onayla',
        cancel: 'İptal',
        back: 'Geri',
        close: 'Kapat',
        yes: 'Evet',
        no: 'Hayır',
        ok: 'Tamam',
        warning: 'UYARI',
        danger: 'TEHLİKE',
        success: 'BAŞARILI',
    },
} as const;

export default TR;
