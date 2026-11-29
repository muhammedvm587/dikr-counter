import React, { useState } from 'react';
import {
  AudioLines,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Hand,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Square,
  Target,
  Undo2,
  Volume2,
  X,
} from 'lucide-react';
import { AudioVisualizerFrame, CalibrationPhase } from '../hooks/useRecognitionEngine';
import {
  AppSettings,
  DhikrItem,
  RecognitionMode,
  SPEECH_LANGUAGES,
} from '../types';
import { getSensitivityLabel } from '../utils/soundDetector';
import { TasbihRing } from './TasbihRing';

interface CounterViewProps {
  dhikrs: DhikrItem[];
  activeDhikr: DhikrItem;
  settings: AppSettings;
  todayCount: number;
  streakDays: number;
  isListening: boolean;
  speechSupported: boolean;
  micError: string | null;
  liveTranscript: string;
  lastMatchedDhikrTitle: string | null;
  sessionWords: number;
  sessionReps: number;
  calibrationPhase: CalibrationPhase;
  visualizerRef: React.MutableRefObject<AudioVisualizerFrame>;
  lastTapAt: number;
  celebrateAt: number;
  isAutoReciting: boolean;
  speakingNow: boolean;
  autoSpokenCount: number;
  isActiveDhikrBookmarked: boolean;
  isHearingActiveDhikr: boolean;
  onIncrement: () => void;
  onDecrement: () => void;
  onResetCurrent: () => void;
  onSelectDhikr: (id: string) => void;
  onStepDhikr: (dir: -1 | 1) => void;
  onChangeMode: (mode: RecognitionMode) => void;
  onChangeSpeechLang: (lang: string) => void;
  onToggleVoiceMatchAll: (matchAll: boolean) => void;
  onUpdateAudio: (patch: Partial<AppSettings['audio']>) => void;
  onToggleListening: () => void;
  onToggleAutoRecite: () => void;
  onChangeAutoLang: (lang: 'arabic' | 'title') => void;
  onChangeAutoRate: (rate: number) => void;
  onToggleBookmarkActiveDhikr: () => void;
  onHearActiveDhikr: () => void;
  onRunCalibration: () => void;
  onClearMicError: () => void;
  onOpenSilentScreen: () => void;
  onOpenTargetPicker: () => void;
  onQuickAddDhikr: () => void;
}

export const CounterView: React.FC<CounterViewProps> = ({
  dhikrs,
  activeDhikr,
  settings,
  todayCount,
  streakDays,
  isListening,
  speechSupported,
  micError,
  liveTranscript,
  lastMatchedDhikrTitle,
  sessionWords,
  sessionReps,
  calibrationPhase,
  visualizerRef,
  lastTapAt,
  celebrateAt,
  isAutoReciting,
  speakingNow,
  autoSpokenCount,
  isActiveDhikrBookmarked,
  isHearingActiveDhikr,
  onIncrement,
  onDecrement,
  onResetCurrent,
  onSelectDhikr,
  onStepDhikr,
  onChangeMode,
  onChangeSpeechLang,
  onToggleVoiceMatchAll,
  onUpdateAudio,
  onToggleListening,
  onToggleAutoRecite,
  onChangeAutoLang,
  onChangeAutoRate,
  onToggleBookmarkActiveDhikr,
  onHearActiveDhikr,
  onRunCalibration,
  onClearMicError,
  onOpenSilentScreen,
  onOpenTargetPicker,
  onQuickAddDhikr,
}) => {
  const [showSoundDrawer, setShowSoundDrawer] = useState(false);
  const [showMicPrompt, setShowMicPrompt] = useState(false);

  const isCalibrating = calibrationPhase === 'ambient' || calibrationPhase === 'recite';

  const handleListenPress = () => {
    if (settings.mode === 'voice' && !speechSupported) {
      onChangeMode('sound');
      return;
    }
    if (isListening) {
      onToggleListening();
      return;
    }
    // Offer a gentle one-time privacy explanation before first mic request
    const seenPrompt =
      typeof window !== 'undefined' &&
      window.localStorage.getItem('sakinah_mic_prompt_ack') === '1';
    if (!seenPrompt) {
      setShowMicPrompt(true);
    } else {
      onToggleListening();
    }
  };

  const confirmMicPrompt = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('sakinah_mic_prompt_ack', '1');
    }
    setShowMicPrompt(false);
    onToggleListening();
  };

  return (
    <div className="flex h-full w-full flex-col lg:grid lg:grid-cols-[1fr_340px] lg:gap-8 lg:px-8 lg:py-6 overflow-hidden">
      {/* Primary Center Column: Mode Switcher + Dhikr Calligraphy + Focal Tasbih Ring + Thumb Controls */}
      <div className="flex flex-1 flex-col items-center justify-between overflow-y-auto scroll-quiet px-4 pt-2 pb-4 lg:px-0 lg:py-2 min-h-0">
        {/* Top Row: Listening Mode Segmented Control */}
        <div className="w-full max-w-md flex flex-col items-center gap-2">
          <div
            role="tablist"
            aria-label="Counting Mode"
            className="grid w-full grid-cols-4 gap-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] p-1"
          >
            {(
              [
                { id: 'manual', label: 'Manual', icon: Hand },
                { id: 'sound', label: 'Sound', icon: AudioLines },
                { id: 'voice', label: 'Voice', icon: Mic },
                { id: 'auto', label: 'Auto', icon: Volume2 },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              const active = settings.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeMode(m.id)}
                  className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl px-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-emerald-text)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* Active Dhikr Switcher & Arabic Display */}
          <div className="mt-2.5 flex w-full items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => onStepDhikr(-1)}
              aria-label="Previous Dhikr"
              className="flex h-11 w-10 shrink-0 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="min-w-0 flex-1 text-center">
              {activeDhikr.arabic && (
                <p
                  className={`font-arabic py-1 text-[var(--accent-emerald-text)] line-clamp-2 ${
                    activeDhikr.arabic.length > 60
                      ? 'text-[19px] sm:text-[23px] leading-[1.85]'
                      : 'text-[26px] sm:text-[34px] leading-[1.75]'
                  }`}
                  dir="rtl"
                >
                  {activeDhikr.arabic}
                </p>
              )}
              <div className="flex items-center justify-center gap-1">
                <h1 className="text-base sm:text-lg font-semibold text-[var(--text-primary)] truncate">
                  {activeDhikr.title}
                </h1>
                <button
                  type="button"
                  onClick={onHearActiveDhikr}
                  aria-label={
                    isHearingActiveDhikr
                      ? `Stop hearing ${activeDhikr.title}`
                      : `Hear ${activeDhikr.title}`
                  }
                  aria-pressed={isHearingActiveDhikr}
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg cursor-pointer ${
                    isHearingActiveDhikr
                      ? 'bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald-text)]'
                      : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isHearingActiveDhikr ? (
                    <Square className="h-3 w-3 fill-current text-[var(--accent-gold)]" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onToggleBookmarkActiveDhikr}
                  aria-label={
                    isActiveDhikrBookmarked
                      ? `Remove ${activeDhikr.title} from bookmarks`
                      : `Bookmark ${activeDhikr.title}`
                  }
                  aria-pressed={isActiveDhikrBookmarked}
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg cursor-pointer ${
                    isActiveDhikrBookmarked
                      ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                      : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Bookmark
                    className="h-3.5 w-3.5"
                    fill={isActiveDhikrBookmarked ? 'currentColor' : 'none'}
                  />
                </button>
              </div>
              {!settings.quranArabicOnly && activeDhikr.meaning && (
                <p className="mt-0.5 text-xs text-[var(--text-muted)] truncate">
                  {activeDhikr.meaning}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onStepDhikr(1)}
              aria-label="Next Dhikr"
              className="flex h-11 w-10 shrink-0 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Center Focal Anchor: Interactive Tasbih Ring */}
        <div className="my-auto flex shrink-0 flex-col items-center justify-center py-3">
          <TasbihRing
            count={activeDhikr.count}
            target={activeDhikr.target}
            title={activeDhikr.title}
            isListening={isListening || isAutoReciting}
            isAutoReciting={isAutoReciting}
            isCalibrating={isCalibrating}
            visualizerRef={visualizerRef}
            lastTapAt={lastTapAt}
            celebrateAt={celebrateAt}
            onIncrement={onIncrement}
          />
        </div>

        {/* Natural Thumb Zone: Contextual Controls & Feedback */}
        <div className="w-full max-w-md space-y-2.5">
          {/* Mic Error / Fallback Banner */}
          {micError && (
            <div
              role="alert"
              className="flex items-start justify-between gap-2.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--accent-gold-soft)] px-3.5 py-2.5 text-xs text-[var(--text-primary)]"
            >
              <p className="leading-relaxed">{micError}</p>
              <button
                type="button"
                onClick={onClearMicError}
                aria-label="Dismiss microphone notice"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-black/5 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Voice Mode (Mode A) Controls */}
          {settings.mode === 'voice' && (
            <div className="space-y-2">
              {/* Pretyped Dhikr Match Scope Switch */}
              <div className="flex items-center justify-between gap-2">
                <div
                  role="group"
                  aria-label="Voice Dhikr matching scope"
                  className="grid flex-1 grid-cols-2 gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] p-0.5"
                >
                  <button
                    type="button"
                    aria-pressed={settings.voiceMatchAll}
                    onClick={() => onToggleVoiceMatchAll(true)}
                    className={`min-h-[34px] rounded-lg px-2 text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                      settings.voiceMatchAll
                        ? 'bg-[var(--bg-surface)] text-[var(--accent-emerald-text)] shadow-xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Any Pretyped Dhikr
                  </button>
                  <button
                    type="button"
                    aria-pressed={!settings.voiceMatchAll}
                    onClick={() => onToggleVoiceMatchAll(false)}
                    className={`min-h-[34px] rounded-lg px-2 text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                      !settings.voiceMatchAll
                        ? 'bg-[var(--bg-surface)] text-[var(--accent-emerald-text)] shadow-xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Active Only
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onQuickAddDhikr}
                  aria-label="Add pretyped Dhikr for voice counting"
                  className="flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] whitespace-nowrap cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-[var(--accent-emerald-text)]" />
                  Add Dhikr
                </button>
              </div>

              {(isListening || liveTranscript) && (
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-center">
                  <p className="text-xs text-[var(--text-secondary)] truncate">
                    {liveTranscript ||
                      (settings.voiceMatchAll
                        ? `Listening to all voices — say any of your ${dhikrs.length} saved Dhikrs...`
                        : `Listening for "${activeDhikr.title}"...`)}
                  </p>
                  <p className="mt-0.5 font-mono-num text-[11px] text-[var(--text-muted)] truncate">
                    {lastMatchedDhikrTitle ? `Matched: ${lastMatchedDhikrTitle} · ` : ''}
                    Reps: {sessionReps} · Words: {sessionWords}
                  </p>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleListenPress}
                  className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold text-white whitespace-nowrap cursor-pointer"
                  style={{
                    backgroundColor: isListening
                      ? 'var(--accent-gold)'
                      : 'var(--accent-emerald-btn)',
                  }}
                >
                  {isListening ? (
                    <>
                      <MicOff className="h-4 w-4" />
                      Stop Voice
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" />
                      {speechSupported ? 'Start Voice' : 'Use Sound Mode'}
                    </>
                  )}
                </button>

                <label className="sr-only" htmlFor="counter-speech-lang">
                  Speech Language
                </label>
                <select
                  id="counter-speech-lang"
                  value={settings.speechLang}
                  onChange={(e) => onChangeSpeechLang(e.target.value)}
                  aria-label="Speech recognition language"
                  className="min-h-[48px] max-w-[132px] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  {SPEECH_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeLabel}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Universal Sound & Whisper Mode (Mode B) Controls */}
          {settings.mode === 'sound' && (
            <div className="space-y-2">
              {calibrationPhase !== 'idle' && (
                <div
                  role="status"
                  className="rounded-2xl border border-[var(--border-strong)] bg-[var(--accent-gold-soft)] px-3.5 py-2 text-center text-xs font-medium text-[var(--text-primary)]"
                >
                  {calibrationPhase === 'ambient' && 'Stay quiet for a moment — measuring room ambiance...'}
                  {calibrationPhase === 'recite' && `Say "${activeDhikr.title}" once naturally now...`}
                  {calibrationPhase === 'done' &&
                    `Calibrated: ${getSensitivityLabel(settings.audio.sensitivity)} · ${(
                      settings.audio.cooldownMs / 1000
                    ).toFixed(1)}s pace`}
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleListenPress}
                  disabled={isCalibrating}
                  className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold text-white whitespace-nowrap disabled:opacity-60 cursor-pointer"
                  style={{
                    backgroundColor: isListening
                      ? 'var(--accent-gold)'
                      : 'var(--accent-emerald-btn)',
                  }}
                >
                  {isListening ? (
                    <>
                      <MicOff className="h-4 w-4" />
                      Stop Sound Detection
                    </>
                  ) : (
                    <>
                      <AudioLines className="h-4 w-4" />
                      Start Sound Detection
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowSoundDrawer((v) => !v)}
                  aria-label="Tune sensitivity and pace"
                  aria-expanded={showSoundDrawer}
                  className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] lg:hidden cursor-pointer"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </button>
              </div>

              {/* Mobile Inline Collapsible Tuning Drawer */}
              {showSoundDrawer && (
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 space-y-3 lg:hidden">
                  <SoundCalibrationControls
                    settings={settings}
                    calibrationPhase={calibrationPhase}
                    onUpdateAudio={onUpdateAudio}
                    onRunCalibration={onRunCalibration}
                  />
                </div>
              )}
            </div>
          )}

          {/* Guided Auto-Recite & Count Mode (App speaks Dhikr aloud & counts automatically) */}
          {settings.mode === 'auto' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div
                  role="group"
                  aria-label="App recitation voice text"
                  className="grid flex-1 grid-cols-2 gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] p-0.5"
                >
                  {(
                    [
                      { id: 'arabic', label: 'Arabic' },
                      { id: 'title', label: 'Title' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={settings.autoReciteLang === opt.id}
                      onClick={() => onChangeAutoLang(opt.id)}
                      className={`min-h-[34px] rounded-lg px-2 text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                        settings.autoReciteLang === opt.id
                          ? 'bg-[var(--bg-surface)] text-[var(--accent-emerald-text)] shadow-xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div
                  role="group"
                  aria-label="App recitation speed"
                  className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] p-0.5"
                >
                  {[0.75, 1.0, 1.25].map((speed) => (
                    <button
                      key={speed}
                      type="button"
                      aria-pressed={Math.abs(settings.autoReciteRate - speed) < 0.05}
                      onClick={() => onChangeAutoRate(speed)}
                      className={`min-h-[34px] rounded-lg px-2 font-mono-num text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                        Math.abs(settings.autoReciteRate - speed) < 0.05
                          ? 'bg-[var(--bg-surface)] text-[var(--accent-emerald-text)] shadow-xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {speed}x
                    </button>
                  ))}
                </div>
              </div>

              {isAutoReciting && (
                <div
                  role="status"
                  className="flex items-center justify-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-center"
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      speakingNow ? 'bg-[var(--accent-emerald-text)] animate-pulse' : 'bg-[var(--accent-gold)]'
                    }`}
                  />
                  <p className="text-xs text-[var(--text-secondary)] truncate">
                    App reciting &ldquo;{activeDhikr.title}&rdquo; &amp; counting ·{' '}
                    <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                      {autoSpokenCount}
                    </span>
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={onToggleAutoRecite}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold text-white whitespace-nowrap cursor-pointer"
                style={{
                  backgroundColor: isAutoReciting
                    ? 'var(--accent-gold)'
                    : 'var(--accent-emerald-btn)',
                }}
              >
                {isAutoReciting ? (
                  <>
                    <Square className="h-4 w-4 fill-current" />
                    Stop App Recite
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4" />
                    Start App Recite &amp; Count
                  </>
                )}
              </button>
            </div>
          )}

          {/* Secondary Utility Actions Row (All Modes) */}
          <div className="grid grid-cols-4 gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={onDecrement}
              disabled={activeDhikr.count <= 0}
              aria-label="Undo last count"
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <Undo2 className="h-3.5 w-3.5 shrink-0" />
              <span>Undo</span>
            </button>

            <button
              type="button"
              onClick={onOpenTargetPicker}
              aria-label="Set custom target count"
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] whitespace-nowrap cursor-pointer"
            >
              <Target className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]" />
              <span className="font-mono-num">
                {activeDhikr.target ? `${activeDhikr.target}` : 'Open'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenSilentScreen}
              aria-label="Open dimmed silent touch screen"
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] whitespace-nowrap cursor-pointer"
            >
              <EyeOff className="h-3.5 w-3.5 shrink-0" />
              <span>Silent</span>
            </button>

            <button
              type="button"
              onClick={onResetCurrent}
              disabled={activeDhikr.count <= 0}
              aria-label="Reset current Dhikr count to zero"
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Companion Panel: Live Sound Calibration + Quick Dhikr Queue + Today Summary */}
      <aside className="hidden lg:flex lg:flex-col lg:gap-5 min-h-0 overflow-y-auto scroll-quiet pr-1">
        {/* Quiet Session Overview */}
        <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <p className="text-xs font-medium text-[var(--text-muted)]">Today&apos;s Recitation</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono-num text-3xl font-semibold text-[var(--text-primary)]">
              {todayCount.toLocaleString()}
            </span>
            <span className="text-xs text-[var(--text-secondary)] font-mono-num">
              {streakDays} {streakDays === 1 ? 'day' : 'days'} streak
            </span>
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Press <span className="font-mono-num font-medium text-[var(--text-secondary)]">Space</span> or tap the ring to count.
          </p>
        </div>

        {/* Sound & Whisper Tuning Card (always handy on desktop when in Sound mode) */}
        {settings.mode === 'sound' && (
          <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Sound &amp; Whisper Calibration
            </h2>
            <SoundCalibrationControls
              settings={settings}
              calibrationPhase={calibrationPhase}
              onUpdateAudio={onUpdateAudio}
              onRunCalibration={onRunCalibration}
            />
          </div>
        )}

        {/* Quick Dhikr Switcher List */}
        <div className="flex-1 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col min-h-[240px]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Dhikr Queue</h2>
            <button
              type="button"
              onClick={onQuickAddDhikr}
              className="flex min-h-[34px] items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-[var(--accent-emerald-text)]" />
              Add Dhikr
            </button>
          </div>

          <div className="flex-1 space-y-1.5 overflow-y-auto scroll-quiet">
            {dhikrs.map((item) => {
              const isSelected = item.id === activeDhikr.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectDhikr(item.id)}
                  className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald-text)]'
                      : 'hover:bg-[var(--bg-surface-muted)] text-[var(--text-primary)]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{item.title}</p>
                    {item.arabic && (
                      <p className="font-arabic text-base text-[var(--text-muted)] truncate" dir="rtl">
                        {item.arabic}
                      </p>
                    )}
                  </div>
                  <span className="font-mono-num text-xs font-medium shrink-0 text-[var(--text-secondary)]">
                    {item.count}/{item.target ?? '∞'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Friendly First-Time Microphone Permission Dialog */}
      {showMicPrompt && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mic-permission-title"
        >
          <div className="w-full max-w-sm rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <h3 id="mic-permission-title" className="text-base font-semibold text-[var(--text-primary)]">
              Allow Microphone for Hands-Free Dhikr
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {settings.mode === 'sound'
                ? 'Universal Sound Detection listens locally on your device for voices, whispers, breaths, or tasbih clicks — completely offline and never recorded.'
                : 'Smart Voice Recognition listens to match your spoken Dhikr phrases and words in real time. Audio is never saved.'}
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={confirmMicPrompt}
                className="min-h-[46px] w-full rounded-xl text-sm font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--accent-emerald-btn)' }}
              >
                Continue &amp; Allow Microphone
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMicPrompt(false);
                  onChangeMode('manual');
                }}
                className="min-h-[44px] w-full rounded-xl bg-[var(--bg-surface-muted)] text-sm font-medium text-[var(--text-primary)] cursor-pointer"
              >
                Use Manual Tap Instead
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface SoundCalibrationControlsProps {
  settings: AppSettings;
  calibrationPhase: CalibrationPhase;
  onUpdateAudio: (patch: Partial<AppSettings['audio']>) => void;
  onRunCalibration: () => void;
}

export const SoundCalibrationControls: React.FC<SoundCalibrationControlsProps> = ({
  settings,
  calibrationPhase,
  onUpdateAudio,
  onRunCalibration,
}) => {
  const isCalibrating = calibrationPhase === 'ambient' || calibrationPhase === 'recite';
  return (
    <div className="space-y-3.5">
      <div>
        <div className="flex items-center justify-between text-xs">
          <label htmlFor="mic-sensitivity-slider" className="font-medium text-[var(--text-primary)]">
            Mic Sensitivity
          </label>
          <span className="font-mono-num text-[var(--text-secondary)]">
            {getSensitivityLabel(settings.audio.sensitivity)} ({Math.round(settings.audio.sensitivity)})
          </span>
        </div>
        <input
          id="mic-sensitivity-slider"
          type="range"
          min={10}
          max={95}
          step={1}
          value={settings.audio.sensitivity}
          onChange={(e) => onUpdateAudio({ sensitivity: Number(e.target.value) })}
          className="tasbih-slider mt-2 w-full"
        />
        <div className="mt-1 flex justify-between text-[11px] text-[var(--text-muted)]">
          <span>Noisy Room</span>
          <span>Normal</span>
          <span>Whisper</span>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs">
          <label htmlFor="pace-cooldown-slider" className="font-medium text-[var(--text-primary)]">
            Pace / Cooldown
          </label>
          <span className="font-mono-num text-[var(--text-secondary)]">
            {(settings.audio.cooldownMs / 1000).toFixed(1)}s gap
          </span>
        </div>
        <input
          id="pace-cooldown-slider"
          type="range"
          min={300}
          max={2500}
          step={100}
          value={settings.audio.cooldownMs}
          onChange={(e) => onUpdateAudio({ cooldownMs: Number(e.target.value) })}
          className="tasbih-slider mt-2 w-full"
        />
        <div className="mt-1 flex justify-between text-[11px] text-[var(--text-muted)]">
          <span>0.3s Rapid</span>
          <span>1.2s Steady</span>
          <span>2.5s Slow</span>
        </div>
      </div>

      <button
        type="button"
        onClick={onRunCalibration}
        disabled={isCalibrating}
        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] disabled:opacity-60 transition-colors cursor-pointer"
      >
        <AudioLines className="h-4 w-4 text-[var(--accent-gold)]" />
        {isCalibrating ? 'Calibrating...' : 'Tap & Say Dhikr Once'}
      </button>
    </div>
  );
};
