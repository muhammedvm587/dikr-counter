import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Bell,
  Cloud,
  LogIn,
  LogOut,
  Moon,
  RotateCcw,
  Smartphone,
  Sun,
  Volume2,
} from 'lucide-react';
import { CalibrationPhase } from '../hooks/useRecognitionEngine';
import {
  AppSettings,
  SoundFeedbackType,
  SPEECH_LANGUAGES,
  ThemeMode,
} from '../types';
import { SoundCalibrationControls } from './CounterView';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  wakeLockActive: boolean;
  wakeLockSupported: boolean;
  calibrationPhase: CalibrationPhase;
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  cloudSyncStatus: 'local' | 'syncing' | 'synced' | 'error';
  browserNotifPermission: NotificationPermission | 'unsupported';
  unreadNotifCount: number;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdateAudio: (patch: Partial<AppSettings['audio']>) => void;
  onUpdateNotifications: (patch: Partial<AppSettings['notifications']>) => void;
  onEnableBrowserPush: () => void;
  onOpenNotificationCenter: () => void;
  onSendTestNotification: () => void;
  onRunCalibration: () => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onResetAllCounters: () => void;
  onRestoreStarterPresets: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  wakeLockActive,
  wakeLockSupported,
  calibrationPhase,
  user,
  authReady,
  isSigningIn,
  authError,
  cloudSyncStatus,
  browserNotifPermission,
  unreadNotifCount,
  onUpdateSettings,
  onUpdateAudio,
  onUpdateNotifications,
  onEnableBrowserPush,
  onOpenNotificationCenter,
  onSendTestNotification,
  onRunCalibration,
  onSignInGoogle,
  onSignOut,
  onResetAllCounters,
  onRestoreStarterPresets,
}) => {
  const [confirmAction, setConfirmAction] = useState<'counters' | 'presets' | null>(null);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0 overflow-y-auto scroll-quiet px-4 pt-4 pb-6 lg:px-8 lg:py-6 space-y-5">
        <div className="border-b border-[var(--border-hairline)] pb-4">
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Settings
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Themes, cloud backup, voice language, audio calibration, and haptic feedback
          </p>
        </div>

        {/* Firebase Cloud Sync Account Card */}
        <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: 'var(--accent-emerald-soft)',
                  color: 'var(--accent-emerald-text)',
                }}
              >
                <Cloud className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Firebase Cloud Sync
                </h2>
                {!authReady ? (
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">Checking sign-in status...</p>
                ) : user ? (
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)] truncate">
                    Signed in as <strong className="text-[var(--text-primary)]">{user.displayName || user.email}</strong>
                    {' · '}
                    {cloudSyncStatus === 'synced'
                      ? 'Synced to Firestore'
                      : cloudSyncStatus === 'syncing'
                      ? 'Syncing...'
                      : 'Local fallback'}
                  </p>
                ) : (
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    Sign in with Google to back up your Dhikrs, counts, streaks, and calibration across devices.
                  </p>
                )}
              </div>
            </div>

            {authReady && (
              user ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSignInGoogle}
                  disabled={isSigningIn}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-emerald-btn)' }}
                >
                  <LogIn className="h-4 w-4" />
                  {isSigningIn ? 'Signing in...' : 'Sign in with Google'}
                </button>
              )
            )}
          </div>

          {authError && (
            <p role="alert" className="mt-3 text-xs text-red-600 dark:text-red-400">
              {authError}
            </p>
          )}
        </section>

        {/* Appearance / Theme */}
        <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Appearance</h2>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Color Theme">
            {(
              [
                { id: 'light', label: 'Light Cream', icon: Sun },
                { id: 'dark', label: 'Dark Night', icon: Moon },
                { id: 'oled', label: 'OLED Black', icon: Smartphone },
              ] as Array<{ id: ThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }>
            ).map((t) => {
              const Icon = t.icon;
              const active = settings.theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onUpdateSettings({ theme: t.id })}
                  className={`flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2.5 text-xs font-semibold cursor-pointer ${
                    active
                      ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald-text)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="whitespace-nowrap">{t.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Quran & Arabic-Only Reading Settings */}
        <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3.5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Quran &amp; Reading Display
          </h2>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Quran Arabic Only (Hide English Meanings)
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Display pure Arabic without English meanings across Quran and Dhikrs
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.quranArabicOnly}
              aria-label="Toggle Quran Arabic Only mode"
              onClick={() => onUpdateSettings({ quranArabicOnly: !settings.quranArabicOnly })}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer ${
                settings.quranArabicOnly ? 'bg-[var(--accent-emerald)]' : 'bg-[var(--border-strong)]'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  settings.quranArabicOnly ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-3 text-xs">
            <span className="text-[var(--text-secondary)]">Quran Surah Voice</span>
            <span className="font-semibold text-[var(--accent-emerald-text)]">
              Sheikh Mishary Rashid Alafasy
            </span>
          </div>
        </section>

        {/* Feedback & Wake Lock */}
        <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Sound, Haptics &amp; Screen
          </h2>

          <div>
            <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <Volume2 className="h-3.5 w-3.5" />
              Count Audio Feedback
            </span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'off', label: 'Silent' },
                  { id: 'bead', label: 'Bead Click' },
                  { id: 'chime', label: 'Soft Chime' },
                ] as Array<{ id: SoundFeedbackType; label: string }>
              ).map((opt) => {
                const active = settings.soundFeedback === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ soundFeedback: opt.id })}
                    className={`min-h-[42px] rounded-xl border text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      active
                        ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald-text)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-3.5">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Haptic Vibration</p>
              <p className="text-xs text-[var(--text-muted)]">
                Gentle pulse per count and double-pulse when reaching your target
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.hapticsEnabled}
              aria-label="Toggle Haptic Vibration"
              onClick={() => onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer ${
                settings.hapticsEnabled ? 'bg-[var(--accent-emerald)]' : 'bg-[var(--border-strong)]'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  settings.hapticsEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-3.5">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Keep Screen Awake</p>
              <p className="text-xs text-[var(--text-muted)]">
                {wakeLockSupported
                  ? wakeLockActive
                    ? 'Screen Wake Lock is active while you recite'
                    : 'Prevents screen sleep during hands-free Dhikr'
                  : 'Wake Lock is not supported on this browser'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.wakeLockEnabled}
              aria-label="Toggle Keep Screen Awake"
              onClick={() => onUpdateSettings({ wakeLockEnabled: !settings.wakeLockEnabled })}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer ${
                settings.wakeLockEnabled ? 'bg-[var(--accent-emerald)]' : 'bg-[var(--border-strong)]'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  settings.wakeLockEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Notifications & Daily Dhikr Reminders */}
        <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[var(--accent-gold)]" />
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Notifications &amp; Reminders
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onSendTestNotification}
                className="min-h-[38px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] whitespace-nowrap cursor-pointer"
              >
                Test Alert
              </button>
              <button
                type="button"
                onClick={onOpenNotificationCenter}
                className="min-h-[38px] rounded-xl px-3 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
                style={{ backgroundColor: 'var(--accent-emerald-btn)' }}
              >
                Activity Log{unreadNotifCount > 0 ? ` (${unreadNotifCount})` : ''}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Device Push Alerts</p>
              <p className="text-xs text-[var(--text-muted)]">
                {browserNotifPermission === 'unsupported'
                  ? 'Browser push notifications are not supported here (in-app alerts remain active)'
                  : browserNotifPermission === 'denied'
                  ? 'Blocked in browser settings — in-app notifications still work'
                  : settings.notifications.browserEnabled && browserNotifPermission === 'granted'
                  ? 'Enabled for target cycles, streaks, data changes, and reminders'
                  : 'Receive system alerts for Dhikr cycles, streaks, and daily reminders'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={
                settings.notifications.browserEnabled && browserNotifPermission === 'granted'
              }
              aria-label="Toggle Device Push Alerts"
              onClick={() => {
                if (settings.notifications.browserEnabled && browserNotifPermission === 'granted') {
                  onUpdateNotifications({ browserEnabled: false });
                } else {
                  onEnableBrowserPush();
                }
              }}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer ${
                settings.notifications.browserEnabled && browserNotifPermission === 'granted'
                  ? 'bg-[var(--accent-emerald)]'
                  : 'bg-[var(--border-strong)]'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  settings.notifications.browserEnabled && browserNotifPermission === 'granted'
                    ? 'translate-x-6'
                    : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 border-t border-[var(--border-hairline)] pt-3.5">
            {(
              [
                { key: 'goalAlerts', label: 'Target Cycles' },
                { key: 'streakAlerts', label: 'Streaks & Milestones' },
                { key: 'dataSyncAlerts', label: 'Dhikr & Cloud Sync' },
              ] as const
            ).map((item) => {
              const checked = settings.notifications[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  role="switch"
                  aria-checked={checked}
                  onClick={() => onUpdateNotifications({ [item.key]: !checked })}
                  className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3 text-xs font-semibold cursor-pointer ${
                    checked
                      ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald-text)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  <span>{checked ? 'On' : 'Off'}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[var(--border-hairline)] pt-3.5">
            <div>
              <label
                htmlFor="morning-reminder-time"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Morning Adhkar Reminder
              </label>
              <input
                id="morning-reminder-time"
                type="time"
                value={settings.notifications.morningReminder}
                onChange={(e) => onUpdateNotifications({ morningReminder: e.target.value })}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm font-mono-num text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="evening-reminder-time"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Evening Adhkar Reminder
              </label>
              <input
                id="evening-reminder-time"
                type="time"
                value={settings.notifications.eveningReminder}
                onChange={(e) => onUpdateNotifications({ eveningReminder: e.target.value })}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm font-mono-num text-[var(--text-primary)]"
              />
            </div>
          </div>
        </section>

        {/* Voice & Universal Sound Calibration */}
        <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Voice &amp; Sound Recognition
          </h2>

          <div>
            <label
              htmlFor="settings-speech-lang"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Speech Recognition Language
            </label>
            <select
              id="settings-speech-lang"
              value={settings.speechLang}
              onChange={(e) => onUpdateSettings({ speechLang: e.target.value })}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] cursor-pointer"
            >
              {SPEECH_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label} — {l.nativeLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="border-t border-[var(--border-hairline)] pt-3.5">
            <SoundCalibrationControls
              settings={settings}
              calibrationPhase={calibrationPhase}
              onUpdateAudio={onUpdateAudio}
              onRunCalibration={onRunCalibration}
            />
          </div>
        </section>

        {/* PWA Home Screen Installation */}
        <PWAInstallButton variant="card" />

        {/* Reset & Maintenance */}
        <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Counters &amp; Presets</h2>
          <div className="flex flex-wrap gap-2.5">
            {confirmAction === 'counters' ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetAllCounters();
                    setConfirmAction(null);
                  }}
                  className="min-h-[42px] rounded-xl bg-red-600 px-4 text-xs font-semibold text-white cursor-pointer"
                >
                  Confirm Reset All Counts
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="min-h-[42px] rounded-xl bg-[var(--bg-surface-muted)] px-3.5 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmAction('counters')}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Active Counters
              </button>
            )}

            {confirmAction === 'presets' ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onRestoreStarterPresets();
                    setConfirmAction(null);
                  }}
                  className="min-h-[42px] rounded-xl bg-red-600 px-4 text-xs font-semibold text-white cursor-pointer"
                >
                  Confirm Restore Presets
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="min-h-[42px] rounded-xl bg-[var(--bg-surface-muted)] px-3.5 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmAction('presets')}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Restore Starter Presets
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
