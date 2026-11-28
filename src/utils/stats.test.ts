import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDailyStreak,
  getLast7DaysSeries,
  recordDailyIncrement,
  reorderList,
  shiftDateKey,
} from './stats';
import type { DailyRecord } from '../types';

test('shiftDateKey shifts dates across month boundaries accurately', () => {
  assert.equal(shiftDateKey('2026-03-01', -1), '2026-02-28');
  assert.equal(shiftDateKey('2026-11-28', -6), '2026-11-22');
});

test('calculateDailyStreak counts consecutive active days and respects yesterday grace', () => {
  const history: Record<string, DailyRecord> = {
    '2026-11-26': { date: '2026-11-26', count: 33, words: 33, byDhikr: {} },
    '2026-11-27': { date: '2026-11-27', count: 66, words: 66, byDhikr: {} },
  };
  // Today (28th) has 0 so far, but yesterday + day before were active -> streak 2
  assert.equal(calculateDailyStreak(history, '2026-11-28'), 2);

  // Add today -> streak 3
  const updated = recordDailyIncrement(history, 'preset-subhanallah', 10, 10, '2026-11-28');
  assert.equal(calculateDailyStreak(updated, '2026-11-28'), 3);

  // Skip a day -> streak resets to 0
  assert.equal(calculateDailyStreak(history, '2026-11-29'), 0);
});

test('getLast7DaysSeries returns 7 ordered bars with accurate heights', () => {
  let history: Record<string, DailyRecord> = {};
  history = recordDailyIncrement(history, 'a', 100, 100, '2026-11-28');
  history = recordDailyIncrement(history, 'a', 50, 50, '2026-11-27');

  const bars = getLast7DaysSeries(history, '2026-11-28');
  assert.equal(bars.length, 7);
  assert.equal(bars[6].dateKey, '2026-11-28');
  assert.equal(bars[6].isToday, true);
  assert.equal(bars[6].heightPct, 100);
  assert.equal(bars[5].heightPct, 50);
  assert.equal(bars[0].count, 0);
  assert.equal(bars[0].heightPct, 0);
});

test('reorderList moves items cleanly without mutating original array', () => {
  const original = ['a', 'b', 'c', 'd'];
  const moved = reorderList(original, 2, 0);
  assert.deepEqual(moved, ['c', 'a', 'b', 'd']);
  assert.deepEqual(original, ['a', 'b', 'c', 'd']);
});
