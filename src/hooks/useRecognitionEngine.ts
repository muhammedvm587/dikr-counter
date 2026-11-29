import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioCalibrationSettings, DhikrItem, RecognitionMode } from '../types';
import {
  CalibrationRecommendation,
  computeCalibration,
  computeRms,
  createSoundDetectorState,
  stepSoundDetector,
} from '../utils/soundDetector';
import {
  createMultiStreamTracker,
  DhikrMatchTarget,
  processMultiSpeechSegment,
} from '../utils/speechMatcher';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onsoundstart?: (() => void) | null;
  onsoundend?: (() => void) | null;
  onspeechstart?: (() => void) | null;
  onspeechend?: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function isLikelyMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

export type CalibrationPhase = 'idle' | 'ambient' | 'recite' | 'done';

export interface RecognitionEngineOptions {
  mode: RecognitionMode;
  dhikrs: DhikrItem[];
  activeDhikrId: string;
  voiceMatchAll: boolean;
  speechLang: string;
  audioSettings: AudioCalibrationSettings;
  onCountDetected: (deltaCount: number, deltaWords: number, matchedDhikrId?: string) => void;
  onCalibrationComplete: (cal: CalibrationRecommendation) => void;
  onFallbackToMode: (fallbackMode: RecognitionMode, reason: string) => void;
}

export interface AudioVisualizerFrame {
  level: number; // 0..1
  bars: number[]; // 24 frequency bins normalized 0..1
}

export function useRecognitionEngine({
  mode,
  dhikrs,
  activeDhikrId,
  voiceMatchAll,
  speechLang,
  audioSettings,
  onCountDetected,
  onCalibrationComplete,
  onFallbackToMode,
}: RecognitionEngineOptions) {
  const speechSupported = !!getSpeechRecognitionCtor();
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [lastMatchedDhikrTitle, setLastMatchedDhikrTitle] = useState<string | null>(null);
  const [sessionWords, setSessionWords] = useState(0);
  const [sessionReps, setSessionReps] = useState(0);
  const [calibrationPhase, setCalibrationPhase] = useState<CalibrationPhase>('idle');

  // High-frequency visualizer frame ref so canvas draws smoothly without 60Hz React re-renders
  const visualizerRef = useRef<AudioVisualizerFrame>({
    level: 0,
    bars: new Array<number>(24).fill(0),
  });

  // Keep latest callbacks & props in refs so active streams never tear down unnecessarily
  const dhikrsRef = useRef(dhikrs);
  dhikrsRef.current = dhikrs;
  const activeDhikrIdRef = useRef(activeDhikrId);
  activeDhikrIdRef.current = activeDhikrId;
  const voiceMatchAllRef = useRef(voiceMatchAll);
  voiceMatchAllRef.current = voiceMatchAll;
  const audioSettingsRef = useRef(audioSettings);
  audioSettingsRef.current = audioSettings;
  const onCountRef = useRef(onCountDetected);
  onCountRef.current = onCountDetected;
  const onCalibrationRef = useRef(onCalibrationComplete);
  onCalibrationRef.current = onCalibrationComplete;
  const onFallbackRef = useRef(onFallbackToMode);
  onFallbackRef.current = onFallbackToMode;

  const shouldRunRef = useRef(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const speechPulseRafRef = useRef<number | null>(null);
  const speechEnergyRef = useRef(0);

  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const calibrationTimerRef = useRef<number | null>(null);

  const stopSpeechPulseLoop = useCallback(() => {
    if (speechPulseRafRef.current !== null) {
      cancelAnimationFrame(speechPulseRafRef.current);
      speechPulseRafRef.current = null;
    }
    speechEnergyRef.current = 0;
  }, []);

  const stopAudioEngine = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (calibrationTimerRef.current !== null) {
      window.clearTimeout(calibrationTimerRef.current);
      calibrationTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    visualizerRef.current = { level: 0, bars: new Array<number>(24).fill(0) };
  }, []);

  const stopSpeechEngine = useCallback(() => {
    stopSpeechPulseLoop();
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recognitionRef.current) {
      const rec = recognitionRef.current;
      rec.onend = null;
      rec.onerror = null;
      rec.onresult = null;
      rec.onsoundstart = null;
      rec.onsoundend = null;
      rec.onspeechstart = null;
      rec.onspeechend = null;
      try {
        rec.abort();
      } catch {
        // Ignore already stopped
      }
      recognitionRef.current = null;
    }
  }, [stopSpeechPulseLoop]);

  const stopListening = useCallback(() => {
    shouldRunRef.current = false;
    stopSpeechEngine();
    stopAudioEngine();
    setIsListening(false);
    setCalibrationPhase('idle');
  }, [stopAudioEngine, stopSpeechEngine]);

  const startSpeechPulseLoop = useCallback(() => {
    stopSpeechPulseLoop();
    const tick = (now: number) => {
      if (!shouldRunRef.current) return;
      // Only drive synthetic speech visualizer when live Web Audio analyser is not active
      if (!audioCtxRef.current) {
        speechEnergyRef.current = Math.max(0.06, speechEnergyRef.current * 0.94);
        const e = speechEnergyRef.current;
        const bars = new Array<number>(24);
        for (let b = 0; b < 24; b++) {
          const wave = 0.55 + 0.45 * Math.sin(now * 0.008 + b * 0.65);
          bars[b] = Math.min(1, e * wave);
        }
        visualizerRef.current = { level: e, bars };
      }
      speechPulseRafRef.current = requestAnimationFrame(tick);
    };
    speechPulseRafRef.current = requestAnimationFrame(tick);
  }, [stopSpeechPulseLoop]);

  const startAudioStream = useCallback(
    async (enableSoundDetection: boolean, silentFail = false) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (!silentFail) {
          setMicError(
            'Microphone access is unavailable in this browser. You can continue counting smoothly with Manual Tap.'
          );
          onFallbackRef.current('manual', 'Microphone API unavailable');
        }
        return false;
      }

      try {
        // Enable hardware Auto Gain Control for soft/whisper voices (>= 65 sensitivity),
        // while keeping it off in noisy rooms so background rumble does not pump up.
        const boostSoftVoices = audioSettingsRef.current.sensitivity >= 65;
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: false,
            autoGainControl: boostSoftVoices,
          },
        });
        // Guard against user stopping listening while browser mic permission prompt was open
        if (!shouldRunRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return false;
        }

        mediaStreamRef.current = stream;

        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) {
          throw new Error('Web Audio API unsupported');
        }

        const ctx = new Ctx();
        audioCtxRef.current = ctx;
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        if (!shouldRunRef.current) {
          stopAudioEngine();
          return false;
        }

        const source = ctx.createMediaStreamSource(stream);
        // Wide vocal bandpass (85Hz - 5500Hz) captures deep bass male voices,
        // normal speech, high-pitched female/child voices, soft whispers & bead clicks.
        const highpass = ctx.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.value = 85;

        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = 5500;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.65;

        source.connect(highpass);
        highpass.connect(lowpass);
        lowpass.connect(analyser);

        const timeData = new Float32Array(analyser.fftSize);
        const freqData = new Uint8Array(analyser.frequencyBinCount);
        let detectorState = createSoundDetectorState(audioSettingsRef.current.noiseFloorRms);

        const tick = () => {
          if (!shouldRunRef.current) return;
          analyser.getFloatTimeDomainData(timeData);
          analyser.getByteFrequencyData(freqData);

          const rms = computeRms(timeData);
          const step = stepSoundDetector(
            detectorState,
            rms,
            performance.now(),
            audioSettingsRef.current
          );
          detectorState = step.nextState;

          // Downsample frequency bins into 24 smooth visualizer bars
          const bars: number[] = new Array(24);
          const usefulBins = Math.min(freqData.length, 112);
          const binsPerBar = Math.max(1, Math.floor(usefulBins / 24));
          for (let b = 0; b < 24; b++) {
            let acc = 0;
            for (let k = 0; k < binsPerBar; k++) {
              acc += freqData[b * binsPerBar + k] || 0;
            }
            bars[b] = Math.min(1, acc / (binsPerBar * 200));
          }

          visualizerRef.current = {
            level: step.levelNormalized,
            bars,
          };

          if (enableSoundDetection && step.triggered) {
            setSessionReps((prev) => prev + 1);
            onCountRef.current(1, 1);
          }

          rafRef.current = requestAnimationFrame(tick);
        };

        rafRef.current = requestAnimationFrame(tick);
        return true;
      } catch (err) {
        if (!silentFail) {
          const errName = err instanceof Error ? err.name : '';
          if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
            setMicError(
              'Microphone access was blocked. Allow microphone permission in your browser settings, or use Manual Tap below.'
            );
          } else if (errName === 'NotFoundError') {
            setMicError(
              'No microphone was detected on this device. Switched to Manual Tap so you can count right away.'
            );
            onFallbackRef.current('manual', 'No microphone found');
          } else {
            setMicError(
              'Could not access the microphone right now. You can continue counting with Manual Tap.'
            );
          }
        }
        stopAudioEngine();
        return false;
      }
    },
    [stopAudioEngine]
  );

  const startVoiceEngine = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicError(
        'Speech recognition is not available in this browser. Switched to Universal Sound & Whisper mode (works offline).'
      );
      onFallbackRef.current('sound', 'SpeechRecognition unsupported');
      return false;
    }

    let tracker = createMultiStreamTracker();
    let consecutiveErrors = 0;
    startSpeechPulseLoop();

    const launch = () => {
      if (!shouldRunRef.current) return;
      const recognition = new Ctor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = speechLang;
      // Evaluate top 5 speech alternatives so soft, deep, high-pitched, fast, and accented voices match reliably
      recognition.maxAlternatives = 5;
      recognitionRef.current = recognition;

      recognition.onstart = () => {
        tracker = createMultiStreamTracker();
        consecutiveErrors = 0;
        speechEnergyRef.current = 0.22;
        setMicError(null);
      };

      recognition.onsoundstart = () => {
        speechEnergyRef.current = Math.max(speechEnergyRef.current, 0.45);
      };

      recognition.onspeechstart = () => {
        speechEnergyRef.current = Math.max(speechEnergyRef.current, 0.68);
      };

      recognition.onspeechend = () => {
        speechEnergyRef.current = 0.16;
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        speechEnergyRef.current = 0.78;
        const displayParts: string[] = [];
        const aggregatedDeltas: Record<string, number> = {};
        let totalDeltaOcc = 0;
        let totalDeltaWords = 0;
        let lastMatchedId: string | null = null;

        const allDhikrs = dhikrsRef.current;
        const preferredId = activeDhikrIdRef.current;
        const targets: DhikrMatchTarget[] = voiceMatchAllRef.current
          ? allDhikrs
          : allDhikrs.filter((d) => d.id === preferredId);

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const alternatives: string[] = [];
          for (let a = 0; a < result.length; a++) {
            const altText = result[a]?.transcript?.trim();
            if (altText) alternatives.push(altText);
          }
          if (alternatives.length === 0) continue;

          const update = processMultiSpeechSegment(
            tracker,
            i,
            alternatives,
            targets,
            preferredId
          );
          tracker = update.nextState;

          if (update.bestTranscript) {
            displayParts.push(update.bestTranscript);
          }

          for (const [dhikrId, delta] of Object.entries(update.deltasByDhikrId)) {
            aggregatedDeltas[dhikrId] = (aggregatedDeltas[dhikrId] ?? 0) + delta;
          }
          totalDeltaOcc += update.totalDeltaOccurrences;
          totalDeltaWords += update.deltaWords;
          if (update.lastMatchedDhikrId) {
            lastMatchedId = update.lastMatchedDhikrId;
          }
        }

        if (displayParts.length > 0) {
          const combined = displayParts.join(' ');
          setLiveTranscript(combined.slice(-110));
        }

        if (totalDeltaWords > 0) {
          setSessionWords((prev) => prev + totalDeltaWords);
        }

        if (totalDeltaOcc > 0) {
          speechEnergyRef.current = 0.95;
          setSessionReps((prev) => prev + totalDeltaOcc);

          const matchedEntries = Object.entries(aggregatedDeltas);
          let remainingWords = totalDeltaWords;

          matchedEntries.forEach(([dhikrId, delta], idx) => {
            const wordShare =
              idx === matchedEntries.length - 1
                ? remainingWords
                : Math.round((totalDeltaWords * delta) / totalDeltaOcc);
            remainingWords = Math.max(0, remainingWords - wordShare);
            onCountRef.current(delta, wordShare, dhikrId);
          });

          if (lastMatchedId) {
            const matchedItem = allDhikrs.find((d) => d.id === lastMatchedId);
            if (matchedItem) {
              setLastMatchedDhikrTitle(matchedItem.title);
            }
          }
        } else if (totalDeltaWords > 0) {
          // Track words spoken even before a pretyped phrase finishes
          onCountRef.current(0, totalDeltaWords);
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setMicError(
            'Microphone permission was denied for voice recognition. Allow mic access or switch to Manual Tap.'
          );
          stopListening();
        } else if (event.error === 'audio-capture') {
          // Release any concurrent Web Audio visualizer stream so SpeechRecognition gets exclusive mic access
          stopAudioEngine();
          consecutiveErrors += 1;
          if (consecutiveErrors >= 3) {
            setMicError(
              'Could not capture microphone audio for speech recognition. Switched to Universal Sound & Whisper mode.'
            );
            stopListening();
            onFallbackRef.current('sound', 'Audio capture fallback');
          }
        } else if (event.error === 'network') {
          setMicError(
            'Speech recognition needs an internet connection. Switched to Universal Sound & Whisper mode (works offline).'
          );
          stopListening();
          onFallbackRef.current('sound', 'Offline fallback');
        }
      };

      // Resilient auto-restart loop so mobile & desktop browsers never silently stop after pauses
      recognition.onend = () => {
        if (!shouldRunRef.current) return;
        const backoff = Math.min(1200, 120 + consecutiveErrors * 220);
        restartTimerRef.current = window.setTimeout(() => {
          if (shouldRunRef.current) {
            launch();
          }
        }, backoff);
      };

      try {
        recognition.start();
      } catch {
        restartTimerRef.current = window.setTimeout(() => {
          if (shouldRunRef.current) launch();
        }, 320);
      }
    };

    launch();
    return true;
  }, [speechLang, startSpeechPulseLoop, stopAudioEngine, stopListening]);

  const startListening = useCallback(async () => {
    setMicError(null);
    stopSpeechEngine();
    stopAudioEngine();

    if (mode === 'manual' || mode === 'auto') {
      setIsListening(false);
      return;
    }

    shouldRunRef.current = true;

    if (mode === 'voice') {
      if (!getSpeechRecognitionCtor()) {
        shouldRunRef.current = false;
        setMicError(
          'Speech recognition is unavailable on this browser. Automatically switched to Universal Sound & Whisper mode.'
        );
        onFallbackRef.current('sound', 'Unsupported browser');
        return;
      }
      // Launch SpeechRecognition FIRST so mobile browsers never encounter getUserMedia mic contention
      const voiceOk = startVoiceEngine();
      setIsListening(voiceOk);

      // On desktop browsers, attach a non-blocking live spectrum visualizer alongside SpeechRecognition
      if (voiceOk && !isLikelyMobileDevice()) {
        void startAudioStream(false, true);
      }
      return;
    }

    if (mode === 'sound') {
      const audioOk = await startAudioStream(true, false);
      if (!audioOk) {
        shouldRunRef.current = false;
        setIsListening(false);
        return;
      }
      setIsListening(true);
    }
  }, [mode, startAudioStream, startVoiceEngine, stopAudioEngine, stopSpeechEngine]);

  /**
   * Quick Calibration: "Tap & Say Dhikr Once"
   * Captures 0.8s of room ambient floor, then 2.2s while user says their Dhikr once,
   * then computes ideal threshold + cooldown pace automatically for any voice type.
   */
  const runQuickCalibration = useCallback(async () => {
    setMicError(null);
    stopListening();

    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError('Microphone access is unavailable for calibration in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      mediaStreamRef.current = stream;

      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) throw new Error('Web Audio unsupported');

      const ctx = new Ctx();
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') await ctx.resume();

      const source = ctx.createMediaStreamSource(stream);
      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 85;
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 5500;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;

      source.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(analyser);

      const timeData = new Float32Array(analyser.fftSize);
      const ambientSamples: number[] = [];
      const speechSamples: number[] = [];

      setCalibrationPhase('ambient');

      const sampleInterval = 50;
      const ambientTicks = 16; // 800ms ambient noise sample
      const reciteTicks = 44; // 2200ms dhikr recitation sample
      let tickCount = 0;

      const stepCalibration = () => {
        analyser.getFloatTimeDomainData(timeData);
        const rms = computeRms(timeData);
        visualizerRef.current = {
          level: Math.min(1, rms * 10),
          bars: new Array(24).fill(Math.min(1, rms * 8)),
        };

        if (tickCount < ambientTicks) {
          ambientSamples.push(rms);
        } else {
          if (tickCount === ambientTicks) {
            setCalibrationPhase('recite');
          }
          speechSamples.push(rms);
        }

        tickCount += 1;
        if (tickCount < ambientTicks + reciteTicks) {
          calibrationTimerRef.current = window.setTimeout(stepCalibration, sampleInterval);
        } else {
          const result = computeCalibration(ambientSamples, speechSamples, sampleInterval);
          stopAudioEngine();
          onCalibrationRef.current(result);
          setCalibrationPhase('done');
          calibrationTimerRef.current = window.setTimeout(() => {
            setCalibrationPhase('idle');
          }, 2200);
        }
      };

      stepCalibration();
    } catch {
      stopAudioEngine();
      setCalibrationPhase('idle');
      setMicError(
        'Microphone permission is required for Quick Calibration. Please allow mic access or adjust the sliders manually.'
      );
    }
  }, [stopAudioEngine, stopListening]);

  // Stop listening cleanly and clear stale mic notices when switching to manual or auto-recite mode
  useEffect(() => {
    if (mode === 'manual' || mode === 'auto') {
      if (isListening) {
        stopListening();
      }
      setMicError(null);
    }
  }, [mode, isListening, stopListening]);

  // If mode or language changes while actively listening, restart cleanly on the new setting
  const prevModeRef = useRef(mode);
  const prevLangRef = useRef(speechLang);
  useEffect(() => {
    const modeChanged = prevModeRef.current !== mode;
    const langChanged = prevLangRef.current !== speechLang;
    prevModeRef.current = mode;
    prevLangRef.current = speechLang;

    if ((modeChanged || langChanged) && isListening && mode !== 'manual' && mode !== 'auto') {
      startListening();
    }
  }, [mode, speechLang, isListening, startListening]);

  useEffect(() => {
    return () => {
      shouldRunRef.current = false;
      stopSpeechEngine();
      stopAudioEngine();
    };
  }, [stopAudioEngine, stopSpeechEngine]);

  const resetSessionMetrics = useCallback(() => {
    setLiveTranscript('');
    setLastMatchedDhikrTitle(null);
    setSessionWords(0);
    setSessionReps(0);
  }, []);

  return {
    speechSupported,
    isListening,
    micError,
    clearMicError: () => setMicError(null),
    liveTranscript,
    lastMatchedDhikrTitle,
    sessionWords,
    sessionReps,
    calibrationPhase,
    visualizerRef,
    startListening,
    stopListening,
    runQuickCalibration,
    resetSessionMetrics,
  };
}
