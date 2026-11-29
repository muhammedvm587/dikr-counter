import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bearingToCardinal,
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
  computeShortestTurnAngle,
  findNearestCityLabel,
  isAlignedWithQibla,
  isAtKaaba,
  unwrapAngle,
} from './qibla';

test('calculateQiblaBearing matches known global bearings accurately', () => {
  // New York -> ~58.5 deg (ENE)
  const ny = calculateQiblaBearing(40.7128, -74.006);
  assert.ok(ny > 57 && ny < 60, `Expected NY bearing ~58.5, got ${ny}`);

  // London -> ~119 deg (ESE)
  const london = calculateQiblaBearing(51.5074, -0.1278);
  assert.ok(london > 117 && london < 121, `Expected London bearing ~119, got ${london}`);

  // Jakarta -> ~295 deg (WNW)
  const jakarta = calculateQiblaBearing(-6.2088, 106.8456);
  assert.ok(jakarta > 293 && jakarta < 297, `Expected Jakarta bearing ~295, got ${jakarta}`);

  // Kochi -> ~292.9 deg (WNW)
  const kochi = calculateQiblaBearing(9.9312, 76.2673);
  assert.ok(kochi > 291 && kochi < 295, `Expected Kochi bearing ~292.9, got ${kochi}`);

  // Madinah -> ~176.5 deg (S)
  const madinah = calculateQiblaBearing(24.4672, 39.6111);
  assert.ok(madinah > 174 && madinah < 179, `Expected Madinah bearing ~176.5, got ${madinah}`);

  // Dubai -> ~258.5 deg (WSW)
  const dubai = calculateQiblaBearing(25.2048, 55.2708);
  assert.ok(dubai > 256 && dubai < 261, `Expected Dubai bearing ~258.5, got ${dubai}`);
});

test('calculateDistanceToKaabaKm and isAtKaaba return accurate results', () => {
  assert.equal(calculateDistanceToKaabaKm(21.422487, 39.826206), 0);
  assert.equal(isAtKaaba(21.422487, 39.826206), true);
  assert.equal(isAtKaaba(9.9312, 76.2673), false);

  const londonDist = calculateDistanceToKaabaKm(51.5074, -0.1278);
  assert.ok(londonDist > 4750 && londonDist < 4850, `Expected London distance ~4795km, got ${londonDist}`);

  const kochiDist = calculateDistanceToKaabaKm(9.9312, 76.2673);
  assert.ok(kochiDist > 4050 && kochiDist < 4180, `Expected Kochi distance ~4119km, got ${kochiDist}`);
});

test('computeShortestTurnAngle handles wrap-around cleanly', () => {
  assert.equal(computeShortestTurnAngle(5, 355), 10);
  assert.equal(computeShortestTurnAngle(355, 5), -10);
  assert.equal(computeShortestTurnAngle(120, 120), 0);
  assert.equal(isAlignedWithQibla(3), true);
  assert.equal(isAlignedWithQibla(-4.9), true);
  assert.equal(isAlignedWithQibla(8), false);
});

test('unwrapAngle avoids 359 -> 0 degree compass whip-around', () => {
  assert.equal(unwrapAngle(359, 1), 361);
  assert.equal(unwrapAngle(1, 359), -1);
  assert.equal(unwrapAngle(-355, 5), -355);
  assert.equal(unwrapAngle(10, 25), 25);
});

test('bearingToCardinal maps 16-point compass angles cleanly', () => {
  assert.equal(bearingToCardinal(0), 'N');
  assert.equal(bearingToCardinal(90), 'E');
  assert.equal(bearingToCardinal(292.9), 'WNW');
  assert.equal(bearingToCardinal(119), 'ESE');
  assert.equal(bearingToCardinal(58.5), 'ENE');
});

test('findNearestCityLabel resolves nearby cities offline and falls back to coordinates', () => {
  assert.equal(findNearestCityLabel(9.9312, 76.2673), 'Kochi, India');
  assert.equal(findNearestCityLabel(21.4225, 39.8262), 'Makkah, Saudi Arabia');
  assert.equal(findNearestCityLabel(0.1234, 0.5678), 'GPS (0.12°, 0.57°)');
});
