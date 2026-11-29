import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterBookmarks,
  isBookmarked,
  makeBookmarkId,
  resolveAutoRecitePrompt,
  toggleBookmarkItem,
} from './bookmarks';

test('makeBookmarkId builds deterministic keys for Quran Ayahs, Baiths, Majlisunnoor, and Dhikrs', () => {
  assert.equal(makeBookmarkId('quran', '1', 5), 'quran:1:5');
  assert.equal(makeBookmarkId('quran', '36'), 'quran:36');
  assert.equal(makeBookmarkId('baith', 'baith-burda'), 'baith:baith-burda');
  assert.equal(makeBookmarkId('majlisnoor', 'majlis-badr-refrain'), 'majlisnoor:majlis-badr-refrain');
  assert.equal(makeBookmarkId('dhikr', 'preset-subhanallah'), 'dhikr:preset-subhanallah');
});

test('toggleBookmarkItem adds and removes bookmarks immutably and filters cleanly by kind', () => {
  const b1 = {
    id: makeBookmarkId('quran', '1', 1),
    kind: 'quran' as const,
    refId: '1',
    ayahNumber: 1,
    title: 'Al-Fatiha 1:1',
  };
  const b2 = {
    id: makeBookmarkId('baith', 'baith-burda'),
    kind: 'baith' as const,
    refId: 'baith-burda',
    title: 'Qasida al-Burda',
  };

  const r1 = toggleBookmarkItem([], b1);
  assert.equal(r1.added, true);
  assert.equal(isBookmarked(r1.next, b1.id), true);

  const r2 = toggleBookmarkItem(r1.next, b2);
  assert.equal(r2.added, true);
  assert.equal(r2.next.length, 2);
  assert.equal(filterBookmarks(r2.next, 'quran').length, 1);
  assert.equal(filterBookmarks(r2.next, 'baith').length, 1);
  assert.equal(filterBookmarks(r2.next, 'all').length, 2);

  const r3 = toggleBookmarkItem(r2.next, b1);
  assert.equal(r3.added, false);
  assert.equal(isBookmarked(r3.next, b1.id), false);
  assert.equal(r3.next.length, 1);
});

test('resolveAutoRecitePrompt selects Arabic or Title text cleanly and scales duration with rate', () => {
  const dhikr = { title: 'SubhanAllah', arabic: 'سُبْحَانَ اللَّهِ' };
  const arNormal = resolveAutoRecitePrompt(dhikr, 'arabic', 1.0);
  assert.equal(arNormal.lang, 'ar-SA');
  assert.equal(arNormal.text, 'سُبْحَانَ اللَّهِ');

  const titleFast = resolveAutoRecitePrompt(dhikr, 'title', 1.25);
  assert.equal(titleFast.lang, 'en-US');
  assert.equal(titleFast.text, 'SubhanAllah');

  // Fallback to title if Arabic is empty
  const customNoArabic = resolveAutoRecitePrompt({ title: 'Ya Fattah', arabic: '' }, 'arabic', 1.0);
  assert.equal(customNoArabic.lang, 'en-US');
  assert.equal(customNoArabic.text, 'Ya Fattah');
});
