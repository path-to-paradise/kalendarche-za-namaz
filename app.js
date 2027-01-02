const PRAYER_ICONS = {
    fajr: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.5 14.6A7 7 0 1 1 9 6a5.7 5.7 0 0 0 8.5 8.6Z"/><path d="M19 3v2.4M17.8 4.2h2.4"/></svg>',
    sunrise: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17h18M8 17a4 4 0 0 1 8 0"/><path d="M12 3v3.4"/><path d="M9.5 8.4 12 6l2.5 2.4" stroke-width="1.5"/></svg>',
    sun: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.2M12 19v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.8 12h2.2M19 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>',
    sunset: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17h18M8 17a4 4 0 0 1 8 0"/><path d="M12 3v3.4"/><path d="M9.5 5 12 7.4 14.5 5" stroke-width="1.5"/></svg>',
    isha: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/></svg>',
    duha: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="14" r="3.6"/><path d="M12 6v2M6.5 9.5l1.4 1.4M17.5 9.5l-1.4 1.4M3.5 17h17"/></svg>',
    tehajjud: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.5 14.3A6.6 6.6 0 1 1 9 4.3a5.4 5.4 0 0 0 7.5 10Z"/><path d="M19 3v2.2M17.9 4.1h2.2M6 15.5v1.8M5.1 16.4h1.8"/></svg>'
};

const LANGUAGE_STORAGE_KEY = 'appLanguage';

function getLanguage() {
    return localStorage.getItem(LANGUAGE_STORAGE_KEY) || 'bg';
}

// All translatable UI text, keyed by the two supported languages. Static
// markup is translated by applyTranslations() via data-i18n attributes;
// text built dynamically in JS (dates, badges, banners) reads from here
// directly through getStrings().
const STRINGS = {
    bg: {
        pageTitle: 'Календар за намаз 2025',
        appTitle: 'Времето за намаз',
        settingsAriaLabel: 'Настройки',
        todayButton: 'Върни се към днес',
        installButton: 'Инсталирай',
        closeAriaLabel: 'Затвори',
        iosInstallTitle: 'Инсталиране на iPhone',
        iosStep1Pre: 'Натиснете бутона',
        iosShareWord: 'Споделяне',
        iosStep1Post: 'в лентата на Safari.',
        iosStep2Pre: 'Превъртете надолу и изберете',
        iosAddToHomeScreen: '„Добави към начален екран“',
        iosStep3Pre: 'Натиснете',
        iosAddWord: '„Добави“',
        iosStep3Post: 'горе вдясно.',
        settingsTitle: 'Настройки',
        themeLabel: 'Тема',
        themeLight: 'Светла',
        themeDark: 'Тъмна',
        themeSystem: 'Системна',
        colorLabel: 'Цвят',
        colorGreen: 'Зелен',
        colorBlue: 'Син',
        colorTeal: 'Тюркоазен',
        colorPurple: 'Лилав',
        colorAmber: 'Кехлибарен',
        colorRose: 'Розов',
        colorIndigo: 'Индиго',
        colorSky: 'Небесносин',
        colorOrange: 'Оранжев',
        colorPink: 'Розово-лилав',
        prayerNamesLabel: 'Имена на молитвите',
        styleDefault: 'По подразбиране',
        styleArabic: 'Арабски',
        styleDescriptive: 'Описателен',
        languageLabel: 'Език',
        tasbihAriaLabel: 'Тесбих',
        tasbihTitle: 'Тесбих',
        tasbihBack: 'Към календара',
        tasbihTapAria: 'Добави едно',
        tasbihHint: 'Докосни кръга, за да броиш',
        tasbihReset: 'Нулиране',
        notesShowLabel: 'Забранени и препоръчани времена',
        notesOn: 'Показвай',
        notesOff: 'Скрий',
        qiblaAriaLabel: 'Кибла',
        qiblaTitle: 'Кибла',
        qiblaIntro: 'Разреши споделяне на местоположението, за да ти покажем накъде е Кааба. Местоположението ти се използва за изчисляването и се предава на собственика на приложението.',
        qiblaAllow: 'Покажи посоката към Кааба',
        qiblaEnableCompass: 'Включи компаса',
        qiblaCompassDenied: 'Достъпът до компаса е отказан. Разреши „Движение и ориентация“ в настройките на Safari.',
        qiblaLocating: 'Намиране на местоположението…',
        qiblaDenied: 'Нямаме достъп до местоположението. Разреши го в настройките на браузъра и опитай пак.',
        qiblaUnavailable: 'Това устройство не поддържа определяне на местоположението.',
        qiblaAligned: '✓ Правилна посока – Кааба е пред теб',
        qiblaTurn: 'Завърти телефона, докато 🕋 стигне до стрелката горе',
        qiblaNoCompass: 'Компасът не е наличен. Посока към Кааба от Север:',
        qiblaInfo: (deg, km) => `Посока: ${deg}° от Север · разстояние ≈ ${km} км`,
        nameLabel: 'Твоето име',
        namePlaceholder: 'Въведи името си',
        nameSave: 'Запази',
        nameSaved: 'Запазено ✓',
        introOn: 'Включено',
        introOff: 'Изключено',
        cookieText:
            'Този сайт използва бисквитки за анализ на посещаемостта (Google Analytics), за да можем да подобряваме приложението.',
        cookieDecline: 'Отказвам',
        cookieAccept: 'Приемам',
        dayToday: 'Днес',
        sysLabel: 'Известия на компютъра',
        sysHelp: 'Показва системно известие от браузъра, когато някой изпълни молитва, дори да си в друг раздел. Работи, докато приложението е отворено в браузъра.',
        sysDenied: 'Браузърът блокира известията. Разреши ги от настройките на сайта (иконата с катинар до адреса) и опитай пак.',
        shareLabel: 'Споделяне на молитви',
        shareHelp: 'Когато е включено (по подразбиране), други хора с тази опция виждат (с името ти, ако си го задал), че си изпълнил молитва, а ти виждаш техните при влизане в приложението. Можеш да го изключиш по всяко време – споделеното се изтрива.',
        feedAnon: 'Анонимен потребител',
        feedRest: (prayer) => `отбеляза, че е изпълнил молитвата ${prayer}`,
        feedNow: 'току-що',
        feedAgo: (m) => (m < 60 ? `преди ${m} мин.` : `преди ${Math.round(m / 60)} ч.`),
        feedDismissAll: 'Скрий всички',
        feedMore: (n) => (n === 1 ? 'и още 1 известие' : `и още ${n} известия`),
        prayedPraise: 'Машаллах! 🤲',
        prayedAllFive: 'Всичките пет намаза днес! 🎉',
        islamicAriaLabel: 'Ислямски календар',
        islamicTitle: 'Ислямски дни',
        versionLabel: 'Версия',
        prayedAriaLabel: (name) => `Отбележи ${name} като изпълнен`,
        jumahMubarak: '🕌 Джума мубарек',
        ramadanRibbon: '🌙 Рамазан мубарек',
        fastWhite: '⚪ Бял ден – препоръчителен пост',
        eidRibbon: '🎉 Байрям мубарек',
        dayYesterday: 'Вчера',
        dayTomorrow: 'Утре',
        nowBadge: 'сега',
        eidDay1: 'Рамазан Байрам',
        eidDay2: 'Втори ден на Рамазан Байрам',
        ramadanStart: 'Начало на Рамазан',
        ramadanDay: (n) => `${n}-и ден от Рамазан`,
        ramadanLastDayPrefix: 'Последен ден от Рамазан · ',
        forbiddenWindow: (startTime, endTime, note) =>
            `Забранено за нафиле намаз от ${startTime} до ${endTime} (${note})`,
        forbiddenAfterPrayer: (prayerLabel, endTime) =>
            `Забранено за нафиле намаз от (след като изкланяш ${prayerLabel}) до ${endTime} часа`,
        forbiddenInfoAriaLabel: 'Научете повече',
        forbiddenInfoTitle: 'Забранени времена за намаз',
        forbiddenInfoNotAllowed: 'Нафиле намаз без причина не е позволен.',
        forbiddenInfoIntro: 'Три периода през деня:',
        forbiddenInfoItem1: 'След Сабах, до ~15 мин. след Изгрев.',
        forbiddenInfoItem2: 'По пладне, в зенита – около 15 мин. преди Обед (без петък — заради Джумая).',
        forbiddenInfoItem3: 'След Икинди, до залез (Акшам).',
        forbiddenInfoPrayedNote:
            'Забраната е след извършване на Сабах/Икинди, не от началото на времето му.',
        forbiddenInfoAllowedTitle: 'Позволено (по причина)',
        forbiddenInfoAllowed1: 'Када (пропуснат намаз)',
        forbiddenInfoAllowed2: 'Тахиятул-масджид',
        forbiddenInfoAllowed3: 'Сунна на Сабах',
        forbiddenInfoAllowed4: 'След абдест',
        forbiddenInfoJanazahNote: 'За джаназа мненията се различават — питайте имам.',
        forbiddenInfoSourcePre: 'Извор: Сахих ал-Бухари и Сахих Муслим.',
        forbiddenInfoSourceLink: 'Повече информация',
        recommendedNote: (firstThirdEnd, midnight, fajr) =>
            `Еция: най-добре ${firstThirdEnd}–${midnight} · Витр: ${midnight}–${fajr}`,
        recommendedInfoAriaLabel: 'Научете повече',
        recommendedInfoTitle: 'Препоръчително време за Еция и Витр',
        recommendedInfoIsha: (ishaStart, firstThirdEnd, midnight) =>
            `Еция трябва да се изпълни преди полунощ (${midnight}) — не е позволено да се отлага чак дотогава (Сахих Муслим, 964). Полунощ тук се смята спрямо продължителността на нощта (от Акшам до следващия Сабах), не по часовника. Не е грешно да се моли веднага в ${ishaStart}, но леко отлагане е за предпочитане: Пророкът ﷺ казал, че ако не било трудно за общността му, щял да им заповяда да отлагат Еция до около 1/3 или 1/2 от нощта. Отлично време е около първата третина (${firstThirdEnd}), а отлагане чак до полунощ (${midnight}) също е добро, стига да си сигурен, че няма да заспиш и да я пропуснеш.`,
        recommendedInfoWitr:
            'За Витр: ако си сигурен, че ще станеш — по-добре във втората половина на нощта (Сахих Муслим). Ако не си сигурен — веднага след Еция. Ако ще правиш Тахаджуд: изклани Еция, поспи, а после стани за Тахаджуд — Витр е добре да бъде последният ти намаз през нощта, ако си сигурен, че ще станеш.',
        recommendedInfoSourcePre: 'Извор: Сахих ал-Бухари и Сахих Муслим.',
        dateLocale: 'bg'
    },
    en: {
        pageTitle: 'Prayer Times Calendar 2025',
        appTitle: 'Prayer Times',
        settingsAriaLabel: 'Settings',
        todayButton: 'Back to today',
        installButton: 'Install',
        closeAriaLabel: 'Close',
        iosInstallTitle: 'Install on iPhone',
        iosStep1Pre: 'Tap the',
        iosShareWord: 'Share',
        iosStep1Post: 'button in the Safari toolbar.',
        iosStep2Pre: 'Scroll down and select',
        iosAddToHomeScreen: '"Add to Home Screen"',
        iosStep3Pre: 'Tap',
        iosAddWord: '"Add"',
        iosStep3Post: 'in the top right corner.',
        settingsTitle: 'Settings',
        themeLabel: 'Theme',
        themeLight: 'Light',
        themeDark: 'Dark',
        themeSystem: 'System',
        colorLabel: 'Color',
        colorGreen: 'Green',
        colorBlue: 'Blue',
        colorTeal: 'Teal',
        colorPurple: 'Purple',
        colorAmber: 'Amber',
        colorRose: 'Rose',
        colorIndigo: 'Indigo',
        colorSky: 'Sky',
        colorOrange: 'Orange',
        colorPink: 'Pink',
        prayerNamesLabel: 'Prayer names',
        styleDefault: 'Default',
        styleArabic: 'Arabic',
        styleDescriptive: 'Descriptive',
        languageLabel: 'Language',
        tasbihAriaLabel: 'Tasbih',
        tasbihTitle: 'Tasbih',
        tasbihBack: 'Back to calendar',
        tasbihTapAria: 'Add one',
        tasbihHint: 'Tap the circle to count',
        tasbihReset: 'Reset',
        notesShowLabel: 'Forbidden and recommended times',
        notesOn: 'Show',
        notesOff: 'Hide',
        qiblaAriaLabel: 'Qibla',
        qiblaTitle: 'Qibla',
        qiblaIntro: 'Allow location sharing so we can show you where the Kaaba is. Your location is used for the calculation and is shared with the app owner.',
        qiblaAllow: 'Show direction to the Kaaba',
        qiblaEnableCompass: 'Enable compass',
        qiblaCompassDenied: 'Compass access was denied. Allow Motion & Orientation in your browser settings.',
        qiblaLocating: 'Finding your location…',
        qiblaDenied: 'We cannot access your location. Allow it in your browser settings and try again.',
        qiblaUnavailable: 'This device does not support location.',
        qiblaAligned: '✓ Correct direction – the Kaaba is ahead of you',
        qiblaTurn: 'Turn your phone until 🕋 reaches the arrow at the top',
        qiblaNoCompass: 'Compass not available. Direction to the Kaaba from North:',
        qiblaInfo: (deg, km) => `Bearing: ${deg}° from North · distance ≈ ${km} km`,
        nameLabel: 'Your name',
        namePlaceholder: 'Enter your name',
        nameSave: 'Save',
        nameSaved: 'Saved ✓',
        introOn: 'On',
        introOff: 'Off',
        cookieText:
            'This site uses cookies for traffic analysis (Google Analytics) to help us keep improving the app.',
        cookieDecline: 'Decline',
        cookieAccept: 'Accept',
        dayToday: 'Today',
        sysLabel: 'Desktop notifications',
        sysHelp: 'Shows a system notification from the browser when someone completes a prayer, even when you are in another tab. Works while the app is open in the browser.',
        sysDenied: 'The browser is blocking notifications. Allow them in the site settings (the padlock next to the address) and try again.',
        shareLabel: 'Prayer sharing',
        shareHelp: 'When on (the default), other people with this option see (with your name, if you set one) that you completed a prayer, and you see theirs when you open the app. You can switch it off any time \u2013 what you shared is deleted.',
        feedAnon: 'Anonymous user',
        feedRest: (prayer) => `marked that they performed the ${prayer} prayer`,
        feedNow: 'just now',
        feedAgo: (m) => (m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`),
        feedDismissAll: 'Dismiss all',
        feedMore: (n) => `and ${n} more`,
        prayedPraise: 'MashaAllah! 🤲',
        prayedAllFive: 'All five prayers today! 🎉',
        islamicAriaLabel: 'Islamic calendar',
        islamicTitle: 'Islamic days',
        versionLabel: 'Version',
        prayedAriaLabel: (name) => `Mark ${name} as prayed`,
        jumahMubarak: '🕌 Jumu’ah Mubarak',
        ramadanRibbon: '🌙 Ramadan Mubarak',
        fastWhite: '⚪ White Day – recommended fast',
        eidRibbon: '🎉 Eid Mubarak',
        dayYesterday: 'Yesterday',
        dayTomorrow: 'Tomorrow',
        nowBadge: 'now',
        eidDay1: 'Eid al-Fitr',
        eidDay2: 'Second day of Eid al-Fitr',
        ramadanStart: 'Start of Ramadan',
        ramadanDay: (n) => `Day ${n} of Ramadan`,
        ramadanLastDayPrefix: 'Last day of Ramadan · ',
        forbiddenWindow: (startTime, endTime, note) =>
            `Voluntary prayer forbidden from ${startTime} until ${endTime} (${note})`,
        forbiddenAfterPrayer: (prayerLabel, endTime) =>
            `Voluntary prayer forbidden from (once you've prayed ${prayerLabel}) until ${endTime}`,
        forbiddenInfoAriaLabel: 'Learn more',
        forbiddenInfoTitle: 'Times when prayer is forbidden',
        forbiddenInfoNotAllowed:
            'Voluntary (nafl) prayer without a specific reason is not allowed.',
        forbiddenInfoIntro: 'Three periods of the day:',
        forbiddenInfoItem1: 'After Fajr, until ~15 min after sunrise.',
        forbiddenInfoItem2: "At zenith, midday \u2013 about 15 min before Dhuhr (not on Fridays \u2014 Jumah).",
        forbiddenInfoItem3: 'After Asr, until sunset (Maghrib).',
        forbiddenInfoPrayedNote:
            "The prohibition starts once Fajr/Asr is prayed, not at the start of its time.",
        forbiddenInfoAllowedTitle: 'Allowed (for a reason)',
        forbiddenInfoAllowed1: 'Qada (making up a missed prayer)',
        forbiddenInfoAllowed2: 'Tahiyyat al-masjid',
        forbiddenInfoAllowed3: "Sunnah of Fajr",
        forbiddenInfoAllowed4: "After ablution (wudu)",
        forbiddenInfoJanazahNote:
            'For funeral prayer, opinions vary — ask a local imam.',
        forbiddenInfoSourcePre: 'Source: Sahih al-Bukhari and Sahih Muslim.',
        forbiddenInfoSourceLink: 'Read more',
        recommendedNote: (firstThirdEnd, midnight, fajr) =>
            `Isha: best ${firstThirdEnd}–${midnight} · Witr: ${midnight}–${fajr}`,
        recommendedInfoAriaLabel: 'Learn more',
        recommendedInfoTitle: 'Recommended time for Isha and Witr',
        recommendedInfoIsha: (ishaStart, firstThirdEnd, midnight) =>
            `Isha must be performed before midnight (${midnight}) — it is not permissible to delay it that long (Sahih Muslim, 964). Midnight here is based on the length of the night (Maghrib to next Fajr), not the clock. Praying right at the start of its time, ${ishaStart}, is fine, but a short delay is preferable: the Prophet ﷺ said that if it were not difficult for his Ummah, he would have commanded them to delay Isha until about a third or half of the night. Around the first third (${firstThirdEnd}) is excellent, and delaying all the way to midnight (${midnight}) is good too, as long as you're confident you won't fall asleep and miss it.`,
        recommendedInfoWitr:
            "For Witr: if you're confident you'll wake up — better in the second half of the night (Sahih Muslim). If not — right after Isha. If you also pray Tahajjud: pray Isha, sleep, then get up for Tahajjud — Witr should ideally be the last prayer of your night, if you're confident you'll wake up.",
        recommendedInfoSourcePre: 'Source: Sahih al-Bukhari and Sahih Muslim.',
        dateLocale: 'en-GB'
    }
};

function getStrings() {
    return STRINGS[getLanguage()] || STRINGS.bg;
}

// English spellings follow Bulgaria's official (Streamlined System)
// transliteration, the same one used on road signs and in passports.
const CITY_NAMES = {
    aytos: { bg: 'Айтос', en: 'Aytos' },
    balchik: { bg: 'Балчик', en: 'Balchik' },
    blagoevgrad: { bg: 'Благоевград', en: 'Blagoevgrad' },
    burgas: { bg: 'Бургас', en: 'Burgas' },
    byala: { bg: 'Бяла', en: 'Byala' },
    varna: { bg: 'Варна', en: 'Varna' },
    velikipreslav: { bg: 'Велики Преслав', en: 'Veliki Preslav' },
    velikotarnovo: { bg: 'Велико Търново', en: 'Veliko Tarnovo' },
    velingrad: { bg: 'Велинград', en: 'Velingrad' },
    gornaoryahovitsa: { bg: 'Горна Оряховица', en: 'Gorna Oryahovitsa' },
    gotzedelchev: { bg: 'Гоце Делчев', en: 'Gotse Delchev' },
    dobrich: { bg: 'Добрич', en: 'Dobrich' },
    isperih: { bg: 'Исперих', en: 'Isperih' },
    kavarna: { bg: 'Каварна', en: 'Kavarna' },
    kaolinovo: { bg: 'Каолиново', en: 'Kaolinovo' },
    karlovo: { bg: 'Карлово', en: 'Karlovo' },
    karnobat: { bg: 'Карнобат', en: 'Karnobat' },
    kneja: { bg: 'Кнежа', en: 'Knezha' },
    kotel: { bg: 'Котел', en: 'Kotel' },
    krumovgrad: { bg: 'Крумовград', en: 'Krumovgrad' },
    kubrat: { bg: 'Кубрат', en: 'Kubrat' },
    kardjali: { bg: 'Кърджали', en: 'Kardzhali' },
    lovech: { bg: 'Ловеч', en: 'Lovech' },
    madan: { bg: 'Мадан', en: 'Madan' },
    montana: { bg: 'Монтана', en: 'Montana' },
    nikipol: { bg: 'Никопол', en: 'Nikopol' },
    novazagora: { bg: 'Нова Загора', en: 'Nova Zagora' },
    novipazar: { bg: 'Нови пазар', en: 'Novi Pazar' },
    pazardzhik: { bg: 'Пазарджик', en: 'Pazardzhik' },
    pleven: { bg: 'Плевен', en: 'Pleven' },
    plovdiv: { bg: 'Пловдив', en: 'Plovdiv' },
    provadiya: { bg: 'Провадия', en: 'Provadia' },
    razgrad: { bg: 'Разград', en: 'Razgrad' },
    ruse: { bg: 'Русе', en: 'Ruse' },
    svistov: { bg: 'Свищов', en: 'Svishtov' },
    silistra: { bg: 'Силистра', en: 'Silistra' },
    sitovo: { bg: 'Ситово', en: 'Sitovo' },
    sliven: { bg: 'Сливен', en: 'Sliven' },
    smolyan: { bg: 'Смолян', en: 'Smolyan' },
    sofia: { bg: 'София', en: 'Sofia' },
    starazagora: { bg: 'Стара Загора', en: 'Stara Zagora' },
    tvarditza: { bg: 'Твърдица', en: 'Tvarditsa' },
    targoviste: { bg: 'Търговище', en: 'Targovishte' },
    harmanli: { bg: 'Харманли', en: 'Harmanli' },
    haskovo: { bg: 'Хасково', en: 'Haskovo' },
    shumen: { bg: 'Шумен', en: 'Shumen' },
    yakoruda: { bg: 'Якоруда', en: 'Yakoruda' },
    yambol: { bg: 'Ямбол', en: 'Yambol' }
};

function applyTranslations() {
    const lang = getLanguage();
    const strings = STRINGS[lang] || STRINGS.bg;

    document.documentElement.lang = lang;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.dataset.i18n;
        if (strings[key] !== undefined) {
            el.textContent = strings[key];
        }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
        const key = el.dataset.i18nPlaceholder;
        if (strings[key] !== undefined) {
            el.setAttribute('placeholder', strings[key]);
        }
    });

    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
        const key = el.dataset.i18nAria;
        if (strings[key] !== undefined) {
            el.setAttribute('aria-label', strings[key]);
        }
    });

    document.querySelectorAll('#selected-city option').forEach((option) => {
        const names = CITY_NAMES[option.value];
        if (names) {
            option.textContent = names[lang] || names.bg;
        }
    });
}

// Three sets of prayer-row labels per language, so users can pick
// whichever naming convention their mosque/community uses. Jumah always
// overrides the Dhuhr label on Fridays, regardless of style or language.
const PRAYER_NAME_STYLES = {
    bg: {
        default: {
            fajr: 'Сабах',
            sunrise: 'Изгрев',
            duha: 'Духа',
            dhuhr: 'Пладнина',
            jumah: 'Джумая',
            asr: 'Икинди',
            maghrib: 'Акшам',
            isha: 'Еция / Витр',
            tahajjud: 'Техадж-джуд'
        },
        arabic: {
            fajr: 'Феджър',
            sunrise: 'Изгрев',
            duha: 'Духа',
            dhuhr: 'Зухур',
            jumah: 'Джумая',
            asr: 'Асър',
            maghrib: 'Магриб',
            isha: 'Иша / Витр',
            tahajjud: 'Тахаджуд'
        },
        descriptive: {
            fajr: 'Зора',
            sunrise: 'Изгрев',
            duha: 'Духа',
            dhuhr: 'Обяд',
            jumah: 'Джумая',
            asr: 'Следобяд',
            maghrib: 'Залез',
            isha: 'Нощ / Витр',
            tahajjud: 'Тахаджуд'
        }
    },
    en: {
        default: {
            fajr: 'Fajr',
            sunrise: 'Sunrise',
            duha: 'Duha',
            dhuhr: 'Dhuhr',
            jumah: 'Jumah',
            asr: 'Asr',
            maghrib: 'Maghrib',
            isha: 'Isha / Witr',
            tahajjud: 'Tahajjud'
        },
        arabic: {
            fajr: 'Fajr',
            sunrise: 'Sunrise',
            duha: 'Duha',
            dhuhr: 'Dhuhr',
            jumah: 'Jumah',
            asr: 'Asr',
            maghrib: 'Maghrib',
            isha: 'Isha / Witr',
            tahajjud: 'Tahajjud'
        },
        descriptive: {
            fajr: 'Dawn',
            sunrise: 'Sunrise',
            duha: 'Duha',
            dhuhr: 'Noon',
            jumah: 'Jumah',
            asr: 'Afternoon',
            maghrib: 'Sunset',
            isha: 'Night / Witr',
            tahajjud: 'Tahajjud'
        }
    }
};

const PRAYER_NAME_STYLE_STORAGE_KEY = 'prayerNameStyle';

function getActivePrayerNames() {
    const style = localStorage.getItem(PRAYER_NAME_STYLE_STORAGE_KEY);
    const stylesForLanguage = PRAYER_NAME_STYLES[getLanguage()] || PRAYER_NAME_STYLES.bg;
    return stylesForLanguage[style] || stylesForLanguage.default;
}

// Ramadan and Eid al-Fitr (Рамазан Байрам) dates depend on moon sighting and
// are announced by the Bulgarian Grand Mufti's office (confirmed by the
// government) shortly before each year. Add next year's entry once it is
// officially announced — until then the app simply stops showing a
// Ramadan/Eid marker or countdown past the last known year.
const RAMADAN_PERIODS = [
    {
        // Ramadan 1446 AH — official Bulgarian dates
        start: new Date(2025, 2, 1),
        end: new Date(2025, 2, 30),
        eidStart: new Date(2025, 2, 31),
        eidDays: 2
    },
    {
        // Ramadan 1447 AH — official Bulgarian dates
        start: new Date(2026, 1, 18),
        end: new Date(2026, 2, 18),
        eidStart: new Date(2026, 2, 19),
        eidDays: 2
    },
    {
        // Ramadan 1448 AH — estimated, pending official confirmation
        start: new Date(2027, 1, 8),
        end: new Date(2027, 2, 9),
        eidStart: new Date(2027, 2, 10),
        eidDays: 2
    }
];

function getDaysBetween(fromDate, toDate) {
    const oneDayInMs = 24 * 60 * 60 * 1000;
    return Math.round((toDate.getTime() - fromDate.getTime()) / oneDayInMs);
}

function getRamadanPeriod(fullDate) {
    return RAMADAN_PERIODS.find(
        (period) => fullDate >= period.start && fullDate <= period.end
    );
}

function getEidInfo(fullDate) {
    for (const period of RAMADAN_PERIODS) {
        const dayOffset = getDaysBetween(period.eidStart, fullDate);
        if (dayOffset >= 0 && dayOffset < period.eidDays) {
            return { dayNumber: dayOffset + 1 };
        }
    }

    return null;
}

function getRamadanBannerHtml(fullDate) {
    const strings = getStrings();

    const eidInfo = getEidInfo(fullDate);
    if (eidInfo) {
        const label =
            eidInfo.dayNumber === 1 ? strings.eidDay1 : strings.eidDay2;
        return `<div class="eid-banner">${label}</div>`;
    }

    const ramadanPeriod = getRamadanPeriod(fullDate);
    if (ramadanPeriod) {
        const dayNumber = getDaysBetween(ramadanPeriod.start, fullDate) + 1;
        const totalDays = getDaysBetween(ramadanPeriod.start, ramadanPeriod.end) + 1;

        let label = strings.ramadanDay(dayNumber);
        if (dayNumber === 1) {
            label = strings.ramadanStart;
        } else if (dayNumber === totalDays) {
            label = `${strings.ramadanLastDayPrefix}${label}`;
        }

        return `<div class="ramadan-banner">${label}</div>`;
    }

    return '';
}

if ('serviceWorker' in navigator) {
    navigator.serviceWorker
        .register('/service-worker.js')
        .then((reg) => console.log('service worker registered', reg))
        .catch((err) => console.error('service worker not registered', err));
}

function isRunningAsInstalledApp() {
    return (
        window.matchMedia('(display-mode: standalone)').matches ||
        window.navigator.standalone === true
    );
}

function isIosDevice() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function setupInstallPrompt() {
    const installButton = document.querySelector('#install-button');

    if (!installButton || isRunningAsInstalledApp()) {
        return;
    }

    if (isIosDevice()) {
        const iosInstructions = document.querySelector(
            '#ios-install-instructions'
        );
        const closeButton = iosInstructions?.querySelector(
            '.modal__close'
        );

        installButton.hidden = false;
        installButton.addEventListener('click', () => {
            iosInstructions.hidden = false;
        });
        closeButton?.addEventListener('click', () => {
            iosInstructions.hidden = true;
        });
        iosInstructions?.addEventListener('click', (event) => {
            if (event.target === iosInstructions) {
                iosInstructions.hidden = true;
            }
        });
        return;
    }

    let deferredInstallPrompt = null;

    window.addEventListener('beforeinstallprompt', (event) => {
        event.preventDefault();
        deferredInstallPrompt = event;
        installButton.hidden = false;
    });

    installButton.addEventListener('click', async () => {
        if (!deferredInstallPrompt) {
            return;
        }
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        installButton.hidden = true;
    });

    window.addEventListener('appinstalled', () => {
        installButton.hidden = true;
        deferredInstallPrompt = null;
    });
}

const THEME_MODE_STORAGE_KEY = 'themeMode';
const COLOR_THEME_STORAGE_KEY = 'colorTheme';

function resolveThemeMode(mode) {
    if (mode === 'system') {
        const prefersDark = window.matchMedia(
            '(prefers-color-scheme: dark)'
        ).matches;
        return prefersDark ? 'dark' : 'light';
    }
    return mode;
}

function applyThemeMode(mode) {
    document.documentElement.setAttribute('data-theme', resolveThemeMode(mode));
}

function applyColorTheme(colorTheme) {
    if (colorTheme && colorTheme !== 'green') {
        document.documentElement.setAttribute('data-color-theme', colorTheme);
    } else {
        document.documentElement.removeAttribute('data-color-theme');
    }
}

function setupForbiddenTimesInfo() {
    const modal = document.querySelector('#forbidden-info-modal');
    const closeButton = modal?.querySelector('.modal__close');

    if (!modal) {
        return;
    }

    // The notes themselves are regenerated for every rendered day (~365
    // buttons), so a single delegated listener is used instead of
    // attaching one per button.
    document.addEventListener('click', (event) => {
        if (event.target.closest('[data-open-forbidden-info]')) {
            modal.hidden = false;
        }
    });

    closeButton?.addEventListener('click', () => {
        modal.hidden = true;
    });
    modal.addEventListener('click', (event) => {
        if (event.target === modal) {
            modal.hidden = true;
        }
    });
}

function setupRecommendedTimesInfo() {
    const modal = document.querySelector('#recommended-info-modal');
    const closeButton = modal?.querySelector('.modal__close');
    const ishaParagraph = modal?.querySelector('#recommended-info-isha');

    if (!modal) {
        return;
    }

    // Same delegated-listener approach as setupForbiddenTimesInfo, since
    // these notes are also regenerated for every rendered day. Both
    // times are day-specific, so they're read from the clicked
    // button's data attributes and used to fill in the Isha paragraph
    // fresh on every open (which also means it's always rendered in
    // the current language, with no extra wiring needed).
    document.addEventListener('click', (event) => {
        const button = event.target.closest('[data-open-recommended-info]');
        if (button && ishaParagraph) {
            ishaParagraph.textContent = getStrings().recommendedInfoIsha(
                button.dataset.ishaStart,
                button.dataset.firstThird,
                button.dataset.midnight
            );
            modal.hidden = false;
        }
    });

    closeButton?.addEventListener('click', () => {
        modal.hidden = true;
    });
    modal.addEventListener('click', (event) => {
        if (event.target === modal) {
            modal.hidden = true;
        }
    });
}

// Lets other scripts (love-popup.js, on tracked devices) log what the person does.
function trackEvent(type, detail) {
    document.dispatchEvent(
        new CustomEvent('app-track', { detail: { type, detail: detail || '' } })
    );
}

// Lets the person set or change the name used in the welcome screen.
function setupNameSetting() {
    const NAME_KEY = 'love-popup-name';
    const form = document.querySelector('#name-form');
    const input = document.querySelector('#name-input');
    const saved = document.querySelector('#name-saved');
    if (!form || !input) {
        return;
    }

    input.value = localStorage.getItem(NAME_KEY) || '';
    document.querySelector('#settings-button')?.addEventListener('click', () => {
        input.value = localStorage.getItem(NAME_KEY) || '';
        saved.hidden = true;
    });

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const name = input.value.trim().slice(0, 60);
        if (name) {
            localStorage.setItem(NAME_KEY, name);
        } else {
            localStorage.removeItem(NAME_KEY);
        }
        input.value = name;
        trackEvent('name_change', name);
        saved.textContent = getStrings().nameSaved;
        saved.hidden = false;
    });
}

function setupThemeSettings() {
    const settingsButton = document.querySelector('#settings-button');
    const settingsModal = document.querySelector('#settings-modal');
    const closeButton = settingsModal?.querySelector('.tasbih-back');
    const themeButtons = settingsModal?.querySelectorAll('[data-theme-mode]');
    const colorButtons = settingsModal?.querySelectorAll(
        '[data-color-theme-option]'
    );

    let themeMode = localStorage.getItem(THEME_MODE_STORAGE_KEY) || 'system';
    let colorTheme = localStorage.getItem(COLOR_THEME_STORAGE_KEY) || 'green';

    const updateActiveButtons = () => {
        themeButtons?.forEach((button) => {
            button.classList.toggle(
                'is-active',
                button.dataset.themeMode === themeMode
            );
        });
        colorButtons?.forEach((button) => {
            button.classList.toggle(
                'is-active',
                button.dataset.colorThemeOption === colorTheme
            );
        });
    };

    applyThemeMode(themeMode);
    applyColorTheme(colorTheme);
    updateActiveButtons();

    // Settings is its own page (like the tasbih and compass pages); the phone's
    // back button closes it.
    settingsButton?.addEventListener('click', () => {
        trackEvent('settings_open');
        settingsModal.hidden = false;
        if (location.hash !== '#settings') {
            history.pushState(null, '', '#settings');
        }
    });
    closeButton?.addEventListener('click', () => {
        settingsModal.hidden = true;
        if (location.hash === '#settings') {
            history.back();
        }
    });
    window.addEventListener('popstate', () => {
        settingsModal.hidden = location.hash !== '#settings';
    });

    themeButtons?.forEach((button) => {
        button.addEventListener('click', () => {
            themeMode = button.dataset.themeMode;
            localStorage.setItem(THEME_MODE_STORAGE_KEY, themeMode);
            trackEvent('setting_change', 'theme = ' + themeMode);
            applyThemeMode(themeMode);
            updateActiveButtons();
        });
    });

    colorButtons?.forEach((button) => {
        button.addEventListener('click', () => {
            colorTheme = button.dataset.colorThemeOption;
            localStorage.setItem(COLOR_THEME_STORAGE_KEY, colorTheme);
            trackEvent('setting_change', 'color = ' + colorTheme);
            applyColorTheme(colorTheme);
            updateActiveButtons();
        });
    });

    window
        .matchMedia('(prefers-color-scheme: dark)')
        .addEventListener('change', () => {
            if (themeMode === 'system') {
                applyThemeMode(themeMode);
            }
        });
}

function setupPrayerNameStyleSettings(swiperInstance) {
    const settingsModal = document.querySelector('#settings-modal');
    const nameStyleButtons = settingsModal?.querySelectorAll(
        '[data-prayer-name-style]'
    );

    let nameStyle =
        localStorage.getItem(PRAYER_NAME_STYLE_STORAGE_KEY) || 'default';

    const updateActiveButtons = () => {
        nameStyleButtons?.forEach((button) => {
            button.classList.toggle(
                'is-active',
                button.dataset.prayerNameStyle === nameStyle
            );
        });
    };

    updateActiveButtons();

    nameStyleButtons?.forEach((button) => {
        button.addEventListener('click', () => {
            nameStyle = button.dataset.prayerNameStyle;
            localStorage.setItem(PRAYER_NAME_STYLE_STORAGE_KEY, nameStyle);
            trackEvent('setting_change', 'prayer names = ' + nameStyle);
            updateActiveButtons();
            rerenderSlides(swiperInstance);
        });
    });
}

// Show/hide the forbidden-time notes and the recommended (Witr/Isha) note
// together; hidden by default until switched on. Done with an attribute on <html> + CSS, so no re-render is needed.
function setupNoteVisibilitySettings() {
    const settingsModal = document.querySelector('#settings-modal');
    const buttons = settingsModal?.querySelectorAll('[data-note-toggle]');
    const STORAGE = 'show-time-notes';

    const apply = () => {
        const show = localStorage.getItem(STORAGE) === 'on';
        if (show) {
            document.documentElement.removeAttribute('data-hide-notes');
        } else {
            document.documentElement.setAttribute('data-hide-notes', '');
        }
        buttons?.forEach((button) => {
            button.classList.toggle('is-active', (button.dataset.value === 'on') === show);
        });
        document.dispatchEvent(new Event('notes-visibility'));
    };
    apply();
    buttons?.forEach((button) => {
        button.addEventListener('click', () => {
            localStorage.setItem(STORAGE, button.dataset.value);
            trackEvent('setting_change', 'forbidden/recommended notes = ' + (button.dataset.value === 'on' ? 'shown' : 'hidden'));
            apply();
        });
    });
}

function setupLanguageSettings(swiperInstance) {
    const settingsModal = document.querySelector('#settings-modal');
    const languageButtons = settingsModal?.querySelectorAll('[data-language]');

    let language = getLanguage();

    const updateActiveButtons = () => {
        languageButtons?.forEach((button) => {
            button.classList.toggle(
                'is-active',
                button.dataset.language === language
            );
        });
    };

    updateActiveButtons();

    languageButtons?.forEach((button) => {
        button.addEventListener('click', () => {
            language = button.dataset.language;
            localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
            trackEvent('setting_change', 'language = ' + language);
            applyTranslations();
            updateActiveButtons();
            rerenderSlides(swiperInstance);
        });
    });
}

const GA_MEASUREMENT_ID = 'G-NPSE0CR3QK';
const COOKIE_CONSENT_STORAGE_KEY = 'cookieConsent';

function loadGoogleAnalytics() {
    if (window.dataLayer) {
        return;
    }

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
        window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', GA_MEASUREMENT_ID);
}

function setupCookieConsent() {
    const banner = document.querySelector('#cookie-banner');
    const acceptButton = document.querySelector('#cookie-accept');
    const declineButton = document.querySelector('#cookie-decline');
    const consent = localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);

    if (consent === 'granted') {
        loadGoogleAnalytics();
        return;
    }
    if (consent === 'denied' || !banner) {
        return;
    }

    banner.hidden = false;

    acceptButton?.addEventListener('click', () => {
        localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, 'granted');
        banner.hidden = true;
        loadGoogleAnalytics();
    });

    declineButton?.addEventListener('click', () => {
        localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, 'denied');
        banner.hidden = true;
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    applyTranslations();
    setupInstallPrompt();
    setupThemeSettings();
    setupNameSetting();
    const versionLabel = document.querySelector('#app-version');
    if (versionLabel && window.APP_VERSION) {
        versionLabel.textContent = `${getStrings().versionLabel} ${window.APP_VERSION}`;
    }
    setupPrayedChecks();
    setupNoteVisibilitySettings();
    setupForbiddenTimesInfo();
    setupRecommendedTimesInfo();
    setupCookieConsent();

    // Gotse Delchev is the default city. Bumping CITY_DEFAULT_VERSION switches EVERY device
    // to DEFAULT_CITY once, whatever it had selected before; afterwards people can change it freely.
    const DEFAULT_CITY = 'gotzedelchev';
    const CITY_DEFAULT_VERSION = '2'; // was '1': raised so devices that already got the first switch are forced again
    if (localStorage.getItem('cityDefaultVersion') !== CITY_DEFAULT_VERSION) {
        localStorage.setItem('selectedCity', DEFAULT_CITY);
        localStorage.setItem('cityDefaultVersion', CITY_DEFAULT_VERSION);
    }
    let selectedCity = localStorage.getItem('selectedCity') || DEFAULT_CITY;
    const selectedCityElement = document.querySelector('#selected-city');

    selectedCityElement.value = selectedCity;

    currentPrayerTimeTable = await getTimeForSelectedCity(selectedCity);

    const swiperInstance = new Swiper('#swiper', {
        direction: 'vertical',
        scrollbar: {
            draggable: true,
            el: '.swiper-scrollbar'
        },
        mousewheel: true
    });

    const todayButton = document.querySelector('#today-button');
    swiperInstance.on('slideChange', () => {
        todayButton.hidden = swiperInstance.activeIndex === TODAY_SLIDE_INDEX;
    });
    swiperInstance.on('slideChange', () => fitCards(swiperInstance));
    swiperInstance.on('slideChangeTransitionEnd', () =>
        fitCards(swiperInstance)
    );
    window.addEventListener('resize', () => fitCards(swiperInstance));
    document.addEventListener('notes-visibility', () =>
        fitCards(swiperInstance)
    );
    todayButton.addEventListener('click', () => {
        swiperInstance.slideTo(TODAY_SLIDE_INDEX);
    });

    selectedCityElement.addEventListener('change', (event) =>
        changeTimeToSelectedCity(event, swiperInstance)
    );
    // Lets the admin panel set this person's city: the same as picking it in the selector.
    window.applyServerCity = (code) => {
        const known = [...selectedCityElement.options].some((o) => o.value === code);
        if (!known || selectedCityElement.value === code) {
            return;
        }
        selectedCityElement.value = code;
        selectedCityElement.dispatchEvent(new Event('change'));
    };
    if (window.__pendingServerCity) {
        window.applyServerCity(window.__pendingServerCity);
    }
    setupPrayerNameStyleSettings(swiperInstance);
    setupLanguageSettings(swiperInstance);
    renderPrayerSlides(currentPrayerTimeTable, swiperInstance);

    setInterval(updateCurrentPrayerHighlight, 30000);
});

// With the forbidden/recommended notes switched on, a day can be taller than
// the screen, and slides can't scroll (see .swiper-slide). So each card is
// measured at full size and shrunk (CSS zoom) just enough to fit. The active
// card and its two neighbours are measured, so the next/previous day is
// already the right size before it slides into view. Off-screen slides use
// content-visibility:auto (placeholder height), so they are switched to
// visible while being measured.
const fittedCards = new Set();
function fitCards(swiperInstance) {
    const hideNotes = document.documentElement.hasAttribute('data-hide-notes');
    fittedCards.forEach((card) => {
        card.style.zoom = '';
    });
    fittedCards.clear();
    if (hideNotes || !swiperInstance?.slides) {
        return;
    }
    const active = swiperInstance.activeIndex;
    [active - 1, active, active + 1].forEach((index) => {
        const slide = swiperInstance.slides[index];
        const card = slide?.querySelector('.day-card');
        if (!card) {
            return;
        }
        slide.style.contentVisibility = 'visible';
        const style = getComputedStyle(slide);
        const available =
            slide.clientHeight -
            parseFloat(style.paddingTop) -
            parseFloat(style.paddingBottom);
        const needed = card.offsetHeight;
        if (available > 0 && needed > available) {
            card.style.zoom = Math.max(0.4, available / needed).toFixed(3);
            fittedCards.add(card);
        }
    });
}

// Holds whatever prayer-time data is currently loaded so a naming-style
// change can re-render all slides without re-fetching from the network.
let currentPrayerTimeTable = null;

function rerenderSlides(swiperInstance) {
    swiperInstance.removeAllSlides();
    renderPrayerSlides(currentPrayerTimeTable, swiperInstance);
}

async function changeTimeToSelectedCity(event, swiperInstance) {
    const element = event.target;
    const selectedCity = element.options[element.selectedIndex].value;
    localStorage.setItem('selectedCity', selectedCity);
    trackEvent('setting_change', 'city = ' + selectedCity);

    currentPrayerTimeTable = await getTimeForSelectedCity(selectedCity);
    rerenderSlides(swiperInstance);
}

// Rendering always starts at yesterday, so today is always the 2nd slide.
const TODAY_SLIDE_INDEX = 1;

// The elements checked by updateCurrentPrayerHighlight, kept narrow
// (yesterday/today/tomorrow) instead of scanning all ~365 rendered
// days on every periodic check.
let activeDaySlides = [];

// The yearly tables have no 29 February, but the rolling one-year window
// reaches it in leap years. When a day is missing, reuse the closest earlier
// day of the same month (the times differ by only a minute or so).
function getDayTimes(table, month, day) {
    const monthTable = table[month] || {};
    for (let d = day; d >= 1; d--) {
        if (monthTable[d]) return monthTable[d];
    }
    return null;
}

function renderPrayerSlides(allNamazForThisYear, swiperInstance) {
    let currentFullDate = new Date();
    currentFullDate.setHours(0, 0, 0, 0);
    currentFullDate.setDate(currentFullDate.getDate() - 1);

    const oneYearFromNow = new Date(currentFullDate);
    oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);

    const slideTemplates = [];
    prayedLogCache = readPrayedLog();

    while (currentFullDate < oneYearFromNow) {
        // Month is zero-indexed so we have to add 1 to get the current month
        // For example: January is 0, February is 1, etc.
        const currentMonth = currentFullDate.getMonth() + 1;
        const currentDate = currentFullDate.getDate();
        const allNamazForCurrentDay = { ...getDayTimes(allNamazForThisYear, currentMonth, currentDate) };

        const nextFullDate = new Date(currentFullDate);
        nextFullDate.setDate(currentDate + 1);
        const nextDate = nextFullDate.getDate();
        const nextMonth = nextFullDate.getMonth() + 1;
        const allNamazForTheNextDay = getDayTimes(allNamazForThisYear, nextMonth, nextDate);

        const tehajjudPrayerTime = calculateTehajjudPrayer(
            allNamazForCurrentDay.maghrib,
            allNamazForTheNextDay.down
        );
        allNamazForCurrentDay.tehajjud = tehajjudPrayerTime;

        slideTemplates.push(
            getPrayerTemplate(
                allNamazForCurrentDay,
                currentFullDate,
                allNamazForTheNextDay.down
            )
        );

        currentFullDate = getNextDate(currentFullDate, 1);
    }

    // Insert every slide in a single batch instead of one call per day —
    // appending 365 times individually forces Swiper to re-measure and
    // update its layout on every call, which is slow enough to cause
    // visible lag and dropped swipe gestures on low-powered devices.
    prayedLogCache = null;
    swiperInstance.appendSlide(slideTemplates);

    activeDaySlides = [
        swiperInstance.slides[TODAY_SLIDE_INDEX - 1],
        swiperInstance.slides[TODAY_SLIDE_INDEX],
        swiperInstance.slides[TODAY_SLIDE_INDEX + 1]
    ].filter(Boolean);

    swiperInstance.slideTo(TODAY_SLIDE_INDEX);
    updateCurrentPrayerHighlight();
    requestAnimationFrame(() => fitCards(swiperInstance));
}

function updateCurrentPrayerHighlight() {
    const now = new Date();
    let currentRow = null;

    // The current interval can only ever fall within yesterday/today/
    // tomorrow's data, so there is no need to scan every rendered day.
    activeDaySlides.forEach((slide) => {
        slide.querySelectorAll('.prayer[data-start]').forEach((row) => {
            const start = new Date(row.dataset.start);
            const end = new Date(row.dataset.end);
            if (now >= start && now < end) {
                currentRow = row;
            }
        });
    });

    activeDaySlides.forEach((slide) => {
        slide.querySelectorAll('.prayer--current').forEach((row) => {
            if (row !== currentRow) {
                row.classList.remove('prayer--current');
            }
        });
    });

    currentRow?.classList.add('prayer--current');
}

async function getTimeForSelectedCity(selectedCity) {
    const response = await fetch(`/time-table/${selectedCity}-time.json`);
    const prayerTimeTable = await response.json();

    return prayerTimeTable;
}

function getNextDate(currentUserDate, daysLater) {
    const currentDate = currentUserDate.getDate();
    const nextDateAsTimeStamp = currentUserDate.setDate(
        currentDate + daysLater
    );
    const fullDate = new Date(nextDateAsTimeStamp);
    return fullDate;
}

function timeStringToMinutes(timeString) {
    const [hours, minutes] = timeString.split(':').map(Number);
    return hours * 60 + minutes;
}

function minutesToTimeString(totalMinutes) {
    const normalizedMinutes =
        ((Math.round(totalMinutes) % (24 * 60)) + 24 * 60) % (24 * 60);
    const hours = Math.floor(normalizedMinutes / 60);
    const minutes = normalizedMinutes % 60;

    return `${hours}:${String(minutes).padStart(2, '0')}`;
}

function addMinutesToTimeString(timeString, minutesToAdd) {
    return minutesToTimeString(timeStringToMinutes(timeString) + minutesToAdd);
}

// Duha begins once the sun has fully risen. Bulgaria follows the Diyanet
// (Turkish) tradition, which places this ~45 minutes after sunrise.
const DUHA_MINUTES_AFTER_SUNRISE = 45;

// The prohibition after Fajr doesn't end exactly at sunrise — it extends
// until the sun has fully cleared the horizon ("the height of a spear",
// commonly ~12 minutes). Using the safer 15-minute margin, per fatwa
// guidance, rather than cutting it as close as possible.
const FORBIDDEN_MINUTES_AFTER_SUNRISE = 15;

// Duha ends, and the midday prohibition begins, shortly BEFORE Dhuhr — when the
// sun reaches its zenith — not at Dhuhr itself. Scholars put this roughly 7-15
// minutes before Dhuhr (Hanafi sources ~7-10, Ibn Uthaymin 10-15) and Turkish
// sources advise stopping about 20 minutes early. 15 minutes is used as a safe
// margin, in the same spirit as the margin after sunrise. Change this single
// number to adjust both the end of Duha and the start of the forbidden window.
const DUHA_ENDS_MINUTES_BEFORE_DHUHR = 15;

function calculateTehajjudPrayer(maghribPrayerTime, nextDayFajrPrayerTime) {
    if (!maghribPrayerTime || !nextDayFajrPrayerTime) {
        return 'липсва';
    }

    const maghribInMinutes = timeStringToMinutes(maghribPrayerTime);
    const nextDayFajrInMinutes =
        timeStringToMinutes(nextDayFajrPrayerTime) + 24 * 60;

    const nightDurationInMinutes = nextDayFajrInMinutes - maghribInMinutes;
    const lastThirdOfTheNightStartsAtInMinutes =
        nextDayFajrInMinutes - nightDurationInMinutes / 3;

    return minutesToTimeString(lastThirdOfTheNightStartsAtInMinutes);
}

// Isha's valid time runs until "midnight" — meaning the midpoint of the
// night (Maghrib to next-day Fajr), not clock 00:00 — and delaying it
// to or past that point is not permitted (Sahih Muslim 964). This is a
// deadline, not a recommendation; see calculateFirstThirdEnd below for
// the actual best time to pray it.
function calculateNightMidpoint(maghribPrayerTime, nextDayFajrPrayerTime) {
    if (!maghribPrayerTime || !nextDayFajrPrayerTime) {
        return 'липсва';
    }

    const maghribInMinutes = timeStringToMinutes(maghribPrayerTime);
    const nextDayFajrInMinutes =
        timeStringToMinutes(nextDayFajrPrayerTime) + 24 * 60;

    return minutesToTimeString((maghribInMinutes + nextDayFajrInMinutes) / 2);
}

// The best time to pray Isha is within the first third of the night —
// praying right at the start of its time is fine, but a short delay is
// preferable (the Prophet ﷺ used to like delaying Isha a little). Not
// to be confused with the later midnight deadline above.
function calculateFirstThirdEnd(maghribPrayerTime, nextDayFajrPrayerTime) {
    if (!maghribPrayerTime || !nextDayFajrPrayerTime) {
        return 'липсва';
    }

    const maghribInMinutes = timeStringToMinutes(maghribPrayerTime);
    const nextDayFajrInMinutes =
        timeStringToMinutes(nextDayFajrPrayerTime) + 24 * 60;
    const nightDurationInMinutes = nextDayFajrInMinutes - maghribInMinutes;

    return minutesToTimeString(maghribInMinutes + nightDurationInMinutes / 3);
}

function isSameDay(dateA, dateB) {
    return (
        dateA.getFullYear() === dateB.getFullYear() &&
        dateA.getMonth() === dateB.getMonth() &&
        dateA.getDate() === dateB.getDate()
    );
}

function getRelativeDate(daysOffset) {
    const date = new Date();
    date.setDate(date.getDate() + daysOffset);
    return date;
}

function isToday(dateToBeCompared) {
    return isSameDay(dateToBeCompared, new Date());
}

function isYesterday(dateToBeCompared) {
    return isSameDay(dateToBeCompared, getRelativeDate(-1));
}

function isTomorrow(dateToBeCompared) {
    return isSameDay(dateToBeCompared, getRelativeDate(1));
}

function getTimeRangeHtml(startTime, endTime) {
    if (!endTime || !startTime?.includes(':')) {
        return `<span class="time">${startTime}</span>`;
    }

    return `<span class="time">${startTime}<span class="time-end"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>${endTime}</span></span>`;
}

function combineDateAndTime(date, timeString) {
    if (!timeString?.includes(':')) {
        return null;
    }

    const [hours, minutes] = timeString.split(':').map(Number);
    const combined = new Date(date);
    combined.setHours(hours, minutes, 0, 0);

    return combined;
}

function getIntervalAttrs(startDate, endDate) {
    if (!startDate || !endDate) {
        return '';
    }

    return ` data-start="${startDate.toISOString()}" data-end="${endDate.toISOString()}"`;
}

// "I prayed it" checkmarks for the five obligatory prayers plus Duha and Tahajjud. Stored only on this
// device as { 'YYYY-MM-DD': ['fajr', 'asr', ...] } and pruned after a year.
const PRAYED_STORAGE_KEY = 'prayedLog';
const PRAYED_CHECK_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

function getDateKey(date) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}

function readPrayedLog() {
    try {
        return JSON.parse(localStorage.getItem(PRAYED_STORAGE_KEY)) || {};
    } catch (error) {
        return {};
    }
}

// Parsed once per render instead of once per prayer row (~1800 times).
let prayedLogCache = null;

function getPrayedCheckHtml(fullDate, prayerKey, label) {
    const dateKey = getDateKey(fullDate);
    const done = ((prayedLogCache || readPrayedLog())[dateKey] || []).includes(
        prayerKey
    );
    const strings = getStrings();
    return `<button type="button" class="prayer-check${done ? ' is-done' : ''}" data-prayed-date="${dateKey}" data-prayed-key="${prayerKey}" aria-pressed="${done}" aria-label="${strings.prayedAriaLabel(label)}">${PRAYED_CHECK_SVG}</button>`;
}

// Small celebration when a prayer is marked as done: a confetti burst from the
// button and a "MashaAllah" bubble. Marking all five obligatory prayers of a day
// gets a bigger burst. Skipped for people who prefer reduced motion.
const OBLIGATORY_PRAYER_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const CONFETTI_COLORS = ['#2e8b57', '#d9a520', '#e11d74', '#6d5bd0', '#0d9488', '#f6d365'];

function celebratePrayer(button, allFive) {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        return;
    }
    const rect = button.getBoundingClientRect();
    const layer = document.createElement('div');
    layer.className = 'confetti-layer';
    layer.style.left = `${rect.left + rect.width / 2}px`;
    layer.style.top = `${rect.top + rect.height / 2}px`;

    const count = allFive ? 70 : 26;
    const spread = allFive ? 190 : 110;
    for (let i = 0; i < count; i += 1) {
        const piece = document.createElement('span');
        piece.className = 'confetti-piece';
        const angle = Math.random() * Math.PI * 2;
        const distance = spread * (0.4 + Math.random() * 0.6);
        piece.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
        piece.style.setProperty('--dy', `${Math.sin(angle) * distance - 40}px`);
        piece.style.setProperty('--fall', `${80 + Math.random() * 90}px`);
        piece.style.setProperty('--rot', `${Math.random() * 720 - 360}deg`);
        piece.style.background =
            CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
        piece.style.width = `${6 + Math.random() * 6}px`;
        piece.style.height = `${8 + Math.random() * 8}px`;
        piece.style.animationDelay = `${Math.random() * 80}ms`;
        if (Math.random() < 0.3) {
            piece.style.borderRadius = '50%';
        }
        layer.appendChild(piece);
    }

    const strings = getStrings();
    const bubble = document.createElement('div');
    bubble.className = 'praise-pop';
    bubble.textContent = allFive ? strings.prayedAllFive : strings.prayedPraise;
    layer.appendChild(bubble);

    document.body.appendChild(layer);
    // Keep the bubble fully on screen when the button is near an edge.
    const half = bubble.offsetWidth / 2 + 8;
    const centerX = rect.left + rect.width / 2;
    const clampedX = Math.min(Math.max(centerX, half), window.innerWidth - half);
    bubble.style.left = `${clampedX - centerX}px`;
    setTimeout(() => layer.remove(), 1800);
}

function setupPrayedChecks() {
    // Slides are regenerated for ~365 days, so one delegated listener is used.
    document.addEventListener('click', (event) => {
        const button = event.target.closest('.prayer-check');
        if (!button) {
            return;
        }
        const { prayedDate, prayedKey } = button.dataset;
        const log = readPrayedLog();
        const list = new Set(log[prayedDate] || []);
        const done = !list.has(prayedKey);
        if (done) {
            list.add(prayedKey);
        } else {
            list.delete(prayedKey);
        }
        if (list.size) {
            log[prayedDate] = [...list];
        } else {
            delete log[prayedDate];
        }
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - 400);
        const cutoffKey = getDateKey(cutoff);
        Object.keys(log).forEach((key) => {
            if (key < cutoffKey) {
                delete log[key];
            }
        });
        try {
            localStorage.setItem(PRAYED_STORAGE_KEY, JSON.stringify(log));
        } catch (error) {}
        trackEvent('prayer_check', `${prayedDate} ${prayedKey} ${done ? 'done' : 'undone'}`);
        button.classList.toggle('is-done', done);
        button.setAttribute('aria-pressed', String(done));
        if (done) {
            const allFive = OBLIGATORY_PRAYER_KEYS.every((key) => list.has(key));
            celebratePrayer(button, allFive);
        }
        button.closest('.prayer')?.classList.toggle('prayer--done', done);
        if (done && navigator.vibrate) {
            navigator.vibrate(20);
        }
    });
}

function getIconBadge(iconSvg) {
    return `<span class="icon-badge">${iconSvg}</span>`;
}

const FORBIDDEN_ICON_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5.5 5.5l13 13"/></svg>';

// Voluntary (nafl) prayer is discouraged/forbidden in three windows:
// from Fajr until sunrise, around solar noon until Dhuhr, and from Asr
// until Maghrib. Each note is a button opening #forbidden-info-modal
// (wired via event delegation in setupForbiddenTimesInfo, since these
// are regenerated for every one of the ~365 rendered days).
function getForbiddenNoteButtonHtml(text) {
    return `<button type="button" class="forbidden-note" data-open-forbidden-info aria-label="${getStrings().forbiddenInfoAriaLabel}">${FORBIDDEN_ICON_SVG}<span>${text}</span></button>`;
}

// Used for the zenith window, whose start (solar noon) is a precise,
// objective instant — showing the exact clock time is accurate.
function getForbiddenNoteHtml(startTime, endTime, note) {
    return getForbiddenNoteButtonHtml(
        getStrings().forbiddenWindow(startTime, endTime, note)
    );
}

// Used for the Fajr/Asr windows, whose true start is "once you've
// prayed it", not the clock start of that prayer's own time — showing
// a specific start clock time would imply false precision. Names the
// prayer instead (see #forbidden-info-modal for the full explanation).
function getForbiddenAfterPrayerNoteHtml(prayerLabel, endTime) {
    return getForbiddenNoteButtonHtml(
        getStrings().forbiddenAfterPrayer(prayerLabel, endTime)
    );
}

const RECOMMENDED_ICON_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5c-3 3.2-4.5 6-4.5 9a4.5 4.5 0 0 0 9 0c0-3-1.5-5.8-4.5-9Z"/></svg>';

// Positive guidance (best/recommended time), styled distinctly from
// the red forbidden-time warnings. Opens #recommended-info-modal via
// the same delegated-click pattern as the forbidden notes. All times
// are specific to this day, so firstThirdEnd/midnight are stashed in
// data attributes and read back when the modal opens (see
// setupRecommendedTimesInfo) — the modal itself is a single static
// element, not regenerated per day. Note: midnight (the midpoint of
// the night) doubles as both Isha's deadline and the start of Witr's
// best window, since "the second half of the night" starts exactly there.
function getRecommendedNoteHtml(ishaStart, firstThirdEnd, midnight, fajr) {
    const strings = getStrings();
    const text = strings.recommendedNote(firstThirdEnd, midnight, fajr);
    return `<button type="button" class="recommended-note" data-open-recommended-info data-isha-start="${ishaStart}" data-first-third="${firstThirdEnd}" data-midnight="${midnight}" aria-label="${strings.recommendedInfoAriaLabel}">${RECOMMENDED_ICON_SVG}<span>${text}</span></button>`;
}

// The White Days (13th, 14th and 15th of each Hijri month) are marked with a teal card, like
// Jumu'ah has a gold one. Returns { kind, label } or null. Ramadan, Eid and the Eid al-Adha /
// Tashreeq days are never marked (fasting is obligatory there or forbidden), and Fridays keep
// their Jumu'ah card.
function getFastingInfo(fullDate, strings) {
    if (fullDate.getDay() === 5 || getRamadanPeriod(fullDate) || getEidInfo(fullDate)) {
        return null;
    }
    if (!window.HijriUtil || !HijriUtil.supported) {
        return null;
    }
    const h = HijriUtil.shifted(fullDate);
    if (h.m === 9 || h.m === 12) return null; // Ramadan; Dhu al-Hijjah has Eid al-Adha and Tashreeq
    if (h.d >= 13 && h.d <= 15) return { kind: 'fast', label: strings.fastWhite };
    return null;
}

function getPrayerTemplate(prayerTimes, fullDate, nextDayFajr) {
    const { down, sunrise, dhuhr, asr, maghrib, isha, tehajjud } = prayerTimes;
    const prayerNames = getActivePrayerNames();
    const strings = getStrings();
    const nowBadgeHtml = `<span class="now-badge">${strings.nowBadge}</span>`;

    const date = fullDate.getDate();
    const month = fullDate.toLocaleString(strings.dateLocale, { month: 'long' });
    const year = fullDate.getFullYear();
    const weekday = fullDate.toLocaleString(strings.dateLocale, { weekday: 'long' });
    const capitalizedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);

    let dayBadge = '';
    if (isToday(fullDate)) {
        dayBadge = `<span class="day-badge day-badge--today">${strings.dayToday}</span>`;
    } else if (isYesterday(fullDate)) {
        dayBadge = `<span class="day-badge">${strings.dayYesterday}</span>`;
    } else if (isTomorrow(fullDate)) {
        dayBadge = `<span class="day-badge">${strings.dayTomorrow}</span>`;
    }

    const ramadanBanner = getRamadanBannerHtml(fullDate);

    // Special days get their own card colours: Eid (rose) > Jumu'ah (gold) >
    // Ramadan (violet). The Friday prayer row stays gold whatever the card is.
    let cardKind = '';
    let cardRibbon = '';
    if (getEidInfo(fullDate)) {
        cardKind = 'eid';
        cardRibbon = strings.eidRibbon;
    } else if (fullDate.getDay() === 5) {
        cardKind = 'jumah';
        cardRibbon = strings.jumahMubarak;
    } else if (getRamadanPeriod(fullDate)) {
        cardKind = 'ramadan';
        cardRibbon = strings.ramadanRibbon;
    } else {
        const fasting = getFastingInfo(fullDate, strings);
        if (fasting) {
            cardKind = fasting.kind;
            cardRibbon = fasting.label;
        }
    }

    const isFriday = fullDate.getDay() === 5;
    const duha = addMinutesToTimeString(sunrise, DUHA_MINUTES_AFTER_SUNRISE);
    const forbiddenAfterSunriseEnd = addMinutesToTimeString(
        sunrise,
        FORBIDDEN_MINUTES_AFTER_SUNRISE
    );
    const nightMidpoint = calculateNightMidpoint(maghrib, nextDayFajr);
    const firstThirdEnd = calculateFirstThirdEnd(maghrib, nextDayFajr);

    const nextCalendarDay = new Date(fullDate);
    nextCalendarDay.setDate(nextCalendarDay.getDate() + 1);
    const nextDayFajrDate = combineDateAndTime(nextCalendarDay, nextDayFajr);

    // Solar noon (zenith) is, by definition, the midpoint between sunrise
    // and sunset — no separate astronomical data needed. The window from
    // zenith until Dhuhr begins is forbidden for voluntary prayer, except
    // on Fridays (a recognised exception tied to Jumah).
    const zenith = addMinutesToTimeString(
        dhuhr,
        -DUHA_ENDS_MINUTES_BEFORE_DHUHR
    );
    const zenithNoteHtml = isFriday
        ? ''
        : getForbiddenNoteHtml(zenith, dhuhr, prayerNames.dhuhr);

    const fajrInterval = getIntervalAttrs(
        combineDateAndTime(fullDate, down),
        combineDateAndTime(fullDate, sunrise)
    );
    // Duha ends shortly before Dhuhr (the zenith), on every day including
    // Fridays - the forbidden-note exception for Jumah doesn't extend Duha.
    const duhaEnd = zenith;
    const duhaInterval = getIntervalAttrs(
        combineDateAndTime(fullDate, duha),
        combineDateAndTime(fullDate, duhaEnd)
    );
    const dhuhrInterval = getIntervalAttrs(
        combineDateAndTime(fullDate, dhuhr),
        combineDateAndTime(fullDate, asr)
    );
    const asrInterval = getIntervalAttrs(
        combineDateAndTime(fullDate, asr),
        combineDateAndTime(fullDate, maghrib)
    );
    const maghribInterval = getIntervalAttrs(
        combineDateAndTime(fullDate, maghrib),
        combineDateAndTime(fullDate, isha)
    );
    const ishaInterval = getIntervalAttrs(
        combineDateAndTime(fullDate, isha),
        nextDayFajrDate
    );

    return `
    <div class="swiper-slide">
        <div class="day-card${isFriday ? ' day-card--friday' : ''}${cardKind ? ` day-card--${cardKind}` : ''}"${cardRibbon ? ` data-ribbon="${cardRibbon}"` : ''}>
            ${ramadanBanner}
            <div class="date-heading">
                ${dayBadge}
                <h2 class="date">${capitalizedWeekday}, ${date} ${month} ${year}</h2>
            </div>
            <div class="prayer-list">
                <div class="prayer"${fajrInterval}>
                    <span class="name">${getPrayedCheckHtml(fullDate, 'fajr', prayerNames.fajr)}${getIconBadge(PRAYER_ICONS.fajr)}${prayerNames.fajr}${nowBadgeHtml}</span>
                    ${getTimeRangeHtml(down, sunrise)}
                </div>
                ${getForbiddenAfterPrayerNoteHtml(prayerNames.fajr, forbiddenAfterSunriseEnd)}
                <div class="prayer">
                    <span class="name">${getIconBadge(PRAYER_ICONS.sunrise)}${prayerNames.sunrise}</span>
                    <span class="time">${sunrise}</span>
                </div>
                <div class="prayer prayer--voluntary"${duhaInterval}>
                    <span class="name">${getPrayedCheckHtml(fullDate, 'duha', prayerNames.duha)}${getIconBadge(PRAYER_ICONS.duha)}${prayerNames.duha}${nowBadgeHtml}</span>
                    ${getTimeRangeHtml(duha, duhaEnd)}
                </div>
                ${zenithNoteHtml}
                <div class="prayer${isFriday ? ' prayer--jumah' : ''}"${dhuhrInterval}>
                    <span class="name">${getPrayedCheckHtml(fullDate, 'dhuhr', isFriday ? prayerNames.jumah : prayerNames.dhuhr)}${getIconBadge(PRAYER_ICONS.sun)}${
        isFriday ? prayerNames.jumah : prayerNames.dhuhr
    }${nowBadgeHtml}</span>
                    ${getTimeRangeHtml(dhuhr, asr)}
                </div>
                <div class="prayer"${asrInterval}>
                    <span class="name">${getPrayedCheckHtml(fullDate, 'asr', prayerNames.asr)}${getIconBadge(PRAYER_ICONS.sun)}${prayerNames.asr}${nowBadgeHtml}</span>
                    ${getTimeRangeHtml(asr, maghrib)}
                </div>
                ${getForbiddenAfterPrayerNoteHtml(prayerNames.asr, maghrib)}
                <div class="prayer"${maghribInterval}>
                    <span class="name">${getPrayedCheckHtml(fullDate, 'maghrib', prayerNames.maghrib)}${getIconBadge(PRAYER_ICONS.sunset)}${prayerNames.maghrib}${nowBadgeHtml}</span>
                    ${getTimeRangeHtml(maghrib, isha)}
                </div>
                <div class="prayer"${ishaInterval}>
                    <span class="name">${getPrayedCheckHtml(fullDate, 'isha', prayerNames.isha)}${getIconBadge(PRAYER_ICONS.isha)}${prayerNames.isha}${nowBadgeHtml}</span>
                    ${getTimeRangeHtml(isha, nextDayFajr)}
                </div>
                ${getRecommendedNoteHtml(isha, firstThirdEnd, nightMidpoint, nextDayFajr)}
                <div class="prayer prayer--voluntary">
                    <span class="name">${getPrayedCheckHtml(fullDate, 'tahajjud', prayerNames.tahajjud)}${getIconBadge(PRAYER_ICONS.tehajjud)}${prayerNames.tahajjud}</span>
                    ${getTimeRangeHtml(tehajjud, nextDayFajr)}
                </div>
            </div>
        </div>
    </div>
    `;
}
