import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCalibration,
  computeRms,
  createSoundDetectorState,
  sensitivityToThreshold,
  stepSoundDetector,
} from './soundDetector';

test('computeRms calculates root-mean-square correctly', () => {
  assert.equal(computeRms([0, 0, 0, 0]), 0);
  assert.ok(Math.abs(computeRms([0.5, -0.5, 0.5, -0.5]) - 0.5) < 1e-6);
});

test('higher sensitivity produces lower onset threshold', () => {
  const whisperThreshold = sensitivityToThreshold(90, 0.005);
  const normalThreshold = sensitivityToThreshold(50, 0.005);
  const noisyThreshold = sensitivityToThreshold(15, 0.005);
  assert.ok(whisperThreshold < normalThreshold);
  assert.ok(normalThreshold < noisyThreshold);
});

test('counts multi-syllable utterance once within cooldown, then re-arms after silence', () => {
  const config = { sensitivity: 65, cooldownMs: 800, noiseFloorRms: 0.01 };
  let state = createSoundDetectorState(0.01);

  // Quiet frame -> no trigger
  let res = stepSoundDetector(state, 0.008, 100, config);
  assert.equal(res.triggered, false);
  state = res.nextState;

  // First syllable onset -> triggers
  res = stepSoundDetector(state, 0.14, 200, config);
  assert.equal(res.triggered, true);
  state = res.nextState;

  // Dip & second syllable within 800ms cooldown -> suppressed
  res = stepSoundDetector(state, 0.005, 350, config);
  state = res.nextState;
  res = stepSoundDetector(state, 0.005, 400, config);
  state = res.nextState;
  res = stepSoundDetector(state, 0.15, 550, config);
  assert.equal(res.triggered, false);
  state = res.nextState;

  // Silence release, then next dhikr after cooldown (> 1000ms) -> triggers
  res = stepSoundDetector(state, 0.004, 800, config);
  state = res.nextState;
  res = stepSoundDetector(state, 0.004, 900, config);
  state = res.nextState;
  res = stepSoundDetector(state, 0.14, 1150, config);
  assert.equal(res.triggered, true);
});

test('computeCalibration returns sensible threshold and phrase-based cooldown', () => {
  const ambient = Array(20).fill(0.01);
  // 14 frames (~700ms) of vocal energy at ~0.09 RMS
  const speech = [
    ...Array(5).fill(0.01),
    ...Array(14).fill(0.09),
    ...Array(10).fill(0.01),
  ];
  const cal = computeCalibration(ambient, speech, 50);
  assert.ok(cal.sensitivity >= 30 && cal.sensitivity <= 95);
  assert.ok(cal.cooldownMs >= 650 && cal.cooldownMs <= 1050);
  assert.ok(cal.noiseFloorRms >= 0.01 && cal.noiseFloorRms <= 0.02);
});
