import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CircleDot,
  Cloud,
  LogIn,
  Moon,
  Settings,
  Smartphone,
  Sun,
} from 'lucide-react';
import { CounterView } from './components/CounterView';
import { DhikrManagerView } from './components/DhikrManagerView';
import { GoalCompletionSheet } from './components/GoalCompletionSheet';
import { HistoryStatsView } from './components/HistoryStatsView';
import { OfflineBanner, PWAInstallButton } from './components/PWAInstallButton';
import { SettingsView } from './components/SettingsView';
import { SilentDimOverlay } from './components/SilentDimOverlay';
import { useFirebaseAuth } from './hooks/useFirebaseAuth';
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
  AppSettings,
  AppState,
  DEFAULT_DHIKRS,
  DhikrItem,
  RecognitionMode,
  ThemeMode,
} from './types';
import { playFeedbackSound, triggerHaptic } from './utils/feedback';
import { CalibrationRecommendation } from './utils/soundDetector';
import {
  calculateDailyStreak,
  loadAppState,
  recordDailyIncrement,
  reorderList,
  saveAppState,
  toLocalDateKey,
} from './utils/stats';

const THEME_META_COLORS: Record<ThemeMode, string> = {
  light: '#FDFBF7',
  dark: '#0A1412',
  oled: '#000000',
};

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const stateRef = useRef(state);
  stateRef.current = state;

  const [activeTab, setActiveTab] = useState<ActiveTab>('counter');
  const [lastTapAt, setLastTapAt] = useState(0);
  const [goalSheetOpen, setGoalSheetOpen] = useState(false);
  const [silentOverlayOpen, setSilentOverlayOpen] = useState(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'local' | 'syncing' | 'synced' | 'error'>('local');
  const [fatalSyncError, setFatalSyncError] = useState<Error | null>(null);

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
            setState((prev) => ({
              ...prev,
              activeDhikrId:
                profile.activeDhikrId && prev.dhikrs.some((d) => d.id === profile.activeDhikrId)
                  ? profile.activeDhikrId
                  : prev.activeDhikrId,
              lifetimeCount: Math.max(prev.lifetimeCount, profile.lifetimeCount),
              lifetimeWords: Math.max(prev.lifetimeWords, profile.lifetimeWords),
              settings: profile.settings,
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
  }, [authReady, user]);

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
    (deltaCount: number, deltaWords: number) => {
      const current = stateRef.current;
      const targetDhikr =
        current.dhikrs.find((d) => d.id === current.activeDhikrId) ?? current.dhikrs[0];
      if (!targetDhikr) return;

      const safeDeltaCount = Math.max(0, deltaCount);
      const safeDeltaWords = Math.max(0, deltaWords);

      if (safeDeltaCount === 0 && safeDeltaWords === 0) return;

      const prevCount = targetDhikr.count;
      const nextCount = prevCount + safeDeltaCount;
      const nextTotalCompleted = targetDhikr.totalCompleted + safeDeltaCount;
      const reachedTargetNow =
        safeDeltaCount > 0 &&
        targetDhikr.target !== null &&
        prevCount < targetDhikr.target &&
        nextCount >= targetDhikr.target;

      if (safeDeltaCount > 0) {
        setLastTapAt(Date.now());
        triggerHaptic(reachedTargetNow ? 'complete' : 'tick', current.settings.hapticsEnabled);
        playFeedbackSound(current.settings.soundFeedback, reachedTargetNow);
        if (reachedTargetNow) {
          setSilentOverlayOpen(false);
          setGoalSheetOpen(true);
        }
      }

      const localDateKey = toLocalDateKey();
      const prevToday = current.dailyHistory[localDateKey];
      const nextDailyHistory = recordDailyIncrement(
        current.dailyHistory,
        targetDhikr.id,
        safeDeltaCount,
        safeDeltaWords,
        localDateKey
      );
      const nextLifetimeCount = current.lifetimeCount + safeDeltaCount;
      const nextLifetimeWords = current.lifetimeWords + safeDeltaWords;

      setState((prev) => ({
        ...prev,
        dhikrs: prev.dhikrs.map((d) =>
          d.id === targetDhikr.id
            ? {
                ...d,
                count: d.count + safeDeltaCount,
                totalCompleted: d.totalCompleted + safeDeltaCount,
              }
            : d
        ),
        dailyHistory: recordDailyIncrement(
          prev.dailyHistory,
          targetDhikr.id,
          safeDeltaCount,
          safeDeltaWords,
          localDateKey
        ),
        lifetimeCount: prev.lifetimeCount + safeDeltaCount,
        lifetimeWords: prev.lifetimeWords + safeDeltaWords,
      }));

      if (cloudUid) {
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
    [cloudUid]
  );

  const handleManualIncrement = useCallback(() => {
    const wordEstimate = Math.max(1, activeDhikr.title.trim().split(/\s+/).length);
    applyCountDelta(1, wordEstimate);
  }, [activeDhikr.title, applyCountDelta]);

  const handleDecrement = useCallback(() => {
    if (activeDhikr.count <= 0) return;
    const nextCount = Math.max(0, activeDhikr.count - 1);
    const nextTotal = Math.max(0, activeDhikr.totalCompleted - 1);

    setState((prev) => ({
      ...prev,
      dhikrs: prev.dhikrs.map((d) =>
        d.id === activeDhikr.id
          ? { ...d, count: nextCount, totalCompleted: nextTotal }
          : d
      ),
    }));

    if (cloudUid) {
      syncIncrementToFirestore({
        uid: cloudUid,
        dhikrId: activeDhikr.id,
        newDhikrCount: nextCount,
        newDhikrTotalCompleted: nextTotal,
        newLifetimeCount: stateRef.current.lifetimeCount,
        newLifetimeWords: stateRef.current.lifetimeWords,
        todayKey: toLocalDateKey(),
        newTodayCount: stateRef.current.dailyHistory[toLocalDateKey()]?.count ?? 0,
        newTodayWords: stateRef.current.dailyHistory[toLocalDateKey()]?.words ?? 0,
        hadTodayDoc: Boolean(stateRef.current.dailyHistory[toLocalDateKey()]),
      }).catch(() => {});
    }
  }, [activeDhikr, cloudUid]);

  const handleResetCurrent = useCallback(() => {
    setGoalSheetOpen(false);
    setState((prev) => ({
      ...prev,
      dhikrs: prev.dhikrs.map((d) =>
        d.id === activeDhikr.id ? { ...d, count: 0 } : d
      ),
    }));
    if (cloudUid) {
      syncResetDhikrCount(cloudUid, activeDhikr.id).catch(() => {});
    }
  }, [activeDhikr.id, cloudUid]);

  const handleUpdateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setState((prev) => {
        const nextSettings: AppSettings = {
          ...prev.settings,
          ...patch,
          audio: patch.audio ? { ...prev.settings.audio, ...patch.audio } : prev.settings.audio,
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
    aliases: activeDhikr.aliases.length > 0 ? activeDhikr.aliases : [activeDhikr.title],
    speechLang: state.settings.speechLang,
    audioSettings: state.settings.audio,
    onCountDetected: applyCountDelta,
    onCalibrationComplete: handleCalibrationComplete,
    onFallbackToMode: handleFallbackMode,
  });

  // Screen Wake Lock active while on Counter view or actively listening
  const wakeLock = useWakeLock(
    state.settings.wakeLockEnabled && (activeTab === 'counter' || engine.isListening)
  );

  // Spacebar / Volume Up keyboard shortcuts for effortless silent/hands-free counting
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeTab !== 'counter' || goalSheetOpen) return;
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
  }, [activeTab, goalSheetOpen, handleManualIncrement]);

  const handleSelectDhikr = useCallback(
    (id: string) => {
      setGoalSheetOpen(false);
      engine.resetSessionMetrics();
      setState((prev) => ({ ...prev, activeDhikrId: id }));
      setActiveTab('counter');
      if (cloudUid) {
        syncActiveDhikrId(cloudUid, id).catch(() => {});
      }
    },
    [cloudUid, engine]
  );

  const handleStepDhikr = useCallback(
    (dir: -1 | 1) => {
      if (state.dhikrs.length <= 1) return;
      const idx = state.dhikrs.findIndex((d) => d.id === activeDhikr.id);
      const nextIdx = (idx + dir + state.dhikrs.length) % state.dhikrs.length;
      const nextId = state.dhikrs[nextIdx].id;
      setGoalSheetOpen(false);
      engine.resetSessionMetrics();
      setState((prev) => ({ ...prev, activeDhikrId: nextId }));
      if (cloudUid) {
        syncActiveDhikrId(cloudUid, nextId).catch(() => {});
      }
    },
    [activeDhikr.id, cloudUid, engine, state.dhikrs]
  );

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
      }));
      if (cloudUid) {
        syncCreateDhikr(cloudUid, newItem, sortOrder).catch(() => {});
      }
    },
    [cloudUid]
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
    },
    [cloudUid]
  );

  const handleDeleteDhikr = useCallback(
    (id: string) => {
      if (stateRef.current.dhikrs.length <= 1) return;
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
    },
    [cloudUid]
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
  }, [cloudUid]);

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
  }, [cloudUid]);

  const cycleTheme = () => {
    const order: ThemeMode[] = ['light', 'dark', 'oled'];
    const next = order[(order.indexOf(state.settings.theme) + 1) % order.length];
    handleUpdateSettings({ theme: next });
  };

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'counter', label: 'Counter', icon: CircleDot },
    { id: 'dhikrs', label: 'My Dhikrs', icon: BookOpen },
    { id: 'history', label: 'History', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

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
          <div className="flex items-center gap-2.5 px-3">
            <img
              src="/icon.svg"
              alt="Sakinah Tasbih emblem"
              className="h-8 w-8 rounded-xl shrink-0"
            />
            <span className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
              Sakinah
            </span>
          </div>

          <nav aria-label="Main navigation" className="space-y-1">
            {navItems.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-3.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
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
              className="flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <ThemeIcon className="h-3.5 w-3.5" />
              <span className="capitalize">{state.settings.theme}</span>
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
        <div className="flex items-center gap-2">
          <img
            src="/icon.svg"
            alt="Sakinah Tasbih"
            className="h-7 w-7 rounded-lg shrink-0"
          />
          <span className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            Sakinah
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={cycleTheme}
            aria-label={`Switch theme, current: ${state.settings.theme}`}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
          >
            <ThemeIcon className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content Workspace */}
      <div className="flex flex-1 flex-col min-h-0 overflow-hidden">
        <OfflineBanner />

        <main className="flex-1 min-h-0 overflow-hidden">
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
              sessionWords={engine.sessionWords}
              sessionReps={engine.sessionReps}
              calibrationPhase={engine.calibrationPhase}
              visualizerRef={engine.visualizerRef}
              lastTapAt={lastTapAt}
              onIncrement={handleManualIncrement}
              onDecrement={handleDecrement}
              onResetCurrent={handleResetCurrent}
              onSelectDhikr={handleSelectDhikr}
              onStepDhikr={handleStepDhikr}
              onChangeMode={(mode) => handleUpdateSettings({ mode })}
              onChangeSpeechLang={(speechLang) => handleUpdateSettings({ speechLang })}
              onUpdateAudio={handleUpdateAudio}
              onToggleListening={() => {
                if (engine.isListening) {
                  engine.stopListening();
                } else {
                  engine.startListening();
                }
              }}
              onRunCalibration={engine.runQuickCalibration}
              onClearMicError={engine.clearMicError}
              onOpenSilentScreen={() => setSilentOverlayOpen(true)}
            />
          )}

          {activeTab === 'dhikrs' && (
            <DhikrManagerView
              dhikrs={state.dhikrs}
              activeDhikrId={activeDhikr.id}
              onSelectDhikr={handleSelectDhikr}
              onCreateDhikr={handleCreateDhikr}
              onEditDhikr={handleEditDhikr}
              onDeleteDhikr={handleDeleteDhikr}
              onReorderDhikr={handleReorderDhikr}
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
              onUpdateSettings={handleUpdateSettings}
              onUpdateAudio={handleUpdateAudio}
              onRunCalibration={engine.runQuickCalibration}
              onSignInGoogle={signInWithGoogle}
              onSignOut={signOutUser}
              onResetAllCounters={handleResetAllCounters}
              onRestoreStarterPresets={handleRestorePresets}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (64px) */}
      <nav
        aria-label="Bottom navigation"
        className="grid h-16 shrink-0 grid-cols-4 items-center border-t border-[var(--border-hairline)] backdrop-blur-md lg:hidden pb-safe"
        style={{ backgroundColor: 'var(--nav-bg)' }}
      >
        {navItems.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex h-full min-h-[48px] flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                active ? 'text-[var(--accent-emerald-text)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="h-[22px] w-[22px]" />
              <span className="text-[11px] font-medium tracking-tight leading-none whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>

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

      {/* Discreet Silent Dimmed Touch Screen Overlay */}
      <SilentDimOverlay
        isOpen={silentOverlayOpen}
        dhikr={activeDhikr}
        onIncrement={handleManualIncrement}
        onClose={() => setSilentOverlayOpen(false)}
      />
    </div>
  );
}
