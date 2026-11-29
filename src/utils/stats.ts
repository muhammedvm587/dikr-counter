import {
  AppState,
  DailyRecord,
  DEFAULT_DHIKRS,
  DEFAULT_SETTINGS,
  DhikrItem,
} from '../types';

export const STORAGE_KEY = 'sakinah_tasbih_v1';

/**
 * Formats a Date into local YYYY-MM-DD key.
 */
export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Shifts a YYYY-MM-DD local date string by deltaDays.
 */
export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return toLocalDateKey(dt);
}

/**
 * Calculates the user's current consecutive daily streak.
 * Counts today if active, or continues seamlessly from yesterday if today hasn't started yet.
 */
export function calculateDailyStreak(
  dailyHistory: Record<string, DailyRecord>,
  todayKey: string = toLocalDateKey()
): number {
  const todayCount = dailyHistory[todayKey]?.count ?? 0;
  let cursor = todayCount > 0 ? todayKey : shiftDateKey(todayKey, -1);

  if ((dailyHistory[cursor]?.count ?? 0) <= 0) {
    return 0;
  }

  let streak = 0;
  while ((dailyHistory[cursor]?.count ?? 0) > 0) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
    if (streak > 3650) break; // safety cap
  }
  return streak;
}

export interface DayChartBar {
  dateKey: string;
  dayShort: string; // Mon, Tue, ...
  dayNum: string; // 28
  count: number;
  words: number;
  isToday: boolean;
  heightPct: number; // 0..100
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Builds the trailing 7-day bar chart series ending on todayKey.
 */
export function getLast7DaysSeries(
  dailyHistory: Record<string, DailyRecord>,
  todayKey: string = toLocalDateKey()
): DayChartBar[] {
  const rawDays: Array<{ dateKey: string; count: number; words: number }> = [];
  for (let offset = -6; offset <= 0; offset++) {
    const key = shiftDateKey(todayKey, offset);
    const rec = dailyHistory[key];
    rawDays.push({
      dateKey: key,
      count: rec?.count ?? 0,
      words: rec?.words ?? 0,
    });
  }

  const maxCount = Math.max(...rawDays.map((d) => d.count), 1);

  return rawDays.map((d) => {
    const [y, m, day] = d.dateKey.split('-').map(Number);
    const dt = new Date(y, m - 1, day);
    return {
      dateKey: d.dateKey,
      dayShort: WEEKDAYS[dt.getDay()],
      dayNum: String(day),
      count: d.count,
      words: d.words,
      isToday: d.dateKey === todayKey,
      heightPct: d.count === 0 ? 0 : Math.max(8, Math.round((d.count / maxCount) * 100)),
    };
  });
}

/**
 * Immutably records a dhikr increment into daily history.
 */
export function recordDailyIncrement(
  dailyHistory: Record<string, DailyRecord>,
  dhikrId: string,
  deltaCount: number,
  deltaWords: number,
  todayKey: string = toLocalDateKey()
): Record<string, DailyRecord> {
  if (deltaCount <= 0 && deltaWords <= 0) return dailyHistory;
  const existing = dailyHistory[todayKey] ?? {
    date: todayKey,
    count: 0,
    words: 0,
    byDhikr: {},
  };

  return {
    ...dailyHistory,
    [todayKey]: {
      date: todayKey,
      count: existing.count + Math.max(0, deltaCount),
      words: existing.words + Math.max(0, deltaWords),
      byDhikr: {
        ...existing.byDhikr,
        [dhikrId]: (existing.byDhikr[dhikrId] ?? 0) + Math.max(0, deltaCount),
      },
    },
  };
}

/**
 * Immutably decrements a dhikr count in today's daily history when the user taps Undo.
 */
export function recordDailyDecrement(
  dailyHistory: Record<string, DailyRecord>,
  dhikrId: string,
  deltaCount = 1,
  deltaWords = 1,
  todayKey: string = toLocalDateKey()
): Record<string, DailyRecord> {
  const existing = dailyHistory[todayKey];
  if (!existing || deltaCount <= 0) return dailyHistory;

  const prevDhikrCount = existing.byDhikr[dhikrId] ?? 0;
  const nextDhikrCount = Math.max(0, prevDhikrCount - deltaCount);
  const nextByDhikr = { ...existing.byDhikr };
  if (nextDhikrCount > 0) {
    nextByDhikr[dhikrId] = nextDhikrCount;
  } else {
    delete nextByDhikr[dhikrId];
  }

  return {
    ...dailyHistory,
    [todayKey]: {
      ...existing,
      count: Math.max(0, existing.count - deltaCount),
      words: Math.max(0, existing.words - Math.max(0, deltaWords)),
      byDhikr: nextByDhikr,
    },
  };
}

export interface MostActiveDhikrSnapshot {
  dhikr: DhikrItem;
  todayCountForDhikr: number;
  reason: 'today' | 'session' | 'lifetime' | 'active';
}

/**
 * Resolves the user's current most-active Dhikr:
 * 1. Highest count recorded today in dailyHistory[todayKey].byDhikr
 * 2. Highest active session count > 0
 * 3. Highest lifetime totalCompleted > 0
 * 4. Fallback to activeDhikrId (or first Dhikr)
 */
export function findMostActiveDhikr(
  dhikrs: DhikrItem[],
  dailyHistory: Record<string, DailyRecord>,
  todayKey: string,
  fallbackActiveId: string
): MostActiveDhikrSnapshot {
  const byId = new Map(dhikrs.map((d) => [d.id, d]));
  const todayByDhikr = dailyHistory[todayKey]?.byDhikr ?? {};

  // 1. Most active today
  let topTodayItem: DhikrItem | null = null;
  let topTodayCount = 0;
  for (const [id, cnt] of Object.entries(todayByDhikr)) {
    const item = byId.get(id);
    if (item && cnt > topTodayCount) {
      topTodayCount = cnt;
      topTodayItem = item;
    }
  }
  if (topTodayItem && topTodayCount > 0) {
    return {
      dhikr: topTodayItem,
      todayCountForDhikr: topTodayCount,
      reason: 'today',
    };
  }

  // 2. Highest active session count
  let topSessionItem: DhikrItem | null = null;
  for (const item of dhikrs) {
    if (item.count > 0 && (!topSessionItem || item.count > topSessionItem.count)) {
      topSessionItem = item;
    }
  }
  if (topSessionItem) {
    return {
      dhikr: topSessionItem,
      todayCountForDhikr: todayByDhikr[topSessionItem.id] ?? 0,
      reason: 'session',
    };
  }

  // 3. Highest lifetime totalCompleted
  let topLifetimeItem: DhikrItem | null = null;
  for (const item of dhikrs) {
    if (
      item.totalCompleted > 0 &&
      (!topLifetimeItem || item.totalCompleted > topLifetimeItem.totalCompleted)
    ) {
      topLifetimeItem = item;
    }
  }
  if (topLifetimeItem) {
    return {
      dhikr: topLifetimeItem,
      todayCountForDhikr: todayByDhikr[topLifetimeItem.id] ?? 0,
      reason: 'lifetime',
    };
  }

  // 4. Fallback to active Dhikr
  const fallback = byId.get(fallbackActiveId) ?? dhikrs[0] ?? DEFAULT_DHIKRS[0];
  return {
    dhikr: fallback,
    todayCountForDhikr: todayByDhikr[fallback.id] ?? 0,
    reason: 'active',
  };
}

/**
 * Moves an item in an array from fromIndex to toIndex immutably.
 */
export function reorderList<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return list;
  }
  const copy = [...list];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export const PRESET_CATALOG_KEY = 'sakinah_preset_catalog_v';
export const PRESET_CATALOG_VERSION = 'awrad-manaqib-v3';

/**
 * Non-destructively appends any newly added built-in preset Dhikrs
 * without touching existing user counts, edits, order, or custom Dhikrs.
 */
export function mergeMissingDefaultDhikrs(existing: DhikrItem[]): DhikrItem[] {
  const existingIds = new Set(existing.map((d) => d.id));
  const additions = DEFAULT_DHIKRS.filter((preset) => !existingIds.has(preset.id)).map((d) => ({
    ...d,
    aliases: [...d.aliases],
  }));
  if (additions.length === 0) return existing;
  return [...existing, ...additions];
}

export function createInitialAppState(): AppState {
  return {
    dhikrs: DEFAULT_DHIKRS.map((d) => ({ ...d, aliases: [...d.aliases] })),
    activeDhikrId: DEFAULT_DHIKRS[0].id,
    dailyHistory: {},
    lifetimeCount: 0,
    lifetimeWords: 0,
    notifications: [],
    settings: {
      ...DEFAULT_SETTINGS,
      audio: { ...DEFAULT_SETTINGS.audio },
      notifications: { ...DEFAULT_SETTINGS.notifications },
    },
  };
}

export function loadAppState(): AppState {
  const fallback = createInitialAppState();
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(PRESET_CATALOG_KEY, PRESET_CATALOG_VERSION);
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    let dhikrs: DhikrItem[] =
      Array.isArray(parsed.dhikrs) && parsed.dhikrs.length > 0
        ? parsed.dhikrs.map((d) => ({
            id: String(d.id || `dhikr-${Date.now()}`),
            title: String(d.title || 'Dhikr'),
            arabic: String(d.arabic || ''),
            meaning: String(d.meaning || ''),
            aliases: Array.isArray(d.aliases) ? d.aliases.map(String) : [],
            target: typeof d.target === 'number' && d.target > 0 ? Math.floor(d.target) : null,
            count: typeof d.count === 'number' && d.count >= 0 ? Math.floor(d.count) : 0,
            totalCompleted:
              typeof d.totalCompleted === 'number' && d.totalCompleted >= 0
                ? Math.floor(d.totalCompleted)
                : 0,
          }))
        : fallback.dhikrs;

    // One-time non-destructive migration to append newly added Awrad & Salawat presets
    if (window.localStorage.getItem(PRESET_CATALOG_KEY) !== PRESET_CATALOG_VERSION) {
      dhikrs = mergeMissingDefaultDhikrs(dhikrs);
      window.localStorage.setItem(PRESET_CATALOG_KEY, PRESET_CATALOG_VERSION);
    }

    const activeDhikrId = dhikrs.some((d) => d.id === parsed.activeDhikrId)
      ? String(parsed.activeDhikrId)
      : dhikrs[0].id;

    return {
      dhikrs,
      activeDhikrId,
      dailyHistory:
        parsed.dailyHistory && typeof parsed.dailyHistory === 'object'
          ? parsed.dailyHistory
          : {},
      lifetimeCount:
        typeof parsed.lifetimeCount === 'number' && parsed.lifetimeCount >= 0
          ? parsed.lifetimeCount
          : 0,
      lifetimeWords:
        typeof parsed.lifetimeWords === 'number' && parsed.lifetimeWords >= 0
          ? parsed.lifetimeWords
          : 0,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications.slice(0, 50)
        : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
        audio: {
          ...DEFAULT_SETTINGS.audio,
          ...(parsed.settings?.audio ?? {}),
        },
        notifications: {
          ...DEFAULT_SETTINGS.notifications,
          ...(parsed.settings?.notifications ?? {}),
        },
      },
    };
  } catch {
    return fallback;
  }
}

export function saveAppState(state: AppState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota exceptions gracefully
  }
}
