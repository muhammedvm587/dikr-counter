export type AsrSchool = 0 | 1; // 0 = Standard (Shafi'i, Maliki, Hanbali), 1 = Hanafi
export type TimeFormat = '12h' | '24h';

export interface CalculationMethodOption {
  id: number;
  name: string;
  shortName: string;
  region: string;
}

export const SAMASTHA_KERALA_METHOD_ID = 101;

export const PRAYER_CALCULATION_METHODS: CalculationMethodOption[] = [
  {
    id: SAMASTHA_KERALA_METHOD_ID,
    name: "Samastha Kerala (Shafi'i)",
    shortName: 'Samastha Kerala',
    region: "Kerala, India · 18° Fajr & Isha · Shafi'i Asr · Ihtiyat +2m",
  },
  { id: 3, name: 'Muslim World League', shortName: 'MWL', region: 'Global / Europe / Far East' },
  { id: 1, name: 'University of Islamic Sciences, Karachi', shortName: 'Karachi', region: 'South Asia / India / Pakistan' },
  { id: 4, name: 'Umm Al-Qura University, Makkah', shortName: 'Umm Al-Qura', region: 'Saudi Arabia' },
  { id: 2, name: 'Islamic Society of North America (ISNA)', shortName: 'ISNA', region: 'North America' },
  { id: 5, name: 'Egyptian General Authority of Survey', shortName: 'Egyptian', region: 'Africa / Middle East' },
  { id: 15, name: 'Moonsighting Committee Worldwide', shortName: 'Moonsighting', region: 'Global' },
  { id: 16, name: 'Dubai (IACAD)', shortName: 'Dubai', region: 'UAE' },
  { id: 11, name: 'Majlis Ugama Islam Singapura (MUIS)', shortName: 'Singapore', region: 'Southeast Asia' },
  { id: 13, name: 'Diyanet İşleri Başkanlığı, Turkey', shortName: 'Turkey', region: 'Turkey' },
  { id: 8, name: 'Gulf Region', shortName: 'Gulf', region: 'Gulf States' },
  { id: 9, name: 'Kuwait', shortName: 'Kuwait', region: 'Kuwait' },
  { id: 10, name: 'Qatar', shortName: 'Qatar', region: 'Qatar' },
];

export type PrayerId = 'Fajr' | 'Sunrise' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export interface PrayerScheduleTimings {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
  Imsak?: string;
  Midnight?: string;
}

export interface PrayerTimesData {
  timings: PrayerScheduleTimings;
  gregorianDate: string; // DD-MM-YYYY
  gregorianReadable: string;
  hijriDate: string; // e.g., "18 Jumada al-Thani 1448"
  hijriArabic: string; // e.g., "١٨ جمادى الآخرة ١٤٤٨"
  hijriWeekdayAr: string;
  timezone: string;
  methodName: string;
  methodId: number;
  school: AsrSchool;
  latitude: number;
  longitude: number;
  fetchedAt: number;
}

export interface PrayerSettings {
  methodId: number;
  school: AsrSchool;
  timeFormat: TimeFormat;
}

export interface PrayerRowMeta {
  id: PrayerId;
  name: string;
  arabic: string;
  isFard: boolean;
  note: string;
}

export const PRAYER_ROWS: PrayerRowMeta[] = [
  { id: 'Fajr', name: 'Fajr', arabic: 'الفجر', isFard: true, note: 'Dawn prayer' },
  { id: 'Sunrise', name: 'Sunrise', arabic: 'الشروق', isFard: false, note: 'End of Fajr time' },
  { id: 'Dhuhr', name: 'Dhuhr', arabic: 'الظهر', isFard: true, note: 'Midday prayer' },
  { id: 'Asr', name: 'Asr', arabic: 'العصر', isFard: true, note: 'Afternoon prayer' },
  { id: 'Maghrib', name: 'Maghrib', arabic: 'المغرب', isFard: true, note: 'Sunset prayer' },
  { id: 'Isha', name: 'Isha', arabic: 'العشاء', isFard: true, note: 'Night prayer' },
];

export const FARD_PRAYER_IDS: PrayerId[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export const PRAYER_SETTINGS_KEY = 'tasbeehly_prayer_settings_v1';
export const PRAYER_CACHE_KEY = 'tasbeehly_prayer_times_cache_v1';

export const DEFAULT_PRAYER_SETTINGS: PrayerSettings = {
  methodId: 3,
  school: 0,
  timeFormat: '12h',
};

/**
 * Cleans an Aladhan timing string such as "05:18 (IST)" -> "05:18".
 */
export function cleanTimingString(raw: string): string {
  const match = String(raw || '').match(/(\d{1,2}):(\d{2})/);
  if (!match) return '--:--';
  const hh = match[1].padStart(2, '0');
  const mm = match[2].padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Parses a cleaned "HH:MM" string into total minutes since midnight [0, 1439].
 */
export function parseTimeToMinutes(timeStr: string): number | null {
  const cleaned = cleanTimingString(timeStr);
  const match = cleaned.match(/^(\d{2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

/**
 * Formats a cleaned "HH:MM" string into 12-hour ("5:18 AM") or 24-hour ("05:18") format.
 */
export function formatPrayerTime(timeStr: string, format: TimeFormat): string {
  const mins = parseTimeToMinutes(timeStr);
  if (mins === null) return '--:--';
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const mm = String(m).padStart(2, '0');
  if (format === '24h') {
    return `${String(h24).padStart(2, '0')}:${mm}`;
  }
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mm} ${period}`;
}

/**
 * Formats a Date into DD-MM-YYYY for the Aladhan API.
 */
export function toAladhanDateParam(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

/**
 * Returns true if two Date objects share the same local calendar day.
 */
export function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Returns the current seconds since midnight in the given IANA timezone (or local time if unavailable).
 */
export function getSecondsSinceMidnightInZone(now: Date, timeZone?: string): number {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      }).formatToParts(now);

      const h = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
      const m = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
      const s = Number(parts.find((p) => p.type === 'second')?.value ?? '0');
      if (Number.isFinite(h) && Number.isFinite(m) && Number.isFinite(s)) {
        return (h % 24) * 3600 + m * 60 + s;
      }
    } catch {
      // Fallback to local system clock below
    }
  }
  return now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
}

export interface PrayerProgressSnapshot {
  currentPeriodId: PrayerId;
  nextPrayerId: PrayerId;
  nextPrayerTime: string;
  isTomorrowFajr: boolean;
  remainingSeconds: number;
  progressPercent: number;
  passedIds: Set<PrayerId>;
}

/**
 * Computes the next upcoming Fard prayer (or tomorrow's Fajr after Isha),
 * the current active period, elapsed progress %, and passed prayer set.
 */
export function computePrayerProgress(
  timings: PrayerScheduleTimings,
  nowSeconds: number
): PrayerProgressSnapshot {
  const orderedAll: Array<{ id: PrayerId; seconds: number; time: string; isFard: boolean }> =
    PRAYER_ROWS.map((row) => {
      const mins = parseTimeToMinutes(timings[row.id]) ?? 0;
      return {
        id: row.id,
        seconds: mins * 60,
        time: cleanTimingString(timings[row.id]),
        isFard: row.isFard,
      };
    });

  const fardEntries = orderedAll.filter((e) => e.isFard);
  const passedIds = new Set<PrayerId>();

  for (const item of orderedAll) {
    if (nowSeconds >= item.seconds) {
      passedIds.add(item.id);
    }
  }

  const nextFardIdx = fardEntries.findIndex((e) => e.seconds > nowSeconds);
  const DAY_SECONDS = 86400;

  if (nextFardIdx === -1) {
    // After Isha -> next prayer is tomorrow's Fajr
    const isha = fardEntries[fardEntries.length - 1];
    const fajr = fardEntries[0];
    const remainingSeconds = Math.max(0, DAY_SECONDS - nowSeconds + fajr.seconds);
    const totalSpan = Math.max(1, DAY_SECONDS - isha.seconds + fajr.seconds);
    const elapsed = Math.max(0, nowSeconds - isha.seconds);
    return {
      currentPeriodId: 'Isha',
      nextPrayerId: 'Fajr',
      nextPrayerTime: fajr.time,
      isTomorrowFajr: true,
      remainingSeconds,
      progressPercent: Math.min(100, Math.max(0, Math.round((elapsed / totalSpan) * 100))),
      passedIds,
    };
  }

  const nextEntry = fardEntries[nextFardIdx];
  const prevEntry = nextFardIdx === 0 ? fardEntries[fardEntries.length - 1] : fardEntries[nextFardIdx - 1];

  // Determine current period (accounting for Sunrise between Fajr and Dhuhr)
  const sunrise = orderedAll.find((e) => e.id === 'Sunrise');
  let currentPeriodId: PrayerId = prevEntry.id;
  if (
    nextEntry.id === 'Dhuhr' &&
    sunrise &&
    nowSeconds >= sunrise.seconds &&
    nowSeconds < nextEntry.seconds
  ) {
    currentPeriodId = 'Sunrise';
  }

  let totalSpan: number;
  let elapsed: number;
  if (nextFardIdx === 0) {
    // Before Fajr (between yesterday's Isha and today's Fajr)
    totalSpan = Math.max(1, DAY_SECONDS - prevEntry.seconds + nextEntry.seconds);
    elapsed = Math.max(0, DAY_SECONDS - prevEntry.seconds + nowSeconds);
  } else {
    totalSpan = Math.max(1, nextEntry.seconds - prevEntry.seconds);
    elapsed = Math.max(0, nowSeconds - prevEntry.seconds);
  }

  return {
    currentPeriodId,
    nextPrayerId: nextEntry.id,
    nextPrayerTime: nextEntry.time,
    isTomorrowFajr: false,
    remainingSeconds: Math.max(0, nextEntry.seconds - nowSeconds),
    progressPercent: Math.min(100, Math.max(0, Math.round((elapsed / totalSpan) * 100))),
    passedIds,
  };
}

/**
 * Formats remaining seconds into a crisp tabular countdown like "02h 14m 09s".
 */
export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export function loadPrayerSettings(): PrayerSettings {
  if (typeof window === 'undefined' || !window.localStorage) return DEFAULT_PRAYER_SETTINGS;
  try {
    const raw = window.localStorage.getItem(PRAYER_SETTINGS_KEY);
    if (!raw) return DEFAULT_PRAYER_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PrayerSettings>;
    const validMethod = PRAYER_CALCULATION_METHODS.some((m) => m.id === parsed.methodId)
      ? (parsed.methodId as number)
      : DEFAULT_PRAYER_SETTINGS.methodId;
    const validSchool: AsrSchool = parsed.school === 1 ? 1 : 0;
    const validFormat: TimeFormat = parsed.timeFormat === '24h' ? '24h' : '12h';
    return {
      methodId: validMethod,
      school: validSchool,
      timeFormat: validFormat,
    };
  } catch {
    return DEFAULT_PRAYER_SETTINGS;
  }
}

export function savePrayerSettings(settings: PrayerSettings): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(PRAYER_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function buildPrayerCacheKey(
  lat: number,
  lng: number,
  dateParam: string,
  methodId: number,
  school: AsrSchool
): string {
  return `${lat.toFixed(2)}:${lng.toFixed(2)}:${dateParam}:${methodId}:${school}`;
}

export function loadCachedPrayerTimes(cacheKey: string): PrayerTimesData | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(PRAYER_CACHE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, PrayerTimesData>;
    return map[cacheKey] ?? null;
  } catch {
    return null;
  }
}

export function saveCachedPrayerTimes(cacheKey: string, data: PrayerTimesData): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(PRAYER_CACHE_KEY);
    const map: Record<string, PrayerTimesData> = raw ? JSON.parse(raw) : {};
    const keys = Object.keys(map);
    // Keep at most 16 recent cached days/locations
    if (keys.length >= 16) {
      keys
        .sort((a, b) => (map[a]?.fetchedAt ?? 0) - (map[b]?.fetchedAt ?? 0))
        .slice(0, keys.length - 15)
        .forEach((k) => delete map[k]);
    }
    map[cacheKey] = data;
    window.localStorage.setItem(PRAYER_CACHE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}
