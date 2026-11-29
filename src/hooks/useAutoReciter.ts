import { useCallback, useEffect, useRef, useState } from 'react';
import { DhikrItem } from '../types';
import { resolveAutoRecitePrompt } from '../utils/bookmarks';

export interface AutoReciterOptions {
  dhikr: DhikrItem;
  preferLang: 'arabic' | 'title';
  rate: number; // 0.75 | 1.0 | 1.25
  pauseMs: number; // gap between spoken repetitions
  stopAtTarget: boolean;
  onRepetitionSpoken: () => void;
}

function findBestVoice(lang: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;
  const prefix = lang.split('-')[0].toLowerCase();
  return (
    voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ||
    voices.find((v) => v.default) ||
    voices[0] ||
    null
  );
}

/**
 * One-shot text-to-speech helper for listening to Dhikr or Quran snippets.
 */
export function speakOneShot(text: string, lang = 'ar-SA', rate = 0.92, onEnd?: () => void): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = lang;
    utt.rate = rate;
    const voice = findBestVoice(lang);
    if (voice) utt.voice = voice;
    if (onEnd) {
      utt.onend = onEnd;
      utt.onerror = onEnd;
    }
    window.speechSynthesis.speak(utt);
    return true;
  } catch {
    return false;
  }
}

export function stopAnySpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

/**
 * Guided Auto-Recite & Count Engine:
 * The app recites the active Dhikr aloud using SpeechSynthesis (or a steady guided cadence
 * if speech synthesis voices are unavailable) and automatically increments the counter (+1)
 * on every completed repetition, stopping gently when crossing the target count.
 */
export function useAutoReciter({
  dhikr,
  preferLang,
  rate,
  pauseMs,
  stopAtTarget,
  onRepetitionSpoken,
}: AutoReciterOptions) {
  const ttsSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const [isReciting, setIsReciting] = useState(false);
  const [speakingNow, setSpeakingNow] = useState(false);
  const [sessionSpokenCount, setSessionSpokenCount] = useState(0);

  const runningRef = useRef(false);
  const dhikrRef = useRef(dhikr);
  dhikrRef.current = dhikr;
  const preferLangRef = useRef(preferLang);
  preferLangRef.current = preferLang;
  const rateRef = useRef(rate);
  rateRef.current = rate;
  const pauseMsRef = useRef(pauseMs);
  pauseMsRef.current = pauseMs;
  const stopAtTargetRef = useRef(stopAtTarget);
  stopAtTargetRef.current = stopAtTarget;
  const onRepRef = useRef(onRepetitionSpoken);
  onRepRef.current = onRepetitionSpoken;

  const nextTimerRef = useRef<number | null>(null);
  const watchdogTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
    if (watchdogTimerRef.current !== null) {
      window.clearTimeout(watchdogTimerRef.current);
      watchdogTimerRef.current = null;
    }
  }, []);

  const stopReciting = useCallback(() => {
    runningRef.current = false;
    clearTimers();
    stopAnySpeech();
    setIsReciting(false);
    setSpeakingNow(false);
  }, [clearTimers]);

  const resetSessionSpokenCount = useCallback(() => {
    setSessionSpokenCount(0);
  }, []);

  const scheduleNextCycle = useCallback(() => {
    if (!runningRef.current) return;
    const currentDhikr = dhikrRef.current;

    const prompt = resolveAutoRecitePrompt(currentDhikr, preferLangRef.current, rateRef.current);
    const cycleStartAt = Date.now();
    let settled = false;

    const completeRepetition = () => {
      if (settled) return;
      settled = true;
      clearTimers();
      setSpeakingNow(false);

      if (!runningRef.current) return;

      const beforeCount = dhikrRef.current.count;
      const target = dhikrRef.current.target;
      const afterCount = beforeCount + 1;

      setSessionSpokenCount((c) => c + 1);
      onRepRef.current();

      // Stop gracefully only when crossing the target from below so starting Auto-Recite
      // after a completed cycle still works smoothly instead of silently aborting.
      if (
        stopAtTargetRef.current &&
        target !== null &&
        beforeCount < target &&
        afterCount >= target
      ) {
        runningRef.current = false;
        setIsReciting(false);
        return;
      }

      nextTimerRef.current = window.setTimeout(() => {
        if (runningRef.current) {
          scheduleNextCycle();
        }
      }, Math.max(300, pauseMsRef.current));
    };

    setSpeakingNow(true);

    if (ttsSupported) {
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(prompt.text);
        utt.lang = prompt.lang;
        utt.rate = rateRef.current;
        const voice = findBestVoice(prompt.lang);
        if (voice) {
          utt.voice = voice;
        }

        utt.onend = () => {
          // Guard against browsers that fire instant empty onend (< 250ms) when voices are missing
          const elapsed = Date.now() - cycleStartAt;
          const remaining = prompt.estimatedDurationMs - elapsed;
          if (elapsed < 250 && remaining > 200) {
            clearTimers();
            watchdogTimerRef.current = window.setTimeout(completeRepetition, remaining);
          } else {
            completeRepetition();
          }
        };

        utt.onerror = (ev) => {
          // Ignore intentional cancellations from Stop/mode changes
          if (!runningRef.current || ev.error === 'canceled' || ev.error === 'interrupted') {
            return;
          }
          // Fall back to steady timed cadence rather than counting instantaneously in ~10ms
          const elapsed = Date.now() - cycleStartAt;
          const remaining = Math.max(350, prompt.estimatedDurationMs - elapsed);
          clearTimers();
          watchdogTimerRef.current = window.setTimeout(completeRepetition, remaining);
        };

        window.speechSynthesis.speak(utt);

        // Watchdog fallback in case a mobile browser drops speechSynthesis.onend
        watchdogTimerRef.current = window.setTimeout(
          completeRepetition,
          Math.max(2200, prompt.estimatedDurationMs + 1800)
        );
        return;
      } catch {
        // Fall through to timed guided cadence
      }
    }

    // Fallback timed guided cadence when speechSynthesis is unavailable
    watchdogTimerRef.current = window.setTimeout(completeRepetition, prompt.estimatedDurationMs);
  }, [clearTimers, ttsSupported]);

  const startReciting = useCallback(() => {
    if (runningRef.current) return;
    runningRef.current = true;
    setIsReciting(true);
    scheduleNextCycle();
  }, [scheduleNextCycle]);

  const toggleReciting = useCallback(() => {
    if (runningRef.current) {
      stopReciting();
    } else {
      startReciting();
    }
  }, [startReciting, stopReciting]);

  // Preload browser speech voices when available
  useEffect(() => {
    if (!ttsSupported) return;
    window.speechSynthesis.getVoices();
  }, [ttsSupported]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      runningRef.current = false;
      clearTimers();
      stopAnySpeech();
    };
  }, [clearTimers]);

  return {
    ttsSupported,
    isReciting,
    speakingNow,
    sessionSpokenCount,
    startReciting,
    stopReciting,
    toggleReciting,
    resetSessionSpokenCount,
  };
}
