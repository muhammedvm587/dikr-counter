export type ThemeMode = 'light' | 'dark' | 'oled';

export type RecognitionMode = 'voice' | 'sound' | 'manual';

export type SoundFeedbackType = 'off' | 'bead' | 'chime';

export type ActiveTab = 'counter' | 'dhikrs' | 'history' | 'settings';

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
  soundFeedback: SoundFeedbackType;
  hapticsEnabled: boolean;
  wakeLockEnabled: boolean;
  audio: AudioCalibrationSettings;
}

export interface AppState {
  dhikrs: DhikrItem[];
  activeDhikrId: string;
  dailyHistory: Record<string, DailyRecord>;
  lifetimeCount: number;
  lifetimeWords: number;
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
  { code: 'en-GB', label: 'English (UK)', nativeLabel: 'English UK' },
  { code: 'ur-PK', label: 'Urdu (Pakistan)', nativeLabel: 'اردو' },
  { code: 'ml-IN', label: 'Malayalam (India)', nativeLabel: 'മലയാളം' },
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
    meaning: 'Glory be to Allah',
    aliases: ['subhanallah', 'subhan allah', 'subhana allah', 'subhanala', 'سبحان الله'],
    target: 33,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-alhamdulillah',
    title: 'Alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    meaning: 'All praise and thanks be to Allah',
    aliases: ['alhamdulillah', 'alhamdu lillah', 'alhamdullilah', 'hamdulillah', 'الحمد لله'],
    target: 33,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-allahuakbar',
    title: 'Allahu Akbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    meaning: 'Allah is the Greatest',
    aliases: ['allahu akbar', 'allahuakbar', 'allah akbar', 'allah hu akbar', 'الله أكبر', 'الله اكبر'],
    target: 34,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-astaghfirullah',
    title: 'Astaghfirullah',
    arabic: 'أَسْتَغْفِرُ اللَّهَ',
    meaning: 'I seek forgiveness from Allah',
    aliases: ['astaghfirullah', 'astagfirullah', 'astaghfiru llah', 'astagfirulla', 'أستغفر الله', 'استغفر الله'],
    target: 100,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-tahlil',
    title: 'La ilaha illallah',
    arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ',
    meaning: 'There is no deity worthy of worship except Allah',
    aliases: ['la ilaha illallah', 'lailahaillallah', 'la ilaha illa allah', 'لا إله إلا الله', 'لا اله الا الله'],
    target: 100,
    count: 0,
    totalCompleted: 0,
  },
  {
    id: 'preset-salawat',
    title: 'Salawat',
    arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',
    meaning: 'O Allah, send peace and blessings upon Prophet Muhammad',
    aliases: [
      'allahumma salli ala muhammad',
      'sallallahu alaihi wasallam',
      'salawat',
      'اللهم صل على محمد',
      'صلى الله عليه وسلم',
    ],
    target: 100,
    count: 0,
    totalCompleted: 0,
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  mode: 'manual',
  speechLang: 'en-US',
  soundFeedback: 'bead',
  hapticsEnabled: true,
  wakeLockEnabled: true,
  audio: {
    sensitivity: 62,
    cooldownMs: 750,
    noiseFloorRms: 0.012,
    isCalibrated: false,
  },
};
