import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioCalibrationSettings, RecognitionMode } from '../types';
import {
  CalibrationRecommendation,
  computeCalibration,
  computeRms,
  createSoundDetectorState,
  stepSoundDetector,
} from '../utils/soundDetector';
import {
  createStreamTracker,
  processSpeechSegment,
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

export type CalibrationPhase = 'idle' | 'ambient' | 'recite' | 'done';

export interface RecognitionEngineOptions {
  mode: RecognitionMode;
  aliases: string[];
  speechLang: string;
  audioSettings: AudioCalibrationSettings;
  onCountDetected: (deltaCount: number, deltaWords: number) => void;
  onCalibrationComplete: (cal: CalibrationRecommendation) => void;
  onFallbackToMode: (fallbackMode: RecognitionMode, reason: string) => void;
}

export interface AudioVisualizerFrame {
  level: number; // 0..1
  bars: number[]; // 24 frequency bins normalized 0..1
}

export function useRecognitionEngine({
  mode,
  aliases,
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
  const [sessionWords, setSessionWords] = useState(0);
  const [sessionReps, setSessionReps] = useState(0);
  const [calibrationPhase, setCalibrationPhase] = useState<CalibrationPhase>('idle');

  // High-frequency visualizer frame ref so canvas draws smoothly without 60Hz React re-renders
  const visualizerRef = useRef<AudioVisualizerFrame>({
    level: 0,
    bars: new Array<number>(24).fill(0),
  });

  // Keep latest callbacks & props in refs so active streams never tear down unnecessarily
  const aliasesRef = useRef(aliases);
  aliasesRef.current = aliases;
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

  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const calibrationTimerRef = useRef<number | null>(null);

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
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recognitionRef.current) {
      const rec = recognitionRef.current;
      rec.onend = null;
      rec.onerror = null;
      rec.onresult = null;
      try {
        rec.abort();
      } catch {
        // Ignore already stopped
      }
      recognitionRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    shouldRunRef.current = false;
    stopSpeechEngine();
    stopAudioEngine();
    setIsListening(false);
    setCalibrationPhase('idle');
  }, [stopAudioEngine, stopSpeechEngine]);

  const startAudioStream = useCallback(
    async (enableSoundDetection: boolean) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMicError(
          'Microphone access is unavailable in this browser. You can continue counting smoothly with Manual Tap.'
        );
        onFallbackRef.current('manual', 'Microphone API unavailable');
        return false;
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
        if (!Ctx) {
          throw new Error('Web Audio API unsupported');
        }

        const ctx = new Ctx();
        audioCtxRef.current = ctx;
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }

        const source = ctx.createMediaStreamSource(stream);
        // Bandpass filter isolates human vocal formants, whispers, snaps & bead clicks (120Hz - 3800Hz)
        const highpass = ctx.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.value = 120;

        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = 3800;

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
          const usefulBins = Math.min(freqData.length, 96);
          const binsPerBar = Math.max(1, Math.floor(usefulBins / 24));
          for (let b = 0; b < 24; b++) {
            let acc = 0;
            for (let k = 0; k < binsPerBar; k++) {
              acc += freqData[b * binsPerBar + k] || 0;
            }
            bars[b] = Math.min(1, acc / (binsPerBar * 210));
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

    let tracker = createStreamTracker();

    const launch = () => {
      if (!shouldRunRef.current) return;
      const recognition = new Ctor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = speechLang;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;

      recognition.onstart = () => {
        tracker = createStreamTracker();
        setMicError(null);
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let displayParts: string[] = [];
        let totalDeltaOcc = 0;
        let totalDeltaWords = 0;

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = result[0]?.transcript || '';
          if (transcript.trim()) {
            displayParts.push(transcript.trim());
          }
          const update = processSpeechSegment(tracker, i, transcript, aliasesRef.current);
          tracker = update.nextState;
          totalDeltaOcc += update.deltaOccurrences;
          totalDeltaWords += update.deltaWords;
        }

        if (displayParts.length > 0) {
          const combined = displayParts.join(' ');
          setLiveTranscript(combined.slice(-110));
        }

        if (totalDeltaWords > 0) {
          setSessionWords((prev) => prev + totalDeltaWords);
        }
        if (totalDeltaOcc > 0) {
          setSessionReps((prev) => prev + totalDeltaOcc);
          onCountRef.current(totalDeltaOcc, totalDeltaWords);
        } else if (totalDeltaWords > 0) {
          // Track words spoken even before phrase completes
          onCountRef.current(0, totalDeltaWords);
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setMicError(
            'Microphone permission was denied for voice recognition. Allow mic access or switch to Manual Tap.'
          );
          stopListening();
        } else if (event.error === 'network') {
          setMicError(
            'Speech recognition needs an internet connection. Switched to Universal Sound & Whisper mode (works offline).'
          );
          stopListening();
          onFallbackRef.current('sound', 'Offline fallback');
        }
      };

      // Auto-restart loop so mobile browsers never silently stop after pauses
      recognition.onend = () => {
        if (!shouldRunRef.current) return;
        restartTimerRef.current = window.setTimeout(() => {
          if (shouldRunRef.current) {
            launch();
          }
        }, 180);
      };

      try {
        recognition.start();
      } catch {
        restartTimerRef.current = window.setTimeout(() => {
          if (shouldRunRef.current) launch();
        }, 350);
      }
    };

    launch();
    return true;
  }, [speechLang, stopListening]);

  const startListening = useCallback(async () => {
    setMicError(null);
    stopSpeechEngine();
    stopAudioEngine();

    if (mode === 'manual') {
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
      // Start lightweight audio visualizer stream alongside speech recognition (best-effort)
      const audioOk = await startAudioStream(false);
      if (!audioOk) {
        shouldRunRef.current = false;
        setIsListening(false);
        return;
      }
      const voiceOk = startVoiceEngine();
      setIsListening(voiceOk);
      return;
    }

    if (mode === 'sound') {
      const audioOk = await startAudioStream(true);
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
   * Captures 0.9s of room ambient floor, then 2.2s while user says their Dhikr once,
   * then computes ideal threshold + cooldown pace automatically.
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
      highpass.frequency.value = 120;
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 3800;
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

  // Stop listening cleanly when switching to manual mode or unmounting
  useEffect(() => {
    if (mode === 'manual' && isListening) {
      stopListening();
    }
  }, [mode, isListening, stopListening]);

  // If mode or language changes while actively listening, restart cleanly on the new mode
  const prevModeRef = useRef(mode);
  const prevLangRef = useRef(speechLang);
  useEffect(() => {
    const modeChanged = prevModeRef.current !== mode;
    const langChanged = prevLangRef.current !== speechLang;
    prevModeRef.current = mode;
    prevLangRef.current = speechLang;

    if ((modeChanged || langChanged) && isListening && mode !== 'manual') {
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
    setSessionWords(0);
    setSessionReps(0);
  }, []);

  return {
    speechSupported,
    isListening,
    micError,
    clearMicError: () => setMicError(null),
    liveTranscript,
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
