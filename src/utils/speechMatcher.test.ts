import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDhikrAliases,
  countDhikrOccurrences,
  createMultiStreamTracker,
  createStreamTracker,
  DhikrMatchTarget,
  matchAllDhikrsInTranscript,
  normalizeText,
  processMultiSpeechSegment,
  processSpeechSegment,
} from './speechMatcher';

test('normalizeText strips Arabic diacritics and unifies Arabic/Urdu letter variants', () => {
  assert.equal(normalizeText('سُبْحَانَ اللَّهِ'), 'سبحان الله');
  assert.equal(normalizeText('أَسْتَغْفِرُ اللَّهَ'), 'استغفر الله');
  assert.equal(normalizeText('سبحان اللہ'), 'سبحان الله');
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

test('tolerates diverse voice accents and STT misspellings via phonetic & consonant matching', () => {
  const subhanAliases = buildDhikrAliases({ id: 'subhan', title: 'SubhanAllah', arabic: 'سُبْحَانَ اللَّهِ' });
  assert.equal(countDhikrOccurrences('subhanala sobhanolloh subhan law', subhanAliases).occurrences, 3);

  const hamdAliases = buildDhikrAliases({ id: 'hamd', title: 'Alhamdulillah', arabic: 'الْحَمْدُ لِلَّهِ' });
  assert.equal(countDhikrOccurrences('alhamdullilah alhamdolilah അൽഹംദുലില്ലാഹ്', hamdAliases).occurrences, 3);

  const astaghAliases = buildDhikrAliases({ id: 'astagh', title: 'Astaghfirullah', arabic: 'أَسْتَغْفِرُ اللَّهَ' });
  assert.equal(countDhikrOccurrences('astagfirulla astagferollah استغفر الله', astaghAliases).occurrences, 3);
});

test('handles glued repetitions in a single token', () => {
  const res = countDhikrOccurrences('subhanallahsubhanallah', ['subhanallah']);
  assert.equal(res.occurrences, 2);
});

test('selects best Web Speech maxAlternatives hypothesis for accented/soft voices', () => {
  const targets: DhikrMatchTarget[] = [
    { id: 'd1', title: 'SubhanAllah', arabic: 'سُبْحَانَ اللَّهِ', aliases: ['subhanallah'] },
    { id: 'd2', title: 'Ya Latif', arabic: 'يَا لَطِيفُ', aliases: ['ya latif'] },
  ];

  // Alternative 0 is garbled by STT, Alternative 2 matches pretyped custom Dhikr "Ya Latif"
  const match = matchAllDhikrsInTranscript(
    ['yeah tea leaf', 'ya late', 'ya lateef'],
    targets,
    'd1'
  );
  assert.equal(match.countsByDhikrId['d2'], 1);
  assert.equal(match.lastMatchedDhikrId, 'd2');
});

test('matches ANY pretyped/saved Dhikr in one continuous session without false positives', () => {
  const targets: DhikrMatchTarget[] = [
    { id: 'subhan', title: 'SubhanAllah', arabic: 'سُبْحَانَ اللَّهِ' },
    { id: 'hamd', title: 'Alhamdulillah', arabic: 'الْحَمْدُ لِلَّهِ' },
    { id: 'custom-latif', title: 'Ya Latif', arabic: 'يَا لَطِيفُ', aliases: ['ya latif', 'يا لطيف'] },
  ];

  const mixed = matchAllDhikrsInTranscript(
    ['SubhanAllah Alhamdulillah Ya Latif Ya Latif'],
    targets,
    'subhan'
  );
  assert.equal(mixed.countsByDhikrId['subhan'], 1);
  assert.equal(mixed.countsByDhikrId['hamd'], 1);
  assert.equal(mixed.countsByDhikrId['custom-latif'], 2);
  assert.equal(mixed.totalOccurrences, 4);
  assert.equal(mixed.lastMatchedDhikrId, 'custom-latif');

  // Unrelated everyday speech should not trigger false counts
  const noise = matchAllDhikrsInTranscript(
    ['hello how are you doing today let us grab some coffee'],
    targets,
    'subhan'
  );
  assert.equal(noise.totalOccurrences, 0);
});

test('multi-Dhikr stream tracker emits exact deltas across interim-to-final updates', () => {
  const targets: DhikrMatchTarget[] = [
    { id: 'subhan', title: 'SubhanAllah', arabic: 'سُبْحَانَ اللَّهِ' },
    { id: 'akbar', title: 'Allahu Akbar', arabic: 'اللَّهُ أَكْبَرُ' },
  ];
  let tracker = createMultiStreamTracker();

  const u1 = processMultiSpeechSegment(tracker, 0, ['subhanallah'], targets, 'subhan');
  assert.equal(u1.deltasByDhikrId['subhan'], 1);
  assert.equal(u1.totalDeltaOccurrences, 1);
  tracker = u1.nextState;

  const u2 = processMultiSpeechSegment(
    tracker,
    0,
    ['subhanallah allahu akbar'],
    targets,
    'subhan'
  );
  assert.equal(u2.deltasByDhikrId['subhan'], undefined);
  assert.equal(u2.deltasByDhikrId['akbar'], 1);
  assert.equal(u2.lastMatchedDhikrId, 'akbar');
  tracker = u2.nextState;

  // Final result repeats the same segment -> zero double-count
  const u3 = processMultiSpeechSegment(
    tracker,
    0,
    ['SubhanAllah Allahu Akbar'],
    targets,
    'subhan'
  );
  assert.equal(u3.totalDeltaOccurrences, 0);
});

test('legacy single-Dhikr stream tracker stays backwards-compatible', () => {
  const aliases = ['subhanallah', 'subhan allah'];
  let state = createStreamTracker();

  const step1 = processSpeechSegment(state, 0, 'subhanallah', aliases);
  assert.equal(step1.deltaOccurrences, 1);
  state = step1.nextState;

  const step2 = processSpeechSegment(state, 0, 'subhanallah subhanallah', aliases);
  assert.equal(step2.deltaOccurrences, 1);
  state = step2.nextState;

  const step3 = processSpeechSegment(state, 0, 'SubhanAllah SubhanAllah', aliases);
  assert.equal(step3.deltaOccurrences, 0);
});
