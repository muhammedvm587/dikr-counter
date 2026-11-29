export type ThemeMode = 'light' | 'dark' | 'oled';

export type RecognitionMode = 'voice' | 'sound' | 'manual' | 'auto';

export type SoundFeedbackType = 'off' | 'bead' | 'chime';

export type ActiveTab =
  | 'home'
  | 'counter'
  | 'dhikrs'
  | 'library'
  | 'prayer-times'
  | 'qibla'
  | 'chat'
  | 'history'
  | 'settings';

export type NotificationCategory = 'goal' | 'dhikr' | 'streak' | 'sync' | 'reminder';

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  createdAt: string; // ISO timestamp
  read: boolean;
}

export interface NotificationSettings {
  browserEnabled: boolean;
  goalAlerts: boolean;
  streakAlerts: boolean;
  dataSyncAlerts: boolean;
  morningReminder: string; // HH:MM or ''
  eveningReminder: string; // HH:MM or ''
}

export interface DhikrItem {
  id: string;
  title: string;
  arabic: string;
  meaning: string;
  /** Comma-separated spoken trigger aliases for Mode A matching */
  aliases: string[];
  /** Target count; null means Unlimited / Open */
  target: number | null;
  /** Current active counter value */
  count: number;
  /** Lifetime total repetitions for this dhikr */
  totalCompleted: number;
}

export interface DailyRecord {
  date: string; // YYYY-MM-DD in local time
  count: number;
  words: number;
  byDhikr: Record<string, number>;
}

export interface AudioCalibrationSettings {
  /** Sensitivity slider 0..100 (100 = ultra-sensitive Whisper, 50 = Normal, 10 = Noisy room) */
  sensitivity: number;
  /** Cooldown / pace in milliseconds (300..2500) */
  cooldownMs: number;
  /** Measured ambient noise floor RMS (0..1) from quick calibration */
  noiseFloorRms: number;
  /** Whether the user has calibrated their voice */
  isCalibrated: boolean;
}

export interface AppSettings {
  theme: ThemeMode;
  mode: RecognitionMode;
  speechLang: string;
  voiceMatchAll: boolean;
  autoReciteLang: 'arabic' | 'title';
  autoReciteRate: number;
  autoRecitePauseMs: number;
  soundFeedback: SoundFeedbackType;
  hapticsEnabled: boolean;
  wakeLockEnabled: boolean;
  quranArabicOnly: boolean;
  audio: AudioCalibrationSettings;
  notifications: NotificationSettings;
}

export interface AppState {
  dhikrs: DhikrItem[];
  activeDhikrId: string;
  dailyHistory: Record<string, DailyRecord>;
  lifetimeCount: number;
  lifetimeWords: number;
  notifications: AppNotification[];
  settings: AppSettings;
}

export interface SpeechLanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
}

export const SPEECH_LANGUAGES: SpeechLanguageOption[] = [
  { code: 'ar-SA', label: 'Arabic (Saudi Arabia)', nativeLabel: 'العربية' },
  { code: 'en-US', label: 'English (US)', nativeLabel: 'English' },
  { code: 'en-IN', label: 'English (India)', nativeLabel: 'English IN' },
  { code: 'en-GB', label: 'English (UK)', nativeLabel: 'English UK' },
  { code: 'ur-PK', label: 'Urdu (Pakistan)', nativeLabel: 'اردو' },
  { code: 'ml-IN', label: 'Malayalam (India)', nativeLabel: 'മലയാളം' },
  { code: 'hi-IN', label: 'Hindi (India)', nativeLabel: 'हिन्दी' },
  { code: 'id-ID', label: 'Indonesian', nativeLabel: 'Bahasa Indonesia' },
  { code: 'ms-MY', label: 'Malay', nativeLabel: 'Bahasa Melayu' },
  { code: 'tr-TR', label: 'Turkish', nativeLabel: 'Türkçe' },
  { code: 'bn-BD', label: 'Bengali', nativeLabel: 'বাংলা' },
  { code: 'fr-FR', label: 'French', nativeLabel: 'Français' },
];

export const TARGET_PRESETS: Array<number | null> = [33, 99, 100, 1000, null];

export const DEFAULT_DHIKRS: DhikrItem[] = [
  {
    id: 'preset-subhanallah',
    title: 'SubhanAllah',
    arabic: 'سُبْحَانَ اللَّهِ',
    meaning: 'Glory be to Allah (Tasbih after Salah)',
    aliases: ['subhanallah', 'subhan allah', 'subhana allah', 'subhanala', 'سبحان الله'],
    target: 33,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-alhamdulillah',
    title: 'Alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    meaning: 'All praise and thanks be to Allah (Tahmid after Salah)',
    aliases: ['alhamdulillah', 'alhamdu lillah', 'alhamdullilah', 'hamdulillah', 'الحمد لله'],
    target: 33,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-allahuakbar',
    title: 'Allahu Akbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    meaning: 'Allah is the Greatest (Takbir after Salah)',
    aliases: ['allahu akbar', 'allahuakbar', 'allah akbar', 'allah hu akbar', 'الله أكبر', 'الله اكبر'],
    target: 34,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-astaghfirullah',
    title: 'Astaghfirullah al-‘Azim',
    arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ',
    meaning: 'I seek forgiveness from Allah the Almighty and turn to Him in repentance',
    aliases: [
      'astaghfirullah',
      'astagfirullah',
      'astaghfirullah al azim',
      'astaghfiru llah',
      'أستغفر الله العظيم',
      'أستغفر الله',
    ],
    target: 100,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-tahlil',
    title: 'La ilaha illallah',
    arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ',
    meaning: 'There is no deity worthy of worship except Allah (Best of Dhikr)',
    aliases: ['la ilaha illallah', 'lailahaillallah', 'la ilaha illa allah', 'لا إله إلا الله', 'لا اله الا الله'],
    target: 100,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-salawat',
    title: 'Swalat (Salawat upon the Prophet ﷺ)',
    arabic: 'اللَّهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِ سَيِّدِنَا مُحَمَّدٍ',
    meaning: 'O Allah, send peace and blessings upon our Master Muhammad and his family',
    aliases: [
      'allahumma salli ala sayyidina muhammad',
      'allahumma salli ala muhammad',
      'sallallahu alaihi wasallam',
      'swalat',
      'salawat',
      'اللهم صل على سيدنا محمد',
      'اللهم صل على محمد',
    ],
    target: 100,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-subhanallah-bihamdihi',
    title: 'SubhanAllahi wa bihamdihi',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    meaning: 'Glory be to Allah and praise Him; Glory be to Allah the Supreme',
    aliases: [
      'subhanallahi wa bihamdihi',
      'subhanallah wa bihamdihi',
      'subhanallahil azim',
      'سبحان الله وبحمده',
      'سبحان الله العظيم',
    ],
    target: 100,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-hawqalah',
    title: 'La hawla wa la quwwata illa billah',
    arabic: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ الْعَلِيِّ الْعَظِيمِ',
    meaning: 'There is no might nor power except with Allah, the Most High, the Most Great',
    aliases: [
      'la hawla wa la quwwata illa billah',
      'la hawla wala quwwata illa billah',
      'hawqalah',
      'لا حول ولا قوة إلا بالله',
    ],
    target: 100,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-hasbunallah',
    title: 'Hasbunallahu wa ni‘mal wakeel',
    arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
    meaning: 'Allah is sufficient for us, and He is the best Disposer of affairs',
    aliases: ['hasbunallahu wa nimal wakeel', 'hasbunallah', 'حسبنا الله ونعم الوكيل'],
    target: 100,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-yahayyu',
    title: 'Ya Hayyu Ya Qayyum',
    arabic: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ',
    meaning: 'O Ever-Living, O Sustainer, in Your mercy I seek relief',
    aliases: ['ya hayyu ya qayyum', 'bi rahmatika astaghith', 'يا حي يا قيوم'],
    target: 33,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-yalatif',
    title: 'Ya Latif (Wird of Gentleness)',
    arabic: 'يَا لَطِيفُ',
    meaning: 'O Most Subtle and Gentle — traditional daily wird (129x)',
    aliases: ['ya latif', 'ya latheef', 'latif', 'يا لطيف'],
    target: 129,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-salat-nariyyah',
    title: 'Salat al-Nariyyah (Tafrijiyyah)',
    arabic:
      'اللهم صل صلاة كاملة وسلم سلاما تاما على سيدنا محمد الذي تنحل به العقد وتنفرج به الكرب وتقضى به الحوائج وتنال به الرغائب وحسن الخواتم ويستسقى الغمام بوجهه الكريم وعلى آله وصحبه في كل لمحة ونفس بعدد كل معلوم لك',
    meaning:
      'Complete Salawat of Relief for ease from distress and fulfillment of needs (11x / 41x / 4444x)',
    aliases: [
      'salat nariyah',
      'salat al nariyyah',
      'nariya swalat',
      'allahumma salli salatan kamilatan',
      'اللهم صل صلاة كاملة',
    ],
    target: 11,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-salat-munjiyyah',
    title: 'Salat al-Munjiyyah (Tunjina Swalat)',
    arabic:
      'اللهم صل على سيدنا محمد صلاة تنجينا بها من جميع الأهوال والآفات وتقضي لنا بها جميع الحاجات وتطهرنا بها من جميع السيئات وترفعنا بها عندك أعلى الدرجات وتبلغنا بها أقصى الغايات من جميع الخيرات في الحياة وبعد الممات',
    meaning:
      'Salawat of Deliverance — recited for protection, forgiveness, and elevation',
    aliases: [
      'salat munjiyah',
      'tunjina swalat',
      'salatan tunjina biha',
      'صلاة تنجينا بها',
    ],
    target: 11,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-salat-tibbiyyah',
    title: 'Salat al-Tibbiyyah (Swalat of Shifa)',
    arabic:
      'اللَّهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ طِبِّ الْقُلُوبِ وَدَوَائِهَا، وَعَافِيَةِ الْأَبْدَانِ وَشِفَائِهَا، وَنُورِ الْأَبْصَارِ وَضِيَائِهَا، وَعَلَى آلِهِ وَصَحْبِهِ وَسَلِّمْ',
    meaning:
      'O Allah, bless our Master Muhammad ﷺ, medicine and cure of hearts, health and healing of bodies, light of sight',
    aliases: [
      'salat tibbiyah',
      'tibbil qulub',
      'thibbi swalat',
      'طب القلوب ودوائها',
    ],
    target: 11,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-salat-fatih',
    title: 'Salat al-Fatih',
    arabic:
      'اللَّهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ الْفَاتِحِ لِمَا أُغْلِقَ، وَالْخَاتِمِ لِمَا سَبَقَ، نَاصِرِ الْحَقِّ بِالْحَقِّ، وَالْهَادِي إِلَى صِرَاطِكَ الْمُسْتَقِيمِ، وَعَلَى آلِهِ حَقَّ قَدْرِهِ وَمِقْدَارِهِ الْعَظِيمِ',
    meaning:
      'O Allah, bless our Master Muhammad ﷺ, the Opener of what was closed and the Seal of what came before',
    aliases: ['salat al fatih', 'fathih swalat', 'alfatihi lima ughliqa', 'الفاتح لما أغلق'],
    target: 11,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-sayyidul-istighfar',
    title: 'Sayyidul Istighfar',
    arabic:
      'اللهم أنت ربي لا إله إلا أنت خلقتني وأنا عبدك وأنا على عهدك ووعدك ما استطعت أعوذ بك من شر ما صنعت أبوء لك بنعمتك علي وأبوء بذنبي فاغفر لي فإنه لا يغفر الذنوب إلا أنت',
    meaning:
      'The Master Supplication for Forgiveness (Sahih al-Bukhari) — morning & evening',
    aliases: [
      'sayyidul istighfar',
      'allahumma anta rabbi',
      'اللهم أنت ربي لا إله إلا أنت',
    ],
    target: 3,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-tahlil-kamil',
    title: 'Tahlil Kamil (After Fajr & Maghrib)',
    arabic:
      'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، يُحْيِي وَيُمِيتُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    meaning:
      'None has the right to be worshipped but Allah alone; to Him belongs dominion and praise, and He is over all things capable',
    aliases: ['la ilaha illallahu wahdahu la sharika lah', 'tahlil kamil', 'وحده لا شريك له'],
    target: 10,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-bismillah-protection',
    title: 'Bismillahilladhi la yadurru',
    arabic:
      'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    meaning:
      'In the name of Allah, with whose Name nothing in earth or heaven can cause harm (Morning, Evening & Ratib al-Haddad)',
    aliases: ['bismillahilladhi la yadurru', 'bismillahi la yadurru', 'بسم الله الذي لا يضر'],
    target: 3,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-audhu-kalimat',
    title: 'A‘udhu bi-kalimatillahit-tammat',
    arabic: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    meaning:
      'I seek refuge in the perfect words of Allah from the evil of what He has created (Ratib al-Haddad)',
    aliases: ['audhu bi kalimatillahi', 'min sharri ma khalaq', 'أعوذ بكلمات الله التامات'],
    target: 3,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-radina-billah',
    title: 'Radina billahi Rabban',
    arabic:
      'رَضِينَا بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِسَيِّدِنَا مُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا',
    meaning:
      'We are pleased with Allah as our Lord, with Islam as our religion, and with Muhammad ﷺ as our Prophet (Ratib al-Haddad)',
    aliases: ['radina billahi rabban', 'raditu billahi rabban', 'رضينا بالله ربا'],
    target: 3,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-ayat-karima',
    title: 'Ayat Karima (Dua of Prophet Yunus AS)',
    arabic: 'لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ',
    meaning:
      'There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers',
    aliases: [
      'la ilaha illa anta subhanaka',
      'ayat karima',
      'لا إله إلا أنت سبحانك',
    ],
    target: 40,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-yadhal-jalali',
    title: 'Ya Dhal-Jalali wal-Ikram',
    arabic: 'يَا ذَا الْجَلَالِ وَالْإِكْرَامِ أَمِتْنَا عَلَى دِينِ الْإِسْلَامِ',
    meaning:
      'O Possessor of Majesty and Honor, let us die upon the religion of Islam (Ratib al-Haddad)',
    aliases: ['ya dhal jalali wal ikram', 'amitna ala dinil islam', 'يا ذا الجلال والإكرام'],
    target: 7,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-baqiyat-salihat',
    title: 'Al-Baqiyat as-Salihat',
    arabic: 'سُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ وَلَا إِلَٰهَ إِلَّا اللَّهُ وَاللَّهُ أَكْبَرُ',
    meaning:
      'Glory be to Allah, praise be to Allah, there is no deity except Allah, and Allah is the Greatest',
    aliases: [
      'subhanallahi walhamdulillahi wa la ilaha illallahu wallahu akbar',
      'baqiyat salihat',
      'سبحان الله والحمد لله ولا إله إلا الله والله أكبر',
    ],
    target: 33,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-salat-ibrahimiyyah',
    title: 'Salat al-Ibrahimiyyah (Durood Ibrahim)',
    arabic:
      'اللهم صل على سيدنا محمد وعلى آل سيدنا محمد كما صليت على سيدنا إبراهيم وعلى آل سيدنا إبراهيم وبارك على سيدنا محمد وعلى آل سيدنا محمد كما باركت على سيدنا إبراهيم وعلى آل سيدنا إبراهيم في العالمين إنك حميد مجيد',
    meaning: 'The prophetic Durood Ibrahim recited in Salah and daily Awrad',
    aliases: ['salat ibrahimiyyah', 'durood ibrahim', 'اللهم صل على محمد كما صليت على إبراهيم'],
    target: 11,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-salat-kamaliyyah',
    title: 'Salat al-Kamaliyyah',
    arabic:
      'اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ عَدَدَ كَمَالِ اللَّهِ وَكَمَا يَلِيقُ بِكَمَالِهِ',
    meaning: 'Salawat of Perfection — recited in daily Awrad and gatherings',
    aliases: ['salat kamaliyah', 'kamaliyyah', 'عدد كمال الله'],
    target: 11,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-salat-ummiyyi',
    title: 'Salat al-Ummiyyi (Friday 80x)',
    arabic:
      'اللَّهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ النَّبِيِّ الْأُمِّيِّ وَعَلَى آلِهِ وَصَحْبِهِ وَسَلِّمْ',
    meaning: 'Traditional Friday afternoon Salawat (80x)',
    aliases: ['salat ummiyyi', 'nabiyyil ummiyyi', 'النبي الأمي'],
    target: 80,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-salat-taj',
    title: 'Salat al-Taj (Thaju Swalat)',
    arabic:
      'اللهم صل على سيدنا ومولانا محمد صاحب التاج والمعراج والبراق والعلم دافع البلاء والوباء والقحط والمرض والألم اسمه مكتوب مرفوع مشفوع منقوش في اللوح والقلم',
    meaning: 'Classical Salawat of the Crown recited for protection and blessing',
    aliases: ['salat al taj', 'thaju swalat', 'صاحب التاج والمعراج'],
    target: 11,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-salat-azam',
    title: 'Salat al-A‘zam (Azam Swalat)',
    arabic:
      'اللهم إني أسألك باسمك الأعظم المكتوب من نور وجهك الأعلى المؤبد الدائم الباقي المخلد في قلب نبيك ورسولك محمد أن تصلي على سيدنا محمد وعلى آله وصحبه وسلم',
    meaning: 'The Supreme Name Salawat from Awrad collections',
    aliases: ['salat azam', 'azam swalat', 'باسمك الأعظم'],
    target: 11,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-dua-karb',
    title: 'Dua al-Karb (Relief from Distress)',
    arabic:
      'لَا إِلَٰهَ إِلَّا اللَّهُ الْعَظِيمُ الْحَلِيمُ، لَا إِلَٰهَ إِلَّا اللَّهُ رَبُّ الْعَرْشِ الْعَظِيمِ، لَا إِلَٰهَ إِلَّا اللَّهُ رَبُّ السَّمَاوَاتِ وَرَبُّ الْأَرْضِ وَرَبُّ الْعَرْشِ الْكَرِيمِ',
    meaning: 'Prophetic supplication for ease in times of hardship (Sahih al-Bukhari)',
    aliases: ['dua al karb', 'la ilaha illallahul azimul halim', 'لا إله إلا الله العظيم الحليم'],
    target: 7,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-kanzul-arsh',
    title: 'Kanzul Arsh Opening Dhikr',
    arabic:
      'لَا إِلَٰهَ إِلَّا اللَّهُ سُبْحَانَ الْمَلِكِ الْقُدُّوسِ، لَا إِلَٰهَ إِلَّا اللَّهُ سُبْحَانَ الْعَزِيزِ الْجَبَّارِ، لَا إِلَٰهَ إِلَّا اللَّهُ سُبْحَانَ الرَّؤُوفِ الرَّحِيمِ',
    meaning: 'Opening glorification of Dua Kanzul Arsh',
    aliases: ['kanzul arsh', 'subhanal malikil quddus', 'سبحان الملك القدوس'],
    target: 3,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-hasbiyallah',
    title: 'Hasbiyallah (Wird al-Latif 7x)',
    arabic: 'حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',
    meaning: 'Morning and evening reliance upon Allah from Wird al-Latif (7x)',
    aliases: ['hasbiyallah', 'alayhi tawakkaltu', 'حسبي الله لا إله إلا هو'],
    target: 7,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-ya-aliyyu-kabir',
    title: 'Ya ‘Aliyyu Ya Kabir (Ratib al-Haddad)',
    arabic: 'يَا عَلِيُّ يَا كَبِيرُ، يَا عَلِيمُ يَا قَدِيرُ، يَا سَمِيعُ يَا بَصِيرُ، يَا لَطِيفُ يَا خَبِيرُ',
    meaning: 'Eight Divine Names invocation from Ratib al-Haddad',
    aliases: ['ya aliyyu ya kabir', 'ya alimu ya qadir', 'يا علي يا كبير'],
    target: 3,
    count: 0,
    totalCompleted: 0,
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  mode: 'manual',
  speechLang: 'en-US',
  voiceMatchAll: true,
  autoReciteLang: 'arabic',
  autoReciteRate: 1.0,
  autoRecitePauseMs: 850,
  soundFeedback: 'bead',
  hapticsEnabled: true,
  wakeLockEnabled: true,
  quranArabicOnly: true,
  audio: {
    sensitivity: 62,
    cooldownMs: 750,
    noiseFloorRms: 0.012,
    isCalibrated: false,
  },
  notifications: {
    browserEnabled: false,
    goalAlerts: true,
    streakAlerts: true,
    dataSyncAlerts: true,
    morningReminder: '06:30',
    eveningReminder: '18:30',
  },
};
