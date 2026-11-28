import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countDhikrOccurrences,
  createStreamTracker,
  normalizeText,
  processSpeechSegment,
} from './speechMatcher';

test('normalizeText strips Arabic diacritics and unifies letter variants', () => {
  assert.equal(normalizeText('سُبْحَانَ اللَّهِ'), 'سبحان الله');
  assert.equal(normalizeText('أَسْتَغْفِرُ اللَّهَ'), 'استغفر الله');
});

test('counts rapid repetitions in one breath accurately', () => {
  const aliases = ['subhanallah', 'subhan allah', 'سبحان الله'];
  const res = countDhikrOccurrences('SubhanAllah SubhanAllah SubhanAllah', aliases);
  assert.equal(res.occurrences, 3);
  assert.equal(res.wordsCount, 3);

  const arabicRes = countDhikrOccurrences('سبحان الله سبحان الله سبحان الله', aliases);
  assert.equal(arabicRes.occurrences, 3);
  assert.equal(arabicRes.wordsCount, 6);
});

test('tolerates common speech-to-text misspellings via fuzzy & phonetic matching', () => {
  const subhanAliases = ['subhanallah', 'subhan allah'];
  assert.equal(countDhikrOccurrences('subhanala subhan alla', subhanAliases).occurrences, 2);

  const hamdAliases = ['alhamdulillah', 'alhamdu lillah'];
  assert.equal(countDhikrOccurrences('alhamdullilah hamdulillah', hamdAliases).occurrences, 2);

  const astaghAliases = ['astaghfirullah', 'astaghfiru llah'];
  assert.equal(countDhikrOccurrences('astagfirulla astagfirullah', astaghAliases).occurrences, 2);
});

test('handles glued repetitions in a single token', () => {
  const res = countDhikrOccurrences('subhanallahsubhanallah', ['subhanallah']);
  assert.equal(res.occurrences, 2);
});

test('stream tracker emits exact deltas without double-counting interim-to-final updates', () => {
  const aliases = ['subhanallah', 'subhan allah'];
  let state = createStreamTracker();

  const step1 = processSpeechSegment(state, 0, 'subhanallah', aliases);
  assert.equal(step1.deltaOccurrences, 1);
  assert.equal(step1.deltaWords, 1);
  state = step1.nextState;

  // Interim expands to two repetitions
  const step2 = processSpeechSegment(state, 0, 'subhanallah subhanallah', aliases);
  assert.equal(step2.deltaOccurrences, 1);
  assert.equal(step2.deltaWords, 1);
  state = step2.nextState;

  // Final result arrives with the exact same text -> zero double count
  const step3 = processSpeechSegment(state, 0, 'SubhanAllah SubhanAllah', aliases);
  assert.equal(step3.deltaOccurrences, 0);
  assert.equal(step3.deltaWords, 0);
});
