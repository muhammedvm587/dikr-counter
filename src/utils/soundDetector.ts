/**
 * Pure Web Audio sound, whisper, breath, snap & tasbih bead-click detector
 * for Mode B (Universal Sound & Whisper Detection — works offline on all browsers).
 */

export interface SoundDetectorConfig {
  /** 0..100 sensitivity (higher = detects quieter whispers) */
  sensitivity: number;
  /** Minimum milliseconds between counted phrases (300..2500) */
  cooldownMs: number;
  /** Calibrated ambient noise floor RMS (0..0.25) */
  noiseFloorRms: number;
}

export interface SoundDetectorState {
  /** Whether the sound level is currently above the release threshold */
  isActiveSound: boolean;
  /** Timestamp (ms) of the last counted trigger */
  lastTriggerAt: number;
  /** Timestamp (ms) of the previous audio frame */
  lastFrameAt: number;
  /** Smoothed RMS envelope */
  smoothedRms: number;
  /** Adaptive baseline noise floor */
  adaptiveFloor: number;
}

export function createSoundDetectorState(initialFloor = 0.012): SoundDetectorState {
  return {
    isActiveSound: false,
    lastTriggerAt: -Infinity,
    lastFrameAt: -Infinity,
    smoothedRms: 0,
    adaptiveFloor: initialFloor,
  };
}

/**
 * Calculates root-mean-square (RMS) energy from time-domain PCM audio samples (-1..1).
 */
export function computeRms(samples: ArrayLike<number>): number {
  if (!samples || samples.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i];
    sumSq += v * v;
  }
  return Math.sqrt(sumSq / samples.length);
}

/**
 * Converts user-facing sensitivity (0..100) + ambient noise floor into an RMS onset threshold.
 * 100 (Whisper) -> ~0.008 above noise floor
 * 50  (Normal)  -> ~0.042 above noise floor
 * 0   (Noisy)   -> ~0.16 above noise floor
 */
export function sensitivityToThreshold(sensitivity: number, noiseFloorRms = 0.01): number {
  const clamped = Math.max(0, Math.min(100, sensitivity));
  const norm = (100 - clamped) / 100; // 0 (most sensitive) .. 1 (least sensitive)
  // Exponential curve feels much more natural to human perception of loudness (dB)
  const baseThreshold = 0.007 * Math.pow(24, norm);
  return Math.max(baseThreshold, noiseFloorRms * 1.65 + 0.004);
}

/**
 * Converts a target threshold back to a sensitivity slider value (0..100).
 */
export function thresholdToSensitivity(targetThreshold: number): number {
  const clamped = Math.max(0.007, Math.min(0.18, targetThreshold));
  const norm = Math.log(clamped / 0.007) / Math.log(24);
  return Math.round(Math.max(5, Math.min(98, 100 - norm * 100)));
}

export interface SoundStepResult {
  triggered: boolean;
  levelNormalized: number; // 0..1 for visualizer ring
  threshold: number;
  nextState: SoundDetectorState;
}

/**
 * Processes one frame of RMS audio energy and decides whether a distinct vocal phrase,
 * whisper, breath, snap, or bead click occurred.
 */
export function stepSoundDetector(
  state: SoundDetectorState,
  rms: number,
  nowMs: number,
  config: SoundDetectorConfig
): SoundStepResult {
  // Framerate-independent attack/release envelope smoothing (consistent across 30Hz/60Hz/120Hz)
  const dtMs =
    Number.isFinite(state.lastFrameAt) && nowMs > state.lastFrameAt
      ? Math.min(500, nowMs - state.lastFrameAt)
      : 16;
  const tauMs = rms > state.smoothedRms ? 22 : 75;
  const alpha = 1 - Math.exp(-dtMs / tauMs);
  const smoothedRms = state.smoothedRms * (1 - alpha) + rms * alpha;

  // Slowly adapt ambient floor only when quiet
  let adaptiveFloor = state.adaptiveFloor;
  if (!state.isActiveSound && smoothedRms < Math.max(config.noiseFloorRms * 1.4, 0.025)) {
    adaptiveFloor = adaptiveFloor * 0.97 + smoothedRms * 0.03;
  }

  const effectiveFloor = Math.max(config.noiseFloorRms, adaptiveFloor);
  const onsetThreshold = sensitivityToThreshold(config.sensitivity, effectiveFloor);
  const releaseThreshold = onsetThreshold * 0.62;

  let isActiveSound = state.isActiveSound;
  let lastTriggerAt = state.lastTriggerAt;
  let triggered = false;

  if (!isActiveSound) {
    if (smoothedRms >= onsetThreshold) {
      isActiveSound = true;
      if (nowMs - lastTriggerAt >= config.cooldownMs) {
        triggered = true;
        lastTriggerAt = nowMs;
      }
    }
  } else {
    if (smoothedRms <= releaseThreshold) {
      isActiveSound = false;
    }
  }

  // Normalized level (0..1) relative to threshold so visualizer pulses smoothly even for whispers
  const levelNormalized = Math.max(0, Math.min(1, smoothedRms / Math.max(onsetThreshold * 2.2, 0.02)));

  return {
    triggered,
    levelNormalized,
    threshold: onsetThreshold,
    nextState: {
      isActiveSound,
      lastTriggerAt,
      lastFrameAt: nowMs,
      smoothedRms,
      adaptiveFloor,
    },
  };
}

export interface CalibrationRecommendation {
  sensitivity: number;
  cooldownMs: number;
  noiseFloorRms: number;
  peakRms: number;
}

/**
 * Computes optimal sensitivity and cooldown pace from a user's quick calibration sample:
 * - ambientSamples: RMS frames recorded during 1s of silence
 * - speechSamples: RMS frames recorded while user says the Dhikr once
 * - sampleIntervalMs: milliseconds between frames (e.g., 50ms)
 */
export function computeCalibration(
  ambientSamples: number[],
  speechSamples: number[],
  sampleIntervalMs = 50
): CalibrationRecommendation {
  const ambientAvg =
    ambientSamples.length > 0
      ? ambientSamples.reduce((a, b) => a + b, 0) / ambientSamples.length
      : 0.01;
  const ambientPeak = ambientSamples.length > 0 ? Math.max(...ambientSamples) : 0.015;
  const noiseFloorRms = Math.min(0.12, Math.max(0.004, ambientAvg * 1.15));

  const peakRms = speechSamples.length > 0 ? Math.max(...speechSamples) : 0.06;
  // Place threshold cleanly between ambient peak and speech peak
  const midpoint = ambientPeak + (peakRms - ambientPeak) * 0.34;
  const recommendedThreshold = Math.max(noiseFloorRms * 1.7 + 0.004, midpoint);
  const sensitivity = thresholdToSensitivity(recommendedThreshold);

  // Measure phrase active duration (frames above 30% of peak over noise floor)
  const activityLine = noiseFloorRms + Math.max(0.008, (peakRms - noiseFloorRms) * 0.28);
  let firstIdx = -1;
  let lastIdx = -1;
  for (let i = 0; i < speechSamples.length; i++) {
    if (speechSamples[i] >= activityLine) {
      if (firstIdx === -1) firstIdx = i;
      lastIdx = i;
    }
  }

  const phraseDurationMs =
    firstIdx !== -1 && lastIdx >= firstIdx
      ? (lastIdx - firstIdx + 1) * sampleIntervalMs
      : 650;

  // Set cooldown slightly under full phrase + pause so rhythmic recitation flows naturally
  const rawCooldown = Math.round((phraseDurationMs * 0.9 + 180) / 50) * 50;
  const cooldownMs = Math.max(350, Math.min(2200, rawCooldown));

  return {
    sensitivity,
    cooldownMs,
    noiseFloorRms: Number(noiseFloorRms.toFixed(4)),
    peakRms: Number(peakRms.toFixed(4)),
  };
}

export function getSensitivityLabel(sensitivity: number): string {
  if (sensitivity >= 78) return 'Whisper / Breath';
  if (sensitivity >= 56) return 'Soft Voice';
  if (sensitivity >= 32) return 'Normal Voice';
  return 'Noisy Room';
}
