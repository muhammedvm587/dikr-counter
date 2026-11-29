import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDailyStreak,
  findMostActiveDhikr,
  getLast7DaysSeries,
  mergeMissingDefaultDhikrs,
  recordDailyDecrement,
  recordDailyIncrement,
  reorderList,
  shiftDateKey,
} from './stats';
import { DEFAULT_DHIKRS, DEFAULT_SETTINGS, type DailyRecord } from '../types';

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

test('all Kerala Sunni DEFAULT_DHIKRS obey Firestore security rule field limits', () => {
  assert.ok(DEFAULT_DHIKRS.length >= 20);
  assert.equal(DEFAULT_SETTINGS.quranArabicOnly, true);
  const seenIds = new Set<string>();
  for (const d of DEFAULT_DHIKRS) {
    assert.ok(!seenIds.has(d.id), `Duplicate preset id: ${d.id}`);
    seenIds.add(d.id);
    assert.match(d.id, /^[a-zA-Z0-9_-]+$/);
    assert.ok(d.title.length >= 1 && d.title.length <= 120, `Title too long: ${d.id}`);
    assert.ok(d.arabic.length >= 1 && d.arabic.length <= 300, `Arabic too long (${d.arabic.length}): ${d.id}`);
    assert.ok(d.meaning.length <= 300, `Meaning too long (${d.meaning.length}): ${d.id}`);
    assert.ok(d.aliases.length >= 1 && d.aliases.length <= 20, `Aliases invalid: ${d.id}`);
    for (const a of d.aliases) {
      assert.ok(a.length <= 120, `Alias too long: ${d.id}`);
    }
  }
});

test('mergeMissingDefaultDhikrs appends new Kerala Sunni presets without losing user counts or custom Dhikrs', () => {
  const existing = [
    { ...DEFAULT_DHIKRS[0], count: 17, totalCompleted: 99 },
    {
      id: 'custom-mine',
      title: 'My Custom Dua',
      arabic: 'رَبَّنَا آتِنَا',
      meaning: '',
      aliases: ['rabbana'],
      target: 33,
      count: 5,
      totalCompleted: 5,
    },
  ];
  const merged = mergeMissingDefaultDhikrs(existing);
  assert.equal(merged.length, DEFAULT_DHIKRS.length + 1);
  assert.equal(merged[0].count, 17);
  assert.equal(merged[0].totalCompleted, 99);
  assert.equal(merged[1].id, 'custom-mine');
  assert.ok(merged.some((d) => d.id === 'preset-salat-nariyyah'));
  assert.ok(merged.some((d) => d.id === 'preset-yalatif'));
});

test('recordDailyDecrement decrements daily count and byDhikr cleanly and clamps at zero', () => {
  let history: Record<string, DailyRecord> = {};
  history = recordDailyIncrement(history, 'preset-subhanallah', 3, 3, '2026-11-28');
  assert.equal(history['2026-11-28'].count, 3);
  assert.equal(history['2026-11-28'].byDhikr['preset-subhanallah'], 3);

  history = recordDailyDecrement(history, 'preset-subhanallah', 1, 1, '2026-11-28');
  assert.equal(history['2026-11-28'].count, 2);
  assert.equal(history['2026-11-28'].byDhikr['preset-subhanallah'], 2);

  history = recordDailyDecrement(history, 'preset-subhanallah', 5, 5, '2026-11-28');
  assert.equal(history['2026-11-28'].count, 0);
  assert.equal(history['2026-11-28'].words, 0);
  assert.equal(history['2026-11-28'].byDhikr['preset-subhanallah'], undefined);
});

test('findMostActiveDhikr prioritizes today activity, then session, then lifetime, then active fallback', () => {
  const list = DEFAULT_DHIKRS.slice(0, 3).map((d) => ({ ...d, count: 0, totalCompleted: 0 }));

  // 1. Fresh state -> falls back to activeDhikrId
  const fresh = findMostActiveDhikr(list, {}, '2026-11-28', list[1].id);
  assert.equal(fresh.dhikr.id, list[1].id);
  assert.equal(fresh.reason, 'active');

  // 2. Lifetime only -> picks highest lifetime
  list[2].totalCompleted = 40;
  const lifetime = findMostActiveDhikr(list, {}, '2026-11-28', list[0].id);
  assert.equal(lifetime.dhikr.id, list[2].id);
  assert.equal(lifetime.reason, 'lifetime');

  // 3. Active session count -> overrides lifetime
  list[0].count = 12;
  const session = findMostActiveDhikr(list, {}, '2026-11-28', list[1].id);
  assert.equal(session.dhikr.id, list[0].id);
  assert.equal(session.reason, 'session');

  // 4. Today's dailyHistory activity -> overrides session
  const history = recordDailyIncrement({}, list[1].id, 19, 19, '2026-11-28');
  const today = findMostActiveDhikr(list, history, '2026-11-28', list[0].id);
  assert.equal(today.dhikr.id, list[1].id);
  assert.equal(today.todayCountForDhikr, 19);
  assert.equal(today.reason, 'today');
});

