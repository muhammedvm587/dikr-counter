import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AppSettings,
  AppState,
  DailyRecord,
  DEFAULT_SETTINGS,
  DhikrItem,
  RecognitionMode,
  SoundFeedbackType,
  ThemeMode,
} from '../types';

// Blueprint-synchronized validation constants (mirrors firebase-blueprint.json & firestore.rules)
const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const LANG_REGEX = /^[a-zA-Z0-9-]+$/;

export function sanitizeDocId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  if (cleaned.length >= 1 && ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now()}`;
}

export function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function clampFloat(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

export function sanitizeAliases(aliases: string[]): string[] {
  return aliases
    .map((a) => a.trim().slice(0, 120))
    .filter(Boolean)
    .slice(0, 20);
}

function sanitizeTheme(theme: string): ThemeMode {
  return theme === 'dark' || theme === 'oled' ? theme : 'light';
}

function sanitizeMode(mode: string): RecognitionMode {
  return mode === 'voice' || mode === 'sound' ? mode : 'manual';
}

function sanitizeSoundFeedback(sf: string): SoundFeedbackType {
  return sf === 'off' || sf === 'chime' ? sf : 'bead';
}

function sanitizeSpeechLang(lang: string): string {
  const clean = (lang || 'en-US').trim().slice(0, 16);
  return clean.length >= 2 && LANG_REGEX.test(clean) ? clean : 'en-US';
}

function sanitizeReminderTime(val: unknown): string {
  const s = typeof val === 'string' ? val.trim() : '';
  return /^(|[0-2][0-9]:[0-5][0-9])$/.test(s) ? s : '';
}

export interface CloudProfileData {
  activeDhikrId: string;
  lifetimeCount: number;
  lifetimeWords: number;
  settings: AppSettings;
}

/**
 * Ensures /users/{uid} exists before any subcollection reads or writes (Master Gate).
 * If this is the user's first sign-in, seeds Firestore with their current local Dhikrs and history.
 */
export async function ensureUserProfileAndSeed(
  uid: string,
  localState: AppState
): Promise<void> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let existsAlready = false;
  try {
    const snap = await getDoc(userRef);
    existsAlready = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (existsAlready) return;

  const safeActiveId = sanitizeDocId(localState.activeDhikrId || localState.dhikrs[0]?.id || 'preset-subhanallah', 'dhikr');

  try {
    await setDoc(userRef, {
      uid,
      activeDhikrId: safeActiveId,
      lifetimeCount: clampInt(localState.lifetimeCount, 0, 1000000000),
      lifetimeWords: clampInt(localState.lifetimeWords, 0, 1000000000),
      theme: sanitizeTheme(localState.settings.theme),
      mode: sanitizeMode(localState.settings.mode),
      speechLang: sanitizeSpeechLang(localState.settings.speechLang),
      soundFeedback: sanitizeSoundFeedback(localState.settings.soundFeedback),
      hapticsEnabled: Boolean(localState.settings.hapticsEnabled),
      wakeLockEnabled: Boolean(localState.settings.wakeLockEnabled),
      audioSensitivity: clampFloat(localState.settings.audio.sensitivity, 0, 100),
      audioCooldownMs: clampInt(localState.settings.audio.cooldownMs, 300, 2500),
      audioNoiseFloorRms: clampFloat(localState.settings.audio.noiseFloorRms, 0, 1),
      audioIsCalibrated: Boolean(localState.settings.audio.isCalibrated),
      notificationsEnabled: Boolean(localState.settings.notifications.browserEnabled),
      morningReminder: sanitizeReminderTime(localState.settings.notifications.morningReminder),
      eveningReminder: sanitizeReminderTime(localState.settings.notifications.eveningReminder),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  // Seed user's Dhikrs and Daily History after parent profile exists
  const batch = writeBatch(db);
  localState.dhikrs.forEach((d, idx) => {
    const safeId = sanitizeDocId(d.id, `dhikr-${idx}`);
    const dRef = doc(db, 'users', uid, 'dhikrs', safeId);
    batch.set(dRef, {
      ownerId: uid,
      title: (d.title.trim() || 'Dhikr').slice(0, 120),
      arabic: (d.arabic || '').trim().slice(0, 300),
      meaning: (d.meaning || '').trim().slice(0, 300),
      aliases: sanitizeAliases(d.aliases),
      target: d.target === null ? null : clampInt(d.target, 1, 1000000),
      count: clampInt(d.count, 0, 10000000),
      totalCompleted: clampInt(d.totalCompleted, 0, 100000000),
      sortOrder: clampInt(idx, 0, 10000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  Object.values(localState.dailyHistory).forEach((rec) => {
    if (!DATE_REGEX.test(rec.date)) return;
    const hRef = doc(db, 'users', uid, 'dailyHistory', rec.date);
    batch.set(hRef, {
      ownerId: uid,
      date: rec.date,
      count: clampInt(rec.count, 0, 10000000),
      words: clampInt(rec.words, 0, 50000000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/dhikrs`);
  }
}

/**
 * Attaches real-time Firestore snapshots for the authenticated user's profile, dhikrs, and daily history.
 */
export function subscribeUserWorkspace(
  uid: string,
  callbacks: {
    onProfile: (profile: CloudProfileData) => void;
    onDhikrs: (dhikrs: DhikrItem[]) => void;
    onHistory: (history: Record<string, DailyRecord>) => void;
    onSyncError: (err: Error) => void;
  }
): () => void {
  const userPath = `users/${uid}`;
  const dhikrsPath = `users/${uid}/dhikrs`;
  const historyPath = `users/${uid}/dailyHistory`;

  const unsubProfile = onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      callbacks.onProfile({
        activeDhikrId: String(d.activeDhikrId || ''),
        lifetimeCount: typeof d.lifetimeCount === 'number' ? d.lifetimeCount : 0,
        lifetimeWords: typeof d.lifetimeWords === 'number' ? d.lifetimeWords : 0,
        settings: {
          theme: sanitizeTheme(String(d.theme || DEFAULT_SETTINGS.theme)),
          mode: sanitizeMode(String(d.mode || DEFAULT_SETTINGS.mode)),
          speechLang: sanitizeSpeechLang(String(d.speechLang || DEFAULT_SETTINGS.speechLang)),
          voiceMatchAll: DEFAULT_SETTINGS.voiceMatchAll,
          autoReciteLang: DEFAULT_SETTINGS.autoReciteLang,
          autoReciteRate: DEFAULT_SETTINGS.autoReciteRate,
          autoRecitePauseMs: DEFAULT_SETTINGS.autoRecitePauseMs,
          soundFeedback: sanitizeSoundFeedback(String(d.soundFeedback || DEFAULT_SETTINGS.soundFeedback)),
          hapticsEnabled:
            typeof d.hapticsEnabled === 'boolean' ? d.hapticsEnabled : DEFAULT_SETTINGS.hapticsEnabled,
          wakeLockEnabled:
            typeof d.wakeLockEnabled === 'boolean' ? d.wakeLockEnabled : DEFAULT_SETTINGS.wakeLockEnabled,
          quranArabicOnly: DEFAULT_SETTINGS.quranArabicOnly,
          audio: {
            sensitivity:
              typeof d.audioSensitivity === 'number'
                ? d.audioSensitivity
                : DEFAULT_SETTINGS.audio.sensitivity,
            cooldownMs:
              typeof d.audioCooldownMs === 'number'
                ? d.audioCooldownMs
                : DEFAULT_SETTINGS.audio.cooldownMs,
            noiseFloorRms:
              typeof d.audioNoiseFloorRms === 'number'
                ? d.audioNoiseFloorRms
                : DEFAULT_SETTINGS.audio.noiseFloorRms,
            isCalibrated:
              typeof d.audioIsCalibrated === 'boolean'
                ? d.audioIsCalibrated
                : DEFAULT_SETTINGS.audio.isCalibrated,
          },
          notifications: {
            ...DEFAULT_SETTINGS.notifications,
            browserEnabled:
              typeof d.notificationsEnabled === 'boolean'
                ? d.notificationsEnabled
                : DEFAULT_SETTINGS.notifications.browserEnabled,
            morningReminder:
              typeof d.morningReminder === 'string'
                ? sanitizeReminderTime(d.morningReminder)
                : DEFAULT_SETTINGS.notifications.morningReminder,
            eveningReminder:
              typeof d.eveningReminder === 'string'
                ? sanitizeReminderTime(d.eveningReminder)
                : DEFAULT_SETTINGS.notifications.eveningReminder,
          },
        },
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, userPath);
      } catch (wrapped) {
        callbacks.onSyncError(wrapped as Error);
      }
    }
  );

  // Pillar 8 Query Enforcer: explicitly filter by ownerId == uid
  const dhikrsQuery = query(collection(db, 'users', uid, 'dhikrs'), where('ownerId', '==', uid));
  const unsubDhikrs = onSnapshot(
    dhikrsQuery,
    (snapshot) => {
      const items = snapshot.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            title: String(d.title || 'Dhikr'),
            arabic: String(d.arabic || ''),
            meaning: String(d.meaning || ''),
            aliases: Array.isArray(d.aliases) ? d.aliases.map(String) : [],
            target: typeof d.target === 'number' ? d.target : null,
            count: typeof d.count === 'number' ? d.count : 0,
            totalCompleted: typeof d.totalCompleted === 'number' ? d.totalCompleted : 0,
            sortOrder: typeof d.sortOrder === 'number' ? d.sortOrder : 0,
          };
        })
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(({ sortOrder: _sortOrder, ...item }) => item);
      callbacks.onDhikrs(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, dhikrsPath);
      } catch (wrapped) {
        callbacks.onSyncError(wrapped as Error);
      }
    }
  );

  const historyQuery = query(
    collection(db, 'users', uid, 'dailyHistory'),
    where('ownerId', '==', uid)
  );
  const unsubHistory = onSnapshot(
    historyQuery,
    (snapshot) => {
      const map: Record<string, DailyRecord> = {};
      snapshot.docs.forEach((docSnap) => {
        const d = docSnap.data();
        const dateKey = String(d.date || docSnap.id);
        map[dateKey] = {
          date: dateKey,
          count: typeof d.count === 'number' ? d.count : 0,
          words: typeof d.words === 'number' ? d.words : 0,
          byDhikr: {},
        };
      });
      callbacks.onHistory(map);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, historyPath);
      } catch (wrapped) {
        callbacks.onSyncError(wrapped as Error);
      }
    }
  );

  return () => {
    unsubProfile();
    unsubDhikrs();
    unsubHistory();
  };
}

export async function syncIncrementToFirestore(params: {
  uid: string;
  dhikrId: string;
  newDhikrCount: number;
  newDhikrTotalCompleted: number;
  newLifetimeCount: number;
  newLifetimeWords: number;
  todayKey: string;
  newTodayCount: number;
  newTodayWords: number;
  hadTodayDoc: boolean;
}): Promise<void> {
  const {
    uid,
    dhikrId,
    newDhikrCount,
    newDhikrTotalCompleted,
    newLifetimeCount,
    newLifetimeWords,
    todayKey,
    newTodayCount,
    newTodayWords,
    hadTodayDoc,
  } = params;

  const safeDhikrId = sanitizeDocId(dhikrId, 'dhikr');
  const userRef = doc(db, 'users', uid);
  const dhikrRef = doc(db, 'users', uid, 'dhikrs', safeDhikrId);
  const dayRef = doc(db, 'users', uid, 'dailyHistory', todayKey);

  // Check if today's doc exists if unsure so we obey createdAt == request.time vs immutable createdAt
  let dayExists = hadTodayDoc;
  if (!dayExists && DATE_REGEX.test(todayKey)) {
    try {
      const snap = await getDoc(dayRef);
      dayExists = snap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${uid}/dailyHistory/${todayKey}`);
    }
  }

  const batch = writeBatch(db);
  batch.update(userRef, {
    lifetimeCount: clampInt(newLifetimeCount, 0, 1000000000),
    lifetimeWords: clampInt(newLifetimeWords, 0, 1000000000),
    updatedAt: serverTimestamp(),
  });

  batch.update(dhikrRef, {
    count: clampInt(newDhikrCount, 0, 10000000),
    totalCompleted: clampInt(newDhikrTotalCompleted, 0, 100000000),
    updatedAt: serverTimestamp(),
  });

  if (DATE_REGEX.test(todayKey)) {
    if (dayExists) {
      batch.update(dayRef, {
        count: clampInt(newTodayCount, 0, 10000000),
        words: clampInt(newTodayWords, 0, 50000000),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(dayRef, {
        ownerId: uid,
        date: todayKey,
        count: clampInt(newTodayCount, 0, 10000000),
        words: clampInt(newTodayWords, 0, 50000000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/dhikrs/${safeDhikrId}`);
  }
}

export async function syncResetDhikrCount(uid: string, dhikrId: string): Promise<void> {
  const safeId = sanitizeDocId(dhikrId, 'dhikr');
  const path = `users/${uid}/dhikrs/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'dhikrs', safeId), {
      count: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncActiveDhikrId(uid: string, activeDhikrId: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      activeDhikrId: sanitizeDocId(activeDhikrId, 'dhikr'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncSettingsToFirestore(uid: string, settings: AppSettings): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      theme: sanitizeTheme(settings.theme),
      mode: sanitizeMode(settings.mode),
      speechLang: sanitizeSpeechLang(settings.speechLang),
      soundFeedback: sanitizeSoundFeedback(settings.soundFeedback),
      hapticsEnabled: Boolean(settings.hapticsEnabled),
      wakeLockEnabled: Boolean(settings.wakeLockEnabled),
      audioSensitivity: clampFloat(settings.audio.sensitivity, 0, 100),
      audioCooldownMs: clampInt(settings.audio.cooldownMs, 300, 2500),
      audioNoiseFloorRms: clampFloat(settings.audio.noiseFloorRms, 0, 1),
      audioIsCalibrated: Boolean(settings.audio.isCalibrated),
      notificationsEnabled: Boolean(settings.notifications?.browserEnabled),
      morningReminder: sanitizeReminderTime(settings.notifications?.morningReminder),
      eveningReminder: sanitizeReminderTime(settings.notifications?.eveningReminder),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncCreateDhikr(
  uid: string,
  dhikr: DhikrItem,
  sortOrder: number
): Promise<void> {
  const safeId = sanitizeDocId(dhikr.id, 'custom');
  const path = `users/${uid}/dhikrs/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'dhikrs', safeId), {
      ownerId: uid,
      title: (dhikr.title.trim() || 'Dhikr').slice(0, 120),
      arabic: (dhikr.arabic || '').trim().slice(0, 300),
      meaning: (dhikr.meaning || '').trim().slice(0, 300),
      aliases: sanitizeAliases(dhikr.aliases),
      target: dhikr.target === null ? null : clampInt(dhikr.target, 1, 1000000),
      count: clampInt(dhikr.count, 0, 10000000),
      totalCompleted: clampInt(dhikr.totalCompleted, 0, 100000000),
      sortOrder: clampInt(sortOrder, 0, 10000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function syncEditDhikr(uid: string, dhikr: DhikrItem): Promise<void> {
  const safeId = sanitizeDocId(dhikr.id, 'custom');
  const path = `users/${uid}/dhikrs/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'dhikrs', safeId), {
      title: (dhikr.title.trim() || 'Dhikr').slice(0, 120),
      arabic: (dhikr.arabic || '').trim().slice(0, 300),
      meaning: (dhikr.meaning || '').trim().slice(0, 300),
      aliases: sanitizeAliases(dhikr.aliases),
      target: dhikr.target === null ? null : clampInt(dhikr.target, 1, 1000000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncDeleteDhikr(
  uid: string,
  dhikrId: string,
  nextActiveDhikrId: string
): Promise<void> {
  const safeId = sanitizeDocId(dhikrId, 'dhikr');
  const path = `users/${uid}/dhikrs/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'dhikrs', safeId));
    await updateDoc(doc(db, 'users', uid), {
      activeDhikrId: sanitizeDocId(nextActiveDhikrId, 'dhikr'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncReorderDhikrs(uid: string, dhikrs: DhikrItem[]): Promise<void> {
  const batch = writeBatch(db);
  dhikrs.forEach((d, idx) => {
    const safeId = sanitizeDocId(d.id, `dhikr-${idx}`);
    batch.update(doc(db, 'users', uid, 'dhikrs', safeId), {
      sortOrder: clampInt(idx, 0, 10000),
      updatedAt: serverTimestamp(),
    });
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/dhikrs`);
  }
}

export async function syncResetAllCounters(uid: string, dhikrs: DhikrItem[]): Promise<void> {
  const batch = writeBatch(db);
  dhikrs.forEach((d) => {
    const safeId = sanitizeDocId(d.id, 'dhikr');
    batch.update(doc(db, 'users', uid, 'dhikrs', safeId), {
      count: 0,
      updatedAt: serverTimestamp(),
    });
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/dhikrs`);
  }
}

export async function syncRestorePresets(
  uid: string,
  existingDhikrs: DhikrItem[],
  presets: DhikrItem[]
): Promise<void> {
  const batch = writeBatch(db);
  const existingIds = new Set(existingDhikrs.map((d) => d.id));
  const presetIds = new Set(presets.map((p) => p.id));

  existingDhikrs.forEach((d) => {
    if (!presetIds.has(d.id)) {
      batch.delete(doc(db, 'users', uid, 'dhikrs', sanitizeDocId(d.id, 'dhikr')));
    }
  });

  presets.forEach((p, idx) => {
    const safeId = sanitizeDocId(p.id, `preset-${idx}`);
    const ref = doc(db, 'users', uid, 'dhikrs', safeId);
    if (existingIds.has(p.id)) {
      batch.update(ref, {
        title: p.title.slice(0, 120),
        arabic: p.arabic.slice(0, 300),
        meaning: p.meaning.slice(0, 300),
        aliases: sanitizeAliases(p.aliases),
        target: p.target,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(ref, {
        ownerId: uid,
        title: p.title.slice(0, 120),
        arabic: p.arabic.slice(0, 300),
        meaning: p.meaning.slice(0, 300),
        aliases: sanitizeAliases(p.aliases),
        target: p.target,
        count: 0,
        totalCompleted: 0,
        sortOrder: idx,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  });

  batch.update(doc(db, 'users', uid), {
    activeDhikrId: presets[0].id,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/dhikrs`);
  }
}
