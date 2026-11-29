import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanTimingString,
  computePrayerProgress,
  formatCountdown,
  formatPrayerTime,
  parseTimeToMinutes,
  PrayerScheduleTimings,
  toAladhanDateParam,
} from './prayerTimes';

const SAMPLE_TIMINGS: PrayerScheduleTimings = {
  Fajr: '05:10 (IST)',
  Sunrise: '06:28 (IST)',
  Dhuhr: '12:20 (IST)',
  Asr: '15:45 (IST)',
  Maghrib: '18:10 (IST)',
  Isha: '19:25 (IST)',
  Imsak: '05:00',
  Midnight: '00:18',
};

test('cleanTimingString strips timezone annotations and pads hours', () => {
  assert.equal(cleanTimingString('05:10 (IST)'), '05:10');
  assert.equal(cleanTimingString('5:04 (+04)'), '05:04');
  assert.equal(cleanTimingString('invalid'), '--:--');
});

test('parseTimeToMinutes and formatPrayerTime handle 12h and 24h formats', () => {
  assert.equal(parseTimeToMinutes('00:05'), 5);
  assert.equal(parseTimeToMinutes('15:45'), 945);
  assert.equal(formatPrayerTime('00:05', '12h'), '12:05 AM');
  assert.equal(formatPrayerTime('05:10 (IST)', '12h'), '5:10 AM');
  assert.equal(formatPrayerTime('12:20', '12h'), '12:20 PM');
  assert.equal(formatPrayerTime('15:45', '12h'), '3:45 PM');
  assert.equal(formatPrayerTime('15:45', '24h'), '15:45');
});

test('computePrayerProgress identifies next prayer mid-afternoon', () => {
  // 14:00 = 50400s -> between Dhuhr (12:20) and Asr (15:45)
  const snap = computePrayerProgress(SAMPLE_TIMINGS, 14 * 3600);
  assert.equal(snap.currentPeriodId, 'Dhuhr');
  assert.equal(snap.nextPrayerId, 'Asr');
  assert.equal(snap.isTomorrowFajr, false);
  assert.equal(snap.remainingSeconds, (15 * 60 + 45 - 14 * 60) * 60);
  assert.ok(snap.passedIds.has('Fajr'));
  assert.ok(snap.passedIds.has('Sunrise'));
  assert.ok(snap.passedIds.has('Dhuhr'));
  assert.ok(!snap.passedIds.has('Asr'));
});

test('computePrayerProgress rolls over to tomorrow Fajr after Isha', () => {
  // 21:00 = 75600s -> after Isha (19:25)
  const snap = computePrayerProgress(SAMPLE_TIMINGS, 21 * 3600);
  assert.equal(snap.currentPeriodId, 'Isha');
  assert.equal(snap.nextPrayerId, 'Fajr');
  assert.equal(snap.isTomorrowFajr, true);
  // 3h to midnight + 5h10m = 8h10m = 29400s
  assert.equal(snap.remainingSeconds, (8 * 60 + 10) * 60);
});

test('computePrayerProgress handles pre-Fajr early morning', () => {
  // 04:00 = 14400s -> before Fajr (05:10)
  const snap = computePrayerProgress(SAMPLE_TIMINGS, 4 * 3600);
  assert.equal(snap.currentPeriodId, 'Isha');
  assert.equal(snap.nextPrayerId, 'Fajr');
  assert.equal(snap.isTomorrowFajr, false);
  assert.equal(snap.remainingSeconds, 70 * 60);
});

test('formatCountdown and toAladhanDateParam produce expected strings', () => {
  assert.equal(formatCountdown(7865), '2h 11m 05s');
  assert.equal(formatCountdown(590), '9m 50s');
  assert.equal(toAladhanDateParam(new Date(2026, 10, 5)), '05-11-2026');
});
