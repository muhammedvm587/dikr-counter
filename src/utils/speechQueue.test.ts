import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALAFASY_RECITER_NAME,
  BAITH_COLLECTION,
  getAlafasyAyahUrl,
  MAJLISUNNOOR_SECTIONS,
  OFFLINE_QURAN_SURAHS,
  QURAN_SURAH_META,
  RATIB_AL_HADDAD_SECTIONS,
} from '../data/islamicLibrary';
import { DEFAULT_DHIKRS } from '../types';
import {
  buildAyatAlKursiTrack,
  buildBaithQueue,
  buildDhikrQueue,
  buildMajlisQueue,
  buildSurahQueue,
  chooseBestTextForVoices,
  chunkLongText,
} from './speechQueue';

test('chunkLongText keeps short phrases intact and splits long passages cleanly', () => {
  assert.deepEqual(chunkLongText('SubhanAllah', 160), ['SubhanAllah']);
  assert.deepEqual(chunkLongText('   '), []);

  const longPassage =
    'In the name of Allah, the Entirely Merciful, the Especially Merciful. All praise is due to Allah, Lord of the worlds. The Entirely Merciful, the Especially Merciful. Sovereign of the Day of Recompense.';
  const chunks = chunkLongText(longPassage, 90);
  assert.ok(chunks.length >= 2);
  for (const c of chunks) {
    assert.ok(c.length <= 95);
  }
});

test('chooseBestTextForVoices prefers Arabic when Arabic voice exists and falls back when absent', () => {
  const withArabic = chooseBestTextForVoices('سُبْحَانَ اللَّهِ', 'SubhanAllah', ['en-US', 'ar-SA']);
  assert.equal(withArabic.lang, 'ar-SA');
  assert.equal(withArabic.text, 'سُبْحَانَ اللَّهِ');

  const withoutArabic = chooseBestTextForVoices('سُبْحَانَ اللَّهِ', 'SubhanAllah', ['en-US', 'fr-FR']);
  assert.equal(withoutArabic.lang, 'en-US');
  assert.equal(withoutArabic.text, 'SubhanAllah');

  const emptyVoices = chooseBestTextForVoices('سُبْحَانَ اللَّهِ', 'SubhanAllah', []);
  assert.equal(emptyVoices.lang, 'ar-SA');
});

test('getAlafasyAyahUrl and buildSurahQueue attach Sheikh Mishary Rashid Alafasy primary and backup MP3 URLs', () => {
  assert.equal(getAlafasyAyahUrl(1, 1), 'https://everyayah.com/data/Alafasy_128kbps/001001.mp3');
  assert.equal(getAlafasyAyahUrl(2, 255), 'https://everyayah.com/data/Alafasy_128kbps/002255.mp3');
  assert.equal(getAlafasyAyahUrl(114, 6), 'https://everyayah.com/data/Alafasy_128kbps/114006.mp3');

  const fatihaMeta = QURAN_SURAH_META[0];
  const surahQueue = buildSurahQueue(fatihaMeta, OFFLINE_QURAN_SURAHS[1], {
    1: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3',
  });
  assert.equal(surahQueue.length, 7);
  assert.equal(surahQueue[0].id, 'surah-1-1');
  assert.equal(surahQueue[0].audioUrl, 'https://everyayah.com/data/Alafasy_128kbps/001001.mp3');
  assert.equal(
    surahQueue[0].fallbackAudioUrl,
    'https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3'
  );
  assert.equal(surahQueue[0].reciterName, ALAFASY_RECITER_NAME);

  const kursiTrack = buildAyatAlKursiTrack();
  assert.equal(kursiTrack.audioUrl, 'https://everyayah.com/data/Alafasy_128kbps/002255.mp3');
  assert.equal(kursiTrack.reciterName, ALAFASY_RECITER_NAME);
});

test('Kerala Sunni Majlisunnoor, Ratib al-Haddad, Baith, and Dhikr queues build cleanly with Arabic text', () => {
  const majlisQueue = buildMajlisQueue(MAJLISUNNOOR_SECTIONS);
  assert.equal(majlisQueue.length, MAJLISUNNOOR_SECTIONS.length);
  assert.equal(majlisQueue[0].id, `majlis-${MAJLISUNNOOR_SECTIONS[0].id}`);

  const haddadQueue = buildMajlisQueue(RATIB_AL_HADDAD_SECTIONS);
  assert.equal(haddadQueue.length, RATIB_AL_HADDAD_SECTIONS.length);
  const kursiStep = haddadQueue.find((t) => t.id === 'majlis-haddad-kursi');
  assert.equal(kursiStep?.audioUrl, 'https://everyayah.com/data/Alafasy_128kbps/002255.mp3');

  assert.ok(BAITH_COLLECTION.length >= 8);
  for (const baith of BAITH_COLLECTION) {
    assert.ok(baith.arabicTitle.length > 0);
    assert.ok(baith.verses.length >= 4);
    const baithQueue = buildBaithQueue(baith);
    assert.equal(baithQueue.length, baith.verses.length + (baith.refrain ? 1 : 0));
    for (const t of baithQueue) {
      assert.ok(t.arabicText.trim().length > 0);
    }
  }

  const dhikrQueue = buildDhikrQueue(DEFAULT_DHIKRS);
  assert.equal(dhikrQueue.length, DEFAULT_DHIKRS.length);
  assert.equal(dhikrQueue[0].id, `dhikr-${DEFAULT_DHIKRS[0].id}`);
});
