import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  CircleDot,
  Clock,
  Cloud,
  Compass,
  Home,
  LogIn,
  MessageCircle,
  Moon,
  Settings,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import { CounterView } from './components/CounterView';
import { DhikrManagerView } from './components/DhikrManagerView';
import { GoalCompletionSheet } from './components/GoalCompletionSheet';
import { HistoryStatsView } from './components/HistoryStatsView';
import { HomeView } from './components/HomeView';
import { IslamicAssistantDrawer } from './components/IslamicAssistantDrawer';
import { IslamicChatView } from './components/IslamicChatView';
import { LibrarySectionTab, LibraryView } from './components/LibraryView';
import { NotificationsSheet } from './components/NotificationsSheet';
import { OfflineBanner, PWAInstallButton } from './components/PWAInstallButton';
import { PrayerTimesView } from './components/PrayerTimesView';
import { QiblaView } from './components/QiblaView';
import { RecitationMiniBar } from './components/RecitationMiniBar';
import { SettingsView } from './components/SettingsView';
import { SilentDimOverlay } from './components/SilentDimOverlay';
import { TargetPickerSheet } from './components/TargetPickerSheet';
import { useAutoReciter } from './hooks/useAutoReciter';
import { useFirebaseAuth } from './hooks/useFirebaseAuth';
import { useIslamicAssistant } from './hooks/useIslamicAssistant';
import { useRecitationPlayer } from './hooks/useRecitationPlayer';
import { useRecognitionEngine } from './hooks/useRecognitionEngine';
import { useWakeLock } from './hooks/useWakeLock';
import {
  ensureUserProfileAndSeed,
  sanitizeDocId,
  subscribeUserWorkspace,
  syncActiveDhikrId,
  syncCreateDhikr,
  syncDeleteDhikr,
  syncEditDhikr,
  syncIncrementToFirestore,
  syncReorderDhikrs,
  syncResetAllCounters,
  syncResetDhikrCount,
  syncRestorePresets,
  syncSettingsToFirestore,
} from './services/firestoreSync';
import {
  ActiveTab,
  AppNotification,
  AppSettings,
  AppState,
  DEFAULT_DHIKRS,
  DhikrItem,
  NotificationCategory,
  RecognitionMode,
  ThemeMode,
} from './types';
import {
  BookmarkItem,
  isBookmarked,
  loadBookmarks,
  makeBookmarkId,
  saveBookmarks,
  toggleBookmarkItem,
} from './utils/bookmarks';
import { playFeedbackSound, triggerHaptic } from './utils/feedback';
import {
  createNotificationEntry,
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
  sendBrowserNotification,
} from './utils/notifications';
import { CalibrationRecommendation } from './utils/soundDetector';
import {
  calculateDailyStreak,
  loadAppState,
  recordDailyDecrement,
  recordDailyIncrement,
  reorderList,
  saveAppState,
  toLocalDateKey,
} from './utils/stats';

const LIFETIME_MILESTONES = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
const REMINDER_FIRED_KEY = 'sakinah_reminder_fired_v1';

const THEME_META_COLORS: Record<ThemeMode, string> = {
  light: '#FDFBF7',
  dark: '#0A1412',
  oled: '#000000',
};

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const stateRef = useRef(state);
  stateRef.current = state;

  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => loadBookmarks());
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [libraryTab, setLibraryTab] = useState<LibrarySectionTab>('quran');
  const [lastTapAt, setLastTapAt] = useState(0);
  const [celebrateAt, setCelebrateAt] = useState(0);
  const [goalSheetOpen, setGoalSheetOpen] = useState(false);
  const [targetPickerOpen, setTargetPickerOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [silentOverlayOpen, setSilentOverlayOpen] = useState(false);
  const [assistantDrawerOpen, setAssistantDrawerOpen] = useState(false);
  const [autoOpenNewToken, setAutoOpenNewToken] = useState(0);
  const [activeToast, setActiveToast] = useState<AppNotification | null>(null);
  const [browserNotifPermission, setBrowserNotifPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => getBrowserNotificationPermission());
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'local' | 'syncing' | 'synced' | 'error'>('local');
  const [fatalSyncError, setFatalSyncError] = useState<Error | null>(null);

  const goalSheetTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastSyncNotifiedUidRef = useRef<string | null>(null);

  const {
    user,
    authReady,
    isSigningIn,
    authError,
    signInWithGoogle,
    signOutUser,
  } = useFirebaseAuth();

  // Persist to localStorage automatically on every change
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    saveBookmarks(bookmarks);
  }, [bookmarks]);

  // Apply Light / Dark / OLED Pure Black theme cleanly to <html> and meta theme-color
  useEffect(() => {
    const theme = state.settings.theme;
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.classList.toggle('dark', theme !== 'light');

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', THEME_META_COLORS[theme]);
    }
  }, [state.settings.theme]);

  useEffect(() => {
    return () => {
      if (goalSheetTimerRef.current) window.clearTimeout(goalSheetTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const pushNotification = useCallback(
    (category: NotificationCategory, title: string, body: string, force = false) => {
      const notifSettings = stateRef.current.settings.notifications;
      if (!force) {
        if (category === 'goal' && !notifSettings.goalAlerts) return;
        if (category === 'streak' && !notifSettings.streakAlerts) return;
        if ((category === 'dhikr' || category === 'sync') && !notifSettings.dataSyncAlerts) return;
      }

      const entry = createNotificationEntry(category, title, body);
      setState((prev) => ({
        ...prev,
        notifications: [entry, ...prev.notifications].slice(0, 60),
      }));

      setActiveToast(entry);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setActiveToast((curr) => (curr?.id === entry.id ? null : curr));
      }, 3600);

      sendBrowserNotification(title, body, notifSettings.browserEnabled);
    },
    []
  );

  // Scheduled Morning & Evening Adhkar Reminder Checker (runs every 30s)
  useEffect(() => {
    const checkReminders = () => {
      const { morningReminder, eveningReminder } = stateRef.current.settings.notifications;
      if (!morningReminder && !eveningReminder) return;

      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      const dateKey = toLocalDateKey(now);

      let fired: Record<string, boolean> = {};
      try {
        fired = JSON.parse(window.localStorage.getItem(REMINDER_FIRED_KEY) || '{}') as Record<
          string,
          boolean
        >;
      } catch {
        fired = {};
      }

      const morningKey = `${dateKey}-morning-${morningReminder}`;
      if (morningReminder && currentHHMM === morningReminder && !fired[morningKey]) {
        fired[morningKey] = true;
        try {
          window.localStorage.setItem(REMINDER_FIRED_KEY, JSON.stringify(fired));
        } catch {
          // ignore
        }
        pushNotification(
          'reminder',
          'Morning Adhkar Reminder',
          'Take a serene moment for your morning Dhikr.',
          true
        );
      }

      const eveningKey = `${dateKey}-evening-${eveningReminder}`;
      if (eveningReminder && currentHHMM === eveningReminder && !fired[eveningKey]) {
        fired[eveningKey] = true;
        try {
          window.localStorage.setItem(REMINDER_FIRED_KEY, JSON.stringify(fired));
        } catch {
          // ignore
        }
        pushNotification(
          'reminder',
          'Evening Adhkar Reminder',
          'Peaceful reminder to recite your evening Dhikr.',
          true
        );
      }
    };

    checkReminders();
    const id = window.setInterval(checkReminders, 30000);
    return () => window.clearInterval(id);
  }, [pushNotification]);

  // Attach Firebase Firestore sync ONLY when auth is ready and user is authenticated & verified
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setCloudSyncStatus('local');
      return;
    }

    let unsub: (() => void) | null = null;
    let cancelled = false;
    setCloudSyncStatus('syncing');

    ensureUserProfileAndSeed(user.uid, stateRef.current)
      .then(() => {
        if (cancelled) return;
        unsub = subscribeUserWorkspace(user.uid, {
          onProfile: (profile) => {
            setCloudSyncStatus('synced');
            if (lastSyncNotifiedUidRef.current !== user.uid) {
              lastSyncNotifiedUidRef.current = user.uid;
              pushNotification(
                'sync',
                'Cloud Sync Active',
                `Connected as ${user.displayName || user.email || 'your account'}. All Dhikrs and progress are backed up.`
              );
            }
            setState((prev) => ({
              ...prev,
              activeDhikrId:
                profile.activeDhikrId && prev.dhikrs.some((d) => d.id === profile.activeDhikrId)
                  ? profile.activeDhikrId
                  : prev.activeDhikrId,
              lifetimeCount: Math.max(prev.lifetimeCount, profile.lifetimeCount),
              lifetimeWords: Math.max(prev.lifetimeWords, profile.lifetimeWords),
              settings: {
                ...profile.settings,
                mode: prev.settings.mode === 'auto' ? 'auto' : profile.settings.mode,
                voiceMatchAll: prev.settings.voiceMatchAll,
                autoReciteLang: prev.settings.autoReciteLang,
                autoReciteRate: prev.settings.autoReciteRate,
                autoRecitePauseMs: prev.settings.autoRecitePauseMs,
                notifications: {
                  ...prev.settings.notifications,
                  browserEnabled: profile.settings.notifications.browserEnabled,
                  morningReminder: profile.settings.notifications.morningReminder,
                  eveningReminder: profile.settings.notifications.eveningReminder,
                },
              },
            }));
          },
          onDhikrs: (cloudDhikrs) => {
            if (cloudDhikrs.length === 0) return;
            setCloudSyncStatus('synced');
            setState((prev) => {
              const validActive = cloudDhikrs.some((d) => d.id === prev.activeDhikrId)
                ? prev.activeDhikrId
                : cloudDhikrs[0].id;
              return {
                ...prev,
                dhikrs: cloudDhikrs,
                activeDhikrId: validActive,
              };
            });
          },
          onHistory: (cloudHistory) => {
            setCloudSyncStatus('synced');
            setState((prev) => ({
              ...prev,
              dailyHistory: {
                ...prev.dailyHistory,
                ...cloudHistory,
              },
            }));
          },
          onSyncError: (err) => {
            setCloudSyncStatus('error');
            if (err.message.includes('Missing or insufficient permissions')) {
              setFatalSyncError(err);
            }
          },
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setCloudSyncStatus('error');
        if (err instanceof Error && err.message.includes('Missing or insufficient permissions')) {
          setFatalSyncError(err);
        }
      });

    return () => {
      cancelled = true;
      if (unsub) unsub();
    };
  }, [authReady, user, pushNotification]);

  if (fatalSyncError) {
    throw fatalSyncError;
  }

  const activeDhikr = useMemo<DhikrItem>(() => {
    return (
      state.dhikrs.find((d) => d.id === state.activeDhikrId) ??
      state.dhikrs[0] ??
      DEFAULT_DHIKRS[0]
    );
  }, [state.dhikrs, state.activeDhikrId]);

  const nextDhikr = useMemo<DhikrItem | null>(() => {
    if (state.dhikrs.length <= 1) return null;
    const idx = state.dhikrs.findIndex((d) => d.id === activeDhikr.id);
    return state.dhikrs[(idx + 1) % state.dhikrs.length] ?? null;
  }, [state.dhikrs, activeDhikr.id]);

  const todayKey = toLocalDateKey();
  const todayCount = state.dailyHistory[todayKey]?.count ?? 0;
  const streakDays = useMemo(
    () => calculateDailyStreak(state.dailyHistory, todayKey),
    [state.dailyHistory, todayKey]
  );

  const cloudUid = authReady && user?.emailVerified ? user.uid : null;

  const applyCountDelta = useCallback(
    (deltaCount: number, deltaWords: number, matchedDhikrId?: string) => {
      const current = stateRef.current;
      const targetId = matchedDhikrId || current.activeDhikrId;
      const targetDhikr =
        current.dhikrs.find((d) => d.id === targetId) ??
        current.dhikrs.find((d) => d.id === current.activeDhikrId) ??
        current.dhikrs[0];
      if (!targetDhikr) return;

      const safeDeltaCount = Math.max(0, deltaCount);
      const safeDeltaWords = Math.max(0, deltaWords);

      if (safeDeltaCount === 0 && safeDeltaWords === 0) return;

      const switchedDhikr = Boolean(
        safeDeltaCount > 0 && matchedDhikrId && targetDhikr.id !== current.activeDhikrId
      );

      const prevCount = targetDhikr.count;
      const nextCount = prevCount + safeDeltaCount;
      const nextTotalCompleted = targetDhikr.totalCompleted + safeDeltaCount;
      const reachedTargetNow =
        safeDeltaCount > 0 &&
        targetDhikr.target !== null &&
        prevCount < targetDhikr.target &&
        nextCount >= targetDhikr.target;

      const localDateKey = toLocalDateKey();
      const prevToday = current.dailyHistory[localDateKey];
      const prevStreak = calculateDailyStreak(current.dailyHistory, localDateKey);
      const nextDailyHistory = recordDailyIncrement(
        current.dailyHistory,
        targetDhikr.id,
        safeDeltaCount,
        safeDeltaWords,
        localDateKey
      );
      const nextStreak = calculateDailyStreak(nextDailyHistory, localDateKey);
      const prevLifetimeCount = current.lifetimeCount;
      const nextLifetimeCount = prevLifetimeCount + safeDeltaCount;
      const nextLifetimeWords = current.lifetimeWords + safeDeltaWords;

      if (safeDeltaCount > 0) {
        const nowTs = Date.now();
        setLastTapAt(nowTs);
        triggerHaptic(reachedTargetNow ? 'complete' : 'tick', current.settings.hapticsEnabled);
        playFeedbackSound(current.settings.soundFeedback, reachedTargetNow);

        if (reachedTargetNow) {
          setSilentOverlayOpen(false);
          setCelebrateAt(nowTs);
          pushNotification(
            'goal',
            `${targetDhikr.title} Cycle Completed`,
            `Reached your target of ${targetDhikr.target?.toLocaleString()} repetitions.`
          );
          if (goalSheetTimerRef.current) window.clearTimeout(goalSheetTimerRef.current);
          goalSheetTimerRef.current = window.setTimeout(() => {
            setGoalSheetOpen(true);
          }, 680);
        }

        // Streak & lifetime milestone notifications
        if (nextStreak > prevStreak && nextStreak >= 1) {
          pushNotification(
            'streak',
            nextStreak === 1 ? 'Daily Streak Started' : `${nextStreak}-Day Dhikr Streak`,
            nextStreak === 1
              ? 'You recorded your first Dhikr today. May it bring serenity.'
              : `MashaAllah — ${nextStreak} consecutive days of remembrance.`
          );
        } else {
          const hitMilestone = LIFETIME_MILESTONES.find(
            (m) => prevLifetimeCount < m && nextLifetimeCount >= m
          );
          if (hitMilestone) {
            pushNotification(
              'streak',
              `${hitMilestone.toLocaleString()} Lifetime Dhikr Milestone`,
              `Your total recorded remembrance has reached ${hitMilestone.toLocaleString()}.`
            );
          }
        }
      }

      const nextState: AppState = {
        ...current,
        activeDhikrId: switchedDhikr ? targetDhikr.id : current.activeDhikrId,
        dhikrs: current.dhikrs.map((d) =>
          d.id === targetDhikr.id
            ? {
                ...d,
                count: nextCount,
                totalCompleted: nextTotalCompleted,
              }
            : d
        ),
        dailyHistory: nextDailyHistory,
        lifetimeCount: nextLifetimeCount,
        lifetimeWords: nextLifetimeWords,
      };
      // Update stateRef immediately so synchronous rapid-fire calls (e.g. multi-Dhikr voice hits) never read stale state
      stateRef.current = nextState;
      setState(nextState);

      if (cloudUid) {
        if (switchedDhikr) {
          syncActiveDhikrId(cloudUid, targetDhikr.id).catch(() => {});
        }
        syncIncrementToFirestore({
          uid: cloudUid,
          dhikrId: targetDhikr.id,
          newDhikrCount: nextCount,
          newDhikrTotalCompleted: nextTotalCompleted,
          newLifetimeCount: nextLifetimeCount,
          newLifetimeWords: nextLifetimeWords,
          todayKey: localDateKey,
          newTodayCount: nextDailyHistory[localDateKey]?.count ?? safeDeltaCount,
          newTodayWords: nextDailyHistory[localDateKey]?.words ?? safeDeltaWords,
          hadTodayDoc: Boolean(prevToday),
        }).catch(() => {});
      }
    },
    [cloudUid, pushNotification]
  );

  const handleManualIncrement = useCallback(() => {
    const wordEstimate = Math.max(1, activeDhikr.title.trim().split(/\s+/).length);
    applyCountDelta(1, wordEstimate);
  }, [activeDhikr.title, applyCountDelta]);

  const handleQuickIncrementDhikr = useCallback(
    (dhikrId: string) => {
      const target =
        stateRef.current.dhikrs.find((d) => d.id === dhikrId) ?? stateRef.current.dhikrs[0];
      if (!target) return;
      const wordEstimate = Math.max(1, target.title.trim().split(/\s+/).length);
      applyCountDelta(1, wordEstimate, target.id);
    },
    [applyCountDelta]
  );

  const handleDecrement = useCallback(() => {
    const current = stateRef.current;
    const targetDhikr =
      current.dhikrs.find((d) => d.id === current.activeDhikrId) ?? current.dhikrs[0];
    if (!targetDhikr || targetDhikr.count <= 0) return;

    const wordEstimate = Math.max(1, targetDhikr.title.trim().split(/\s+/).length);
    const localDateKey = toLocalDateKey();
    const hadTodayDoc = Boolean(current.dailyHistory[localDateKey]);

    const nextCount = Math.max(0, targetDhikr.count - 1);
    const nextTotal = Math.max(0, targetDhikr.totalCompleted - 1);
    const nextLifetimeCount = Math.max(0, current.lifetimeCount - 1);
    const nextLifetimeWords = Math.max(0, current.lifetimeWords - wordEstimate);
    const nextDailyHistory = recordDailyDecrement(
      current.dailyHistory,
      targetDhikr.id,
      1,
      wordEstimate,
      localDateKey
    );

    const nextState: AppState = {
      ...current,
      dhikrs: current.dhikrs.map((d) =>
        d.id === targetDhikr.id
          ? { ...d, count: nextCount, totalCompleted: nextTotal }
          : d
      ),
      dailyHistory: nextDailyHistory,
      lifetimeCount: nextLifetimeCount,
      lifetimeWords: nextLifetimeWords,
    };
    stateRef.current = nextState;
    setState(nextState);

    if (cloudUid) {
      syncIncrementToFirestore({
        uid: cloudUid,
        dhikrId: targetDhikr.id,
        newDhikrCount: nextCount,
        newDhikrTotalCompleted: nextTotal,
        newLifetimeCount: nextLifetimeCount,
        newLifetimeWords: nextLifetimeWords,
        todayKey: localDateKey,
        newTodayCount: nextDailyHistory[localDateKey]?.count ?? 0,
        newTodayWords: nextDailyHistory[localDateKey]?.words ?? 0,
        hadTodayDoc,
      }).catch(() => {});
    }
  }, [cloudUid]);

  const handleResetCurrent = useCallback(() => {
    setGoalSheetOpen(false);
    const current = stateRef.current;
    const targetId = current.activeDhikrId;
    const nextState: AppState = {
      ...current,
      dhikrs: current.dhikrs.map((d) => (d.id === targetId ? { ...d, count: 0 } : d)),
    };
    stateRef.current = nextState;
    setState(nextState);
    if (cloudUid) {
      syncResetDhikrCount(cloudUid, targetId).catch(() => {});
    }
  }, [cloudUid]);

  const handleUpdateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setState((prev) => {
        const nextSettings: AppSettings = {
          ...prev.settings,
          ...patch,
          audio: patch.audio ? { ...prev.settings.audio, ...patch.audio } : prev.settings.audio,
          notifications: patch.notifications
            ? { ...prev.settings.notifications, ...patch.notifications }
            : prev.settings.notifications,
        };
        if (cloudUid) {
          syncSettingsToFirestore(cloudUid, nextSettings).catch(() => {});
        }
        return { ...prev, settings: nextSettings };
      });
    },
    [cloudUid]
  );

  const handleUpdateAudio = useCallback(
    (patch: Partial<AppSettings['audio']>) => {
      setState((prev) => {
        const nextSettings: AppSettings = {
          ...prev.settings,
          audio: { ...prev.settings.audio, ...patch },
        };
        if (cloudUid) {
          syncSettingsToFirestore(cloudUid, nextSettings).catch(() => {});
        }
        return { ...prev, settings: nextSettings };
      });
    },
    [cloudUid]
  );

  const handleUpdateNotifications = useCallback(
    (patch: Partial<AppSettings['notifications']>) => {
      setState((prev) => {
        const nextSettings: AppSettings = {
          ...prev.settings,
          notifications: { ...prev.settings.notifications, ...patch },
        };
        if (cloudUid) {
          syncSettingsToFirestore(cloudUid, nextSettings).catch(() => {});
        }
        return { ...prev, settings: nextSettings };
      });
    },
    [cloudUid]
  );

  const handleEnableBrowserPush = useCallback(async () => {
    const perm = await requestBrowserNotificationPermission();
    setBrowserNotifPermission(perm);
    if (perm === 'granted') {
      handleUpdateNotifications({ browserEnabled: true });
      pushNotification(
        'reminder',
        'Device Alerts Enabled',
        'You will now receive notifications for Dhikr cycles, streaks, data changes, and reminders.',
        true
      );
    }
  }, [handleUpdateNotifications, pushNotification]);

  const handleMarkAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.read ? n : { ...n, read: true })),
    }));
  }, []);

  const handleClearNotifications = useCallback(() => {
    setState((prev) => ({ ...prev, notifications: [] }));
  }, []);

  const handleCalibrationComplete = useCallback(
    (cal: CalibrationRecommendation) => {
      handleUpdateAudio({
        sensitivity: cal.sensitivity,
        cooldownMs: cal.cooldownMs,
        noiseFloorRms: cal.noiseFloorRms,
        isCalibrated: true,
      });
    },
    [handleUpdateAudio]
  );

  const handleFallbackMode = useCallback(
    (fallbackMode: RecognitionMode) => {
      handleUpdateSettings({ mode: fallbackMode });
    },
    [handleUpdateSettings]
  );

  const engine = useRecognitionEngine({
    mode: state.settings.mode,
    dhikrs: state.dhikrs,
    activeDhikrId: activeDhikr.id,
    voiceMatchAll: state.settings.voiceMatchAll,
    speechLang: state.settings.speechLang,
    audioSettings: state.settings.audio,
    onCountDetected: applyCountDelta,
    onCalibrationComplete: handleCalibrationComplete,
    onFallbackToMode: handleFallbackMode,
  });

  const recitationPlayer = useRecitationPlayer();

  const assistantContext = useMemo(
    () => ({
      activePage: activeTab,
      activeDhikrTitle: activeDhikr.title,
      activeDhikrArabic: activeDhikr.arabic,
      todayCount,
      streakDays,
      userName: user?.displayName ? user.displayName.split(/\s+/)[0] : undefined,
    }),
    [activeTab, activeDhikr.title, activeDhikr.arabic, todayCount, streakDays, user?.displayName]
  );

  const islamicAssistant = useIslamicAssistant({
    quranArabicOnly: state.settings.quranArabicOnly,
    context: assistantContext,
  });

  const autoReciter = useAutoReciter({
    dhikr: activeDhikr,
    preferLang: state.settings.autoReciteLang,
    rate: state.settings.autoReciteRate,
    pauseMs: state.settings.autoRecitePauseMs,
    stopAtTarget: true,
    onRepetitionSpoken: handleManualIncrement,
  });

  // Keep auto-reciter, mic recognition, and recitation player mutually exclusive so audio never loops into the mic
  useEffect(() => {
    if (recitationPlayer.isPlaying) {
      if (autoReciter.isReciting) {
        autoReciter.stopReciting();
      }
      if (engine.isListening) {
        engine.stopListening();
      }
    }
  }, [
    recitationPlayer.isPlaying,
    autoReciter.isReciting,
    autoReciter.stopReciting,
    engine.isListening,
    engine.stopListening,
  ]);

  // Stop microphone listening cleanly if user navigates away from Counter tab (prevents phantom counts)
  useEffect(() => {
    if (activeTab !== 'counter' && engine.isListening) {
      engine.stopListening();
    }
  }, [activeTab, engine.isListening, engine.stopListening]);

  // Stop guided app auto-recitation cleanly if user switches out of Auto mode
  useEffect(() => {
    if (state.settings.mode !== 'auto' && autoReciter.isReciting) {
      autoReciter.stopReciting();
    }
  }, [state.settings.mode, autoReciter.isReciting, autoReciter.stopReciting]);

  // Screen Wake Lock active while on Counter view, listening, auto-reciting, or playing audio
  const wakeLock = useWakeLock(
    state.settings.wakeLockEnabled &&
      (activeTab === 'counter' ||
        engine.isListening ||
        autoReciter.isReciting ||
        recitationPlayer.isPlaying)
  );

  // Spacebar / Volume Up keyboard shortcuts for effortless silent/hands-free counting + Ctrl/Cmd+K for Personal AI Assistant
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (activeTab === 'chat') return;
        setAssistantDrawerOpen((prev) => !prev);
        return;
      }

      if (
        activeTab !== 'counter' ||
        goalSheetOpen ||
        targetPickerOpen ||
        notificationsOpen ||
        silentOverlayOpen ||
        assistantDrawerOpen
      ) {
        return;
      }
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'AudioVolumeUp' || e.key === 'VolumeUp') {
        e.preventDefault();
        handleManualIncrement();
        return;
      }

      if (e.code === 'Space' && tag !== 'button' && tag !== 'a') {
        e.preventDefault();
        handleManualIncrement();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeTab,
    goalSheetOpen,
    targetPickerOpen,
    notificationsOpen,
    silentOverlayOpen,
    assistantDrawerOpen,
    handleManualIncrement,
  ]);

  const handleSelectDhikr = useCallback(
    (id: string) => {
      setGoalSheetOpen(false);
      autoReciter.stopReciting();
      autoReciter.resetSessionSpokenCount();
      engine.resetSessionMetrics();
      setState((prev) => ({ ...prev, activeDhikrId: id }));
      setActiveTab('counter');
      if (cloudUid) {
        syncActiveDhikrId(cloudUid, id).catch(() => {});
      }
    },
    [autoReciter, cloudUid, engine]
  );

  const handleStepDhikr = useCallback(
    (dir: -1 | 1) => {
      if (state.dhikrs.length <= 1) return;
      const idx = state.dhikrs.findIndex((d) => d.id === activeDhikr.id);
      const nextIdx = (idx + dir + state.dhikrs.length) % state.dhikrs.length;
      const nextId = state.dhikrs[nextIdx].id;
      setGoalSheetOpen(false);
      autoReciter.stopReciting();
      autoReciter.resetSessionSpokenCount();
      engine.resetSessionMetrics();
      setState((prev) => ({ ...prev, activeDhikrId: nextId }));
      if (cloudUid) {
        syncActiveDhikrId(cloudUid, nextId).catch(() => {});
      }
    },
    [activeDhikr.id, autoReciter, cloudUid, engine, state.dhikrs]
  );

  const handleToggleBookmark = useCallback(
    (item: Omit<BookmarkItem, 'createdAt'>) => {
      const existed = isBookmarked(bookmarks, item.id);
      setBookmarks((prev) => toggleBookmarkItem(prev, item).next);
      if (!existed) {
        pushNotification(
          'dhikr',
          'Bookmark Saved',
          `"${item.title}" added to your Bookmarks.`
        );
      }
    },
    [bookmarks, pushNotification]
  );

  const activeDhikrBookmarkId = makeBookmarkId('dhikr', activeDhikr.id);
  const isActiveDhikrBookmarked = useMemo(
    () => isBookmarked(bookmarks, activeDhikrBookmarkId),
    [bookmarks, activeDhikrBookmarkId]
  );

  const handleToggleBookmarkActiveDhikr = useCallback(() => {
    handleToggleBookmark({
      id: activeDhikrBookmarkId,
      kind: 'dhikr',
      refId: activeDhikr.id,
      title: activeDhikr.title,
      subtitle: activeDhikr.meaning || `Target ${activeDhikr.target ?? 'Open'}`,
      arabicPreview: activeDhikr.arabic,
    });
  }, [activeDhikr, activeDhikrBookmarkId, handleToggleBookmark]);

  const handleCreateDhikr = useCallback(
    (draft: Omit<DhikrItem, 'id' | 'count' | 'totalCompleted'>) => {
      const newItem: DhikrItem = {
        ...draft,
        id: sanitizeDocId(`custom-${Date.now()}`, 'custom'),
        count: 0,
        totalCompleted: 0,
      };
      const sortOrder = stateRef.current.dhikrs.length;
      setState((prev) => ({
        ...prev,
        dhikrs: [...prev.dhikrs, newItem],
        activeDhikrId: newItem.id,
      }));
      if (cloudUid) {
        syncCreateDhikr(cloudUid, newItem, sortOrder).catch(() => {});
        syncActiveDhikrId(cloudUid, newItem.id).catch(() => {});
      }
      pushNotification(
        'dhikr',
        'Custom Dhikr Added',
        `"${newItem.title}" saved with target ${newItem.target ? newItem.target.toLocaleString() : 'Unlimited'}.`
      );
    },
    [cloudUid, pushNotification]
  );

  const handleEditDhikr = useCallback(
    (id: string, draft: Omit<DhikrItem, 'id' | 'count' | 'totalCompleted'>) => {
      let updatedItem: DhikrItem | null = null;
      setState((prev) => ({
        ...prev,
        dhikrs: prev.dhikrs.map((d) => {
          if (d.id === id) {
            updatedItem = { ...d, ...draft };
            return updatedItem;
          }
          return d;
        }),
      }));
      if (cloudUid && updatedItem) {
        syncEditDhikr(cloudUid, updatedItem).catch(() => {});
      }
      if (updatedItem) {
        pushNotification(
          'dhikr',
          'Dhikr Updated',
          `"${(updatedItem as DhikrItem).title}" target is now ${
            (updatedItem as DhikrItem).target
              ? (updatedItem as DhikrItem).target!.toLocaleString()
              : 'Unlimited'
          }.`
        );
      }
    },
    [cloudUid, pushNotification]
  );

  const handleQuickSaveTarget = useCallback(
    (nextTarget: number | null) => {
      const targetItem = activeDhikr;
      const updatedItem: DhikrItem = { ...targetItem, target: nextTarget };
      setState((prev) => ({
        ...prev,
        dhikrs: prev.dhikrs.map((d) => (d.id === targetItem.id ? updatedItem : d)),
      }));
      if (cloudUid) {
        syncEditDhikr(cloudUid, updatedItem).catch(() => {});
      }
      pushNotification(
        'dhikr',
        'Target Updated',
        `${targetItem.title} target set to ${nextTarget ? nextTarget.toLocaleString() : 'Unlimited'}.`
      );
    },
    [activeDhikr, cloudUid, pushNotification]
  );

  const handleQuickAddDhikr = useCallback(() => {
    setActiveTab('dhikrs');
    setAutoOpenNewToken((t) => t + 1);
  }, []);

  const handleDeleteDhikr = useCallback(
    (id: string) => {
      if (stateRef.current.dhikrs.length <= 1) return;
      const removed = stateRef.current.dhikrs.find((d) => d.id === id);
      const remaining = stateRef.current.dhikrs.filter((d) => d.id !== id);
      const nextActive =
        stateRef.current.activeDhikrId === id ? remaining[0].id : stateRef.current.activeDhikrId;

      setState((prev) => ({
        ...prev,
        dhikrs: prev.dhikrs.filter((d) => d.id !== id),
        activeDhikrId: prev.activeDhikrId === id ? remaining[0].id : prev.activeDhikrId,
      }));
      if (cloudUid) {
        syncDeleteDhikr(cloudUid, id, nextActive).catch(() => {});
      }
      if (removed) {
        pushNotification('dhikr', 'Dhikr Removed', `"${removed.title}" was deleted from your list.`);
      }
    },
    [cloudUid, pushNotification]
  );

  const handleReorderDhikr = useCallback(
    (fromIndex: number, toIndex: number) => {
      const nextList = reorderList(stateRef.current.dhikrs, fromIndex, toIndex);
      setState((prev) => ({ ...prev, dhikrs: nextList }));
      if (cloudUid) {
        syncReorderDhikrs(cloudUid, nextList).catch(() => {});
      }
    },
    [cloudUid]
  );

  const handleResetAllCounters = useCallback(() => {
    const currentDhikrs = stateRef.current.dhikrs;
    setState((prev) => ({
      ...prev,
      dhikrs: prev.dhikrs.map((d) => ({ ...d, count: 0 })),
    }));
    if (cloudUid) {
      syncResetAllCounters(cloudUid, currentDhikrs).catch(() => {});
    }
    pushNotification('dhikr', 'Counters Reset', 'All active Dhikr counters have been reset to 0.');
  }, [cloudUid, pushNotification]);

  const handleRestorePresets = useCallback(() => {
    const existing = stateRef.current.dhikrs;
    const freshPresets = DEFAULT_DHIKRS.map((d) => ({ ...d, aliases: [...d.aliases] }));
    setState((prev) => ({
      ...prev,
      dhikrs: freshPresets,
      activeDhikrId: freshPresets[0].id,
    }));
    if (cloudUid) {
      syncRestorePresets(cloudUid, existing, freshPresets).catch(() => {});
    }
    pushNotification(
      'dhikr',
      'Starter Presets Restored',
      'Default Dhikr presets have been restored to your workspace.'
    );
  }, [cloudUid, pushNotification]);

  const cycleTheme = () => {
    const order: ThemeMode[] = ['light', 'dark', 'oled'];
    const next = order[(order.indexOf(state.settings.theme) + 1) % order.length];
    handleUpdateSettings({ theme: next });
  };

  const unreadNotifCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const desktopNavItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'counter', label: 'Counter', icon: CircleDot },
    { id: 'dhikrs', label: 'My Dhikrs', icon: BookOpen },
    { id: 'library', label: 'Holy Quran', icon: BookMarked },
    { id: 'prayer-times', label: 'Prayer Times', icon: Clock },
    { id: 'qibla', label: 'Qibla', icon: Compass },
    { id: 'chat', label: 'Islamic Guide', icon: MessageCircle },
    { id: 'history', label: 'History', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const mobileNavItems: Array<{
    id: ActiveTab;
    mobileLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'home', mobileLabel: 'Home', icon: Home },
    { id: 'counter', mobileLabel: 'Counter', icon: CircleDot },
    { id: 'dhikrs', mobileLabel: 'Dhikrs', icon: BookOpen },
    { id: 'library', mobileLabel: 'Quran', icon: BookMarked },
    { id: 'prayer-times', mobileLabel: 'Prayers', icon: Clock },
    { id: 'qibla', mobileLabel: 'Qibla', icon: Compass },
  ];

  const handleOpenLibrarySection = useCallback((section: LibrarySectionTab) => {
    setLibraryTab(section);
    setActiveTab('library');
  }, []);

  const handleOpenAutoRecite = useCallback(() => {
    handleUpdateSettings({ mode: 'auto' });
    setActiveTab('counter');
  }, [handleUpdateSettings]);

  const handleHearActiveDhikr = useCallback(() => {
    autoReciter.stopReciting();
    recitationPlayer.toggleSingle({
      id: `dhikr-${activeDhikr.id}`,
      label: activeDhikr.title,
      arabicText: activeDhikr.arabic || activeDhikr.title,
      fallbackText: activeDhikr.title,
      lang: activeDhikr.arabic ? 'ar-SA' : 'en-US',
    });
  }, [activeDhikr, autoReciter, recitationPlayer]);

  const ThemeIcon =
    state.settings.theme === 'light'
      ? Sun
      : state.settings.theme === 'dark'
      ? Moon
      : Smartphone;

  return (
    <div className="flex h-[100dvh] w-full flex-col lg:flex-row overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-6">
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2.5 px-3 cursor-pointer"
          >
            <img
              src="/icon.svg"
              alt="Tasbeehly emblem"
              className="h-8 w-8 rounded-xl shrink-0"
            />
            <span className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
              Tasbeehly
            </span>
          </button>

          <nav aria-label="Main navigation" className="space-y-1">
            {desktopNavItems.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-2xl px-3.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald-text)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Desktop Sidebar Footer: Cloud Sync + Theme + Install */}
        <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
          {authReady && (
            user ? (
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl bg-[var(--bg-surface-muted)] px-3 py-2 text-left text-xs transition-colors hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              >
                <Cloud className="h-4 w-4 shrink-0 text-[var(--accent-emerald-text)]" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-[var(--text-primary)] truncate">
                    {user.displayName || user.email}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {cloudSyncStatus === 'synced' ? 'Cloud synced' : 'Syncing...'}
                  </p>
                </div>
              </button>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                disabled={isSigningIn}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors cursor-pointer"
              >
                <LogIn className="h-4 w-4 text-[var(--accent-emerald-text)]" />
                {isSigningIn ? 'Signing in...' : 'Sign in to Sync'}
              </button>
            )
          )}

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={cycleTheme}
              aria-label={`Switch theme, current: ${state.settings.theme}`}
              className="flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ThemeIcon className="h-3.5 w-3.5" />
              <span className="capitalize">{state.settings.theme}</span>
            </button>
            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              aria-label={`Open notifications${unreadNotifCount > 0 ? `, ${unreadNotifCount} unread` : ''}`}
              className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent-gold)] px-1 font-mono-num text-[10px] font-bold text-white">
                  {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                </span>
              )}
            </button>
            <PWAInstallButton variant="compact" />
          </div>
        </div>
      </aside>

      {/* Mobile Top Header (Compact 52px — keeps mobile sticky height <= 15%) */}
      <header
        className="flex h-[52px] shrink-0 items-center justify-between border-b border-[var(--border-hairline)] px-4 lg:hidden pt-safe"
        style={{ backgroundColor: 'var(--nav-bg)' }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-2 cursor-pointer"
        >
          <img
            src="/icon.svg"
            alt="Tasbeehly"
            className="h-7 w-7 rounded-lg shrink-0"
          />
          <span className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            Tasbeehly
          </span>
        </button>

        <div className="flex items-center gap-0.5">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={() => {
              if (activeTab === 'chat') return;
              setAssistantDrawerOpen((prev) => !prev);
            }}
            aria-label="Open Personal Islamic Assistant"
            aria-expanded={assistantDrawerOpen || activeTab === 'chat'}
            className={`flex h-10 w-10 items-center justify-center rounded-xl hover:bg-[var(--bg-surface-muted)] cursor-pointer ${
              activeTab === 'chat' || assistantDrawerOpen
                ? 'text-[var(--accent-emerald-text)] bg-[var(--accent-emerald-soft)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            <MessageCircle className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setNotificationsOpen(true)}
            aria-label={`Open notifications${unreadNotifCount > 0 ? `, ${unreadNotifCount} unread` : ''}`}
            className="relative flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            {unreadNotifCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent-gold)] px-1 font-mono-num text-[10px] font-bold text-white">
                {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={cycleTheme}
            aria-label={`Switch theme, current: ${state.settings.theme}`}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
          >
            <ThemeIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            aria-label="Open Settings"
            aria-current={activeTab === 'settings' ? 'page' : undefined}
            className={`flex h-10 w-10 items-center justify-center rounded-xl hover:bg-[var(--bg-surface-muted)] cursor-pointer ${
              activeTab === 'settings'
                ? 'text-[var(--accent-emerald-text)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content Workspace */}
      <div className="flex flex-1 flex-col min-h-0 overflow-hidden">
        <OfflineBanner />

        <main className="flex-1 min-h-0 overflow-hidden">
          {activeTab === 'home' && (
            <HomeView
              dhikrs={state.dhikrs}
              activeDhikr={activeDhikr}
              dailyHistory={state.dailyHistory}
              todayKey={todayKey}
              todayCount={todayCount}
              lifetimeCount={state.lifetimeCount}
              streakDays={streakDays}
              bookmarks={bookmarks}
              player={recitationPlayer}
              quranArabicOnly={state.settings.quranArabicOnly}
              onNavigateTab={setActiveTab}
              onOpenLibrarySection={handleOpenLibrarySection}
              onOpenAutoRecite={handleOpenAutoRecite}
              onSelectDhikr={handleSelectDhikr}
              onIncrementDhikr={handleQuickIncrementDhikr}
            />
          )}

          {activeTab === 'counter' && (
            <CounterView
              dhikrs={state.dhikrs}
              activeDhikr={activeDhikr}
              settings={state.settings}
              todayCount={todayCount}
              streakDays={streakDays}
              isListening={engine.isListening}
              speechSupported={engine.speechSupported}
              micError={engine.micError}
              liveTranscript={engine.liveTranscript}
              lastMatchedDhikrTitle={engine.lastMatchedDhikrTitle}
              sessionWords={engine.sessionWords}
              sessionReps={engine.sessionReps}
              calibrationPhase={engine.calibrationPhase}
              visualizerRef={engine.visualizerRef}
              lastTapAt={lastTapAt}
              celebrateAt={celebrateAt}
              isAutoReciting={autoReciter.isReciting}
              speakingNow={autoReciter.speakingNow}
              autoSpokenCount={autoReciter.sessionSpokenCount}
              isActiveDhikrBookmarked={isActiveDhikrBookmarked}
              isHearingActiveDhikr={
                recitationPlayer.isPlaying &&
                recitationPlayer.activeTrackId === `dhikr-${activeDhikr.id}`
              }
              onIncrement={handleManualIncrement}
              onDecrement={handleDecrement}
              onResetCurrent={() => {
                autoReciter.stopReciting();
                autoReciter.resetSessionSpokenCount();
                handleResetCurrent();
              }}
              onSelectDhikr={handleSelectDhikr}
              onStepDhikr={handleStepDhikr}
              onChangeMode={(mode) => handleUpdateSettings({ mode })}
              onChangeSpeechLang={(speechLang) => handleUpdateSettings({ speechLang })}
              onToggleVoiceMatchAll={(voiceMatchAll) => handleUpdateSettings({ voiceMatchAll })}
              onUpdateAudio={handleUpdateAudio}
              onToggleListening={() => {
                recitationPlayer.stop();
                if (engine.isListening) {
                  engine.stopListening();
                } else {
                  engine.startListening();
                }
              }}
              onToggleAutoRecite={() => {
                recitationPlayer.stop();
                autoReciter.toggleReciting();
              }}
              onChangeAutoLang={(autoReciteLang) => handleUpdateSettings({ autoReciteLang })}
              onChangeAutoRate={(autoReciteRate) => handleUpdateSettings({ autoReciteRate })}
              onToggleBookmarkActiveDhikr={handleToggleBookmarkActiveDhikr}
              onHearActiveDhikr={handleHearActiveDhikr}
              onRunCalibration={engine.runQuickCalibration}
              onClearMicError={engine.clearMicError}
              onOpenSilentScreen={() => setSilentOverlayOpen(true)}
              onOpenTargetPicker={() => setTargetPickerOpen(true)}
              onQuickAddDhikr={handleQuickAddDhikr}
            />
          )}

          {activeTab === 'dhikrs' && (
            <DhikrManagerView
              dhikrs={state.dhikrs}
              activeDhikrId={activeDhikr.id}
              autoOpenNewToken={autoOpenNewToken}
              player={recitationPlayer}
              quranArabicOnly={state.settings.quranArabicOnly}
              onSelectDhikr={handleSelectDhikr}
              onCreateDhikr={handleCreateDhikr}
              onEditDhikr={handleEditDhikr}
              onDeleteDhikr={handleDeleteDhikr}
              onReorderDhikr={handleReorderDhikr}
            />
          )}

          {activeTab === 'library' && (
            <LibraryView
              bookmarks={bookmarks}
              dhikrs={state.dhikrs}
              player={recitationPlayer}
              quranArabicOnly={state.settings.quranArabicOnly}
              onToggleQuranArabicOnly={(quranArabicOnly) =>
                handleUpdateSettings({ quranArabicOnly })
              }
              initialTab={libraryTab}
              onToggleBookmark={handleToggleBookmark}
              onOpenDhikrById={handleSelectDhikr}
            />
          )}

          {activeTab === 'prayer-times' && (
            <PrayerTimesView onOpenQibla={() => setActiveTab('qibla')} />
          )}

          {activeTab === 'qibla' && <QiblaView />}

          {activeTab === 'chat' && (
            <IslamicChatView
              assistant={islamicAssistant}
              player={recitationPlayer}
              context={assistantContext}
            />
          )}

          {activeTab === 'history' && (
            <HistoryStatsView
              dhikrs={state.dhikrs}
              dailyHistory={state.dailyHistory}
              lifetimeCount={state.lifetimeCount}
              lifetimeWords={state.lifetimeWords}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={state.settings}
              wakeLockActive={wakeLock.isActive}
              wakeLockSupported={wakeLock.isSupported}
              calibrationPhase={engine.calibrationPhase}
              user={user}
              authReady={authReady}
              isSigningIn={isSigningIn}
              authError={authError}
              cloudSyncStatus={cloudSyncStatus}
              browserNotifPermission={browserNotifPermission}
              unreadNotifCount={unreadNotifCount}
              onUpdateSettings={handleUpdateSettings}
              onUpdateAudio={handleUpdateAudio}
              onUpdateNotifications={handleUpdateNotifications}
              onEnableBrowserPush={handleEnableBrowserPush}
              onOpenNotificationCenter={() => setNotificationsOpen(true)}
              onSendTestNotification={() =>
                pushNotification(
                  'reminder',
                  'Tasbeehly Reminder Active',
                  `Today: ${todayCount.toLocaleString()} Dhikr · Active: ${activeDhikr.title} (${activeDhikr.count}/${activeDhikr.target ?? '∞'}).`,
                  true
                )
              }
              onRunCalibration={engine.runQuickCalibration}
              onSignInGoogle={signInWithGoogle}
              onSignOut={signOutUser}
              onResetAllCounters={handleResetAllCounters}
              onRestoreStarterPresets={handleRestorePresets}
            />
          )}
        </main>

        {/* Unified Now-Playing Audio Control Bar (visible whenever listening to any Dhikr or Quran recitation) */}
        <RecitationMiniBar player={recitationPlayer} />
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (64px, 6 tabs) */}
      <nav
        aria-label="Bottom navigation"
        className="grid h-16 shrink-0 grid-cols-6 items-center border-t border-[var(--border-hairline)] backdrop-blur-md lg:hidden pb-safe"
        style={{ backgroundColor: 'var(--nav-bg)' }}
      >
        {mobileNavItems.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex h-full min-h-[48px] flex-col items-center justify-center gap-1 px-0.5 cursor-pointer ${
                active ? 'text-[var(--accent-emerald-text)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="h-[19px] w-[19px] shrink-0" />
              <span className="text-[10px] font-medium tracking-tight leading-none whitespace-nowrap">
                {tab.mobileLabel}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Subtle Auto-Dismissing In-App Notification Toast */}
      {activeToast && !notificationsOpen && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 right-4 left-4 sm:left-auto sm:w-80 z-40 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 shadow-lg flex items-start gap-3"
        >
          <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
              {activeToast.title}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)] line-clamp-2">
              {activeToast.body}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveToast(null)}
            aria-label="Dismiss notification"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Goal Completion Slide-Up Bottom Sheet */}
      <GoalCompletionSheet
        isOpen={goalSheetOpen}
        dhikr={activeDhikr}
        nextDhikr={nextDhikr}
        onContinue={() => setGoalSheetOpen(false)}
        onReset={handleResetCurrent}
        onNextDhikr={() => {
          setGoalSheetOpen(false);
          if (nextDhikr) {
            handleSelectDhikr(nextDhikr.id);
          }
        }}
      />

      {/* Quick Inline Target Count Picker */}
      <TargetPickerSheet
        isOpen={targetPickerOpen}
        dhikr={activeDhikr}
        onSaveTarget={handleQuickSaveTarget}
        onClose={() => setTargetPickerOpen(false)}
      />

      {/* Notification Center Modal */}
      <NotificationsSheet
        isOpen={notificationsOpen}
        notifications={state.notifications}
        browserPermission={browserNotifPermission}
        browserEnabled={state.settings.notifications.browserEnabled}
        onEnableBrowserPush={handleEnableBrowserPush}
        onMarkAllRead={handleMarkAllNotificationsRead}
        onClearAll={handleClearNotifications}
        onClose={() => setNotificationsOpen(false)}
      />

      {/* Discreet Silent Dimmed Touch Screen Overlay */}
      <SilentDimOverlay
        isOpen={silentOverlayOpen}
        dhikr={activeDhikr}
        onIncrement={handleManualIncrement}
        onClose={() => setSilentOverlayOpen(false)}
      />

      {/* Personal Islamic AI Assistant available on every page */}
      <IslamicAssistantDrawer
        isOpen={assistantDrawerOpen}
        hideLauncher={silentOverlayOpen || notificationsOpen || goalSheetOpen || targetPickerOpen}
        miniBarVisible={recitationPlayer.isPlaying || Boolean(recitationPlayer.activeTrack)}
        activeTab={activeTab}
        assistant={islamicAssistant}
        player={recitationPlayer}
        context={assistantContext}
        onOpen={() => setAssistantDrawerOpen(true)}
        onClose={() => setAssistantDrawerOpen(false)}
        onExpandFullPage={() => {
          setAssistantDrawerOpen(false);
          setActiveTab('chat');
        }}
      />
    </div>
  );
}
