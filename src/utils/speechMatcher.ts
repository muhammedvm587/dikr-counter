/**
 * Pure multi-voice, multi-accent fuzzy & phonetic Dhikr speech-matching engine for Mode A.
 * Supports:
 * - Arabic, Urdu, Persian, Malayalam, Hindi, and Latin transliteration normalization
 * - Vowel-tolerant phonetic skeletons for diverse voice pitches, speeds, and accents
 * - Evaluating all Web Speech API `maxAlternatives` hypotheses per utterance
 * - Matching ANY pretyped/saved Dhikr in a single continuous voice stream without double-counting
 */

const ARABIC_DIACRITICS_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const PUNCTUATION_RE = /[.,!?;:'"()[\]{}\-–—_/\\|،؛؟]+/g;

/**
 * Normalizes Latin, Arabic, Urdu/Persian, and Indic text for resilient phonetic comparison.
 */
export function normalizeText(input: string): string {
  if (!input) return '';
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(ARABIC_DIACRITICS_RE, '')
    // Normalize Arabic, Urdu & Persian script variants
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ةۃہھ]/g, 'ه')
    .replace(/[ىیے]/g, 'ي')
    .replace(/ک/g, 'ك')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    // Strip Latin combining accents
    .replace(/[\u0300-\u036f]/g, '')
    .replace(PUNCTUATION_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Generates a simplified phonetic skeleton for Latin words so common STT misspellings
 * across diverse accents and voices (e.g. "subhanalla", "alhamdullilah", "astagfirulla",
 * "allah hu akbar", "ya lateef") still align cleanly.
 */
export function phoneticSkeleton(word: string): string {
  const clean = normalizeText(word).replace(/\s+/g, '');
  if (!clean) return '';
  // If non-Latin script is present (Arabic, Malayalam, Devanagari, Bengali), collapse repeated chars
  if (/[^\x00-\x7F]/.test(clean)) {
    return clean.replace(/(.)\1+/g, '$1');
  }
  return clean
    .replace(/gh/g, 'g')
    .replace(/kh/g, 'k')
    .replace(/ph/g, 'f')
    .replace(/th/g, 't')
    .replace(/dh/g, 'd')
    .replace(/sh/g, 's')
    .replace(/q/g, 'k')
    .replace(/z/g, 's')
    .replace(/c/g, 'k')
    .replace(/v/g, 'u')
    .replace(/w/g, 'u')
    .replace(/y/g, 'i')
    .replace(/h/g, '')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/(.)\1+/g, '$1');
}

/**
 * Vowel-reduced consonant skeleton for catching heavier accent vowel drift
 * (e.g., "sobhanolloh" -> "sbnl", "subhanallah" -> "sbnl", "alhamdolilah" -> "lmdll").
 * Only used for longer Latin words alongside a length-ratio guard to prevent false positives.
 */
function consonantSkeleton(word: string): string {
  const skel = phoneticSkeleton(word);
  if (!skel || /[^\x00-\x7F]/.test(skel)) return skel;
  const first = skel[0];
  const rest = skel.slice(1).replace(/[aeiou]/g, '');
  return (first + rest).replace(/(.)\1+/g, '$1');
}

/**
 * Standard Levenshtein edit distance between two strings.
 */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

/**
 * Computes normalized similarity score (0..1) combining raw normalized distance,
 * phonetic skeleton distance, and length-guarded consonant skeleton distance.
 */
export function phraseSimilarity(candidate: string, target: string): number {
  const normA = normalizeText(candidate).replace(/\s+/g, '');
  const normB = normalizeText(target).replace(/\s+/g, '');
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  const rawMax = Math.max(normA.length, normB.length);
  const rawScore = 1 - levenshtein(normA, normB) / rawMax;

  const skelA = phoneticSkeleton(normA);
  const skelB = phoneticSkeleton(normB);
  const skelMax = Math.max(skelA.length, skelB.length, 1);
  const skelScore = 1 - levenshtein(skelA, skelB) / skelMax;

  let consScore = 0;
  const lenRatio = Math.min(normA.length, normB.length) / rawMax;
  if (normA.length >= 5 && normB.length >= 5 && lenRatio >= 0.68 && !/[^\x00-\x7F]/.test(normA + normB)) {
    const consA = consonantSkeleton(normA);
    const consB = consonantSkeleton(normB);
    if (consA.length >= 4 && consB.length >= 4) {
      const consMax = Math.max(consA.length, consB.length);
      consScore = (1 - levenshtein(consA, consB) / consMax) * 0.91;
    }
  }

  return Math.max(rawScore, skelScore * 0.96, consScore);
}

/**
 * Multi-accent & multi-script phonetic alias bank for well-known Dhikrs.
 * Automatically enriches pretyped Dhikrs when their title/Arabic matches.
 */
const BUILTIN_PHONETIC_EXPANSIONS: Array<{ matchKeys: string[]; extras: string[] }> = [
  {
    matchKeys: ['subhanallah', 'سبحان الله'],
    extras: [
      'subhanallah',
      'subhan allah',
      'subhana allah',
      'subhanala',
      'subhan law',
      'subhan al',
      'subanallah',
      'sobhanallah',
      'super allah',
      'سبحان الله',
      'سبحانالله',
      'सुभान अल्लाह',
      'സുബ്ഹാനള്ളാ',
      'സുബ്ഹാനല്ലാഹ്',
    ],
  },
  {
    matchKeys: ['alhamdulillah', 'الحمد لله'],
    extras: [
      'alhamdulillah',
      'alhamdu lillah',
      'alhamdullilah',
      'hamdulillah',
      'hamdu lillah',
      'al hamdulillah',
      'al hamdu lillah',
      'alhamdolilah',
      'الحمد لله',
      'الحمدلله',
      'अलहमदुलिल्लाह',
      'അൽഹംദുലില്ലാഹ്',
      'അൽഹംദുലില്ല',
    ],
  },
  {
    matchKeys: ['allahu akbar', 'allahuakbar', 'الله اكبر'],
    extras: [
      'allahu akbar',
      'allahuakbar',
      'allah akbar',
      'allah hu akbar',
      'allah u akbar',
      'allahu akhbar',
      'allaho akbar',
      'الله اكبر',
      'الله أكبر',
      'अल्लाहु अकबर',
      'അല്ലാഹു അക്ബർ',
    ],
  },
  {
    matchKeys: ['astaghfirullah', 'استغفر الله'],
    extras: [
      'astaghfirullah',
      'astagfirullah',
      'astaghfiru llah',
      'astagfirulla',
      'astaghfir allah',
      'astagfir allah',
      'astaghfirullahal',
      'استغفر الله',
      'استغفرالله',
      'अस्तगफिरुल्लाह',
      'അസ്തഗ്ഫിറുള്ള',
      'അസ്തഗ്ഫിറുല്ലാഹ്',
    ],
  },
  {
    matchKeys: ['la ilaha illallah', 'lailahaillallah', 'لا اله الا الله'],
    extras: [
      'la ilaha illallah',
      'lailahaillallah',
      'la ilaha illa allah',
      'lailaha illallah',
      'la ilaha illa',
      'لا اله الا الله',
      'لا إله إلا الله',
      'ला इलाहा इल्लल्लाह',
      'ലാ ഇലാഹ ഇല്ലള്ളാ',
      'ലാ ഇലാഹ ഇല്ലല്ലാഹ്',
    ],
  },
  {
    matchKeys: ['salawat', 'اللهم صل على محمد', 'sallallahu alaihi wasallam'],
    extras: [
      'allahumma salli ala muhammad',
      'sallallahu alaihi wasallam',
      'sallallahu alayhi wasallam',
      'salli ala muhammad',
      'salawat',
      'اللهم صل علي محمد',
      'صلي الله عليه وسلم',
      'സല്ലല്ലാഹു അലൈഹി വസല്ലം',
    ],
  },
  {
    matchKeys: ['bismillah', 'بسم الله'],
    extras: ['bismillah', 'bismillahir rahmanir rahim', 'bis millah', 'بسم الله', 'ബിസ്മില്ലാഹ്'],
  },
  {
    matchKeys: ['subhanallahi wa bihamdihi', 'سبحان الله وبحمده'],
    extras: [
      'subhanallahi wa bihamdihi',
      'subhanallah wa bihamdihi',
      'subhanallahi wabihamdihi',
      'سبحان الله وبحمده',
    ],
  },
];

export interface DhikrMatchTarget {
  id: string;
  title: string;
  arabic?: string;
  aliases?: string[];
}

/**
 * Builds an enriched alias list for any pretyped or preset Dhikr by combining
 * its title, Arabic text, user-defined trigger keywords, compact/merged forms,
 * and built-in multi-accent/multi-script phonetic variants.
 */
export function buildDhikrAliases(dhikr: DhikrMatchTarget): string[] {
  const rawSet = new Set<string>();
  const add = (val?: string) => {
    if (!val) return;
    const norm = normalizeText(val);
    if (norm.length >= 2) {
      rawSet.add(norm);
    }
  };

  add(dhikr.title);
  add(dhikr.arabic);
  if (dhikr.aliases) {
    for (const alias of dhikr.aliases) {
      add(alias);
    }
  }

  // Add merged form for multi-word titles (e.g., "ya latif" -> "yalatif")
  const normTitle = normalizeText(dhikr.title);
  if (normTitle.includes(' ')) {
    const compactTitle = normTitle.replace(/\s+/g, '');
    if (compactTitle.length >= 4) rawSet.add(compactTitle);
  }

  // Enrich with built-in multi-accent/multi-script variants when applicable
  const checkPool = [normTitle, normalizeText(dhikr.arabic || '')].filter(Boolean);
  for (const bank of BUILTIN_PHONETIC_EXPANSIONS) {
    const matchesBank = bank.matchKeys.some((k) => {
      const nk = normalizeText(k);
      return checkPool.some((item) => item === nk || item.replace(/\s+/g, '') === nk.replace(/\s+/g, ''));
    });
    if (matchesBank) {
      for (const extra of bank.extras) {
        add(extra);
      }
    }
  }

  return Array.from(rawSet);
}

/**
 * Counts total spoken words in a transcript string.
 */
export function countWords(transcript: string): number {
  const norm = normalizeText(transcript);
  if (!norm) return 0;
  return norm.split(' ').filter(Boolean).length;
}

export interface MatchResult {
  occurrences: number;
  wordsCount: number;
}

/**
 * Counts how many times any of the trigger aliases appear in a transcript,
 * including rapid repetitions in one breath and fuzzy STT misspellings.
 */
export function countDhikrOccurrences(
  transcript: string,
  aliases: string[],
  threshold = 0.72
): MatchResult {
  const result = matchAllDhikrsInTranscript(
    [transcript],
    [{ id: '__single__', title: '', aliases }],
    '__single__',
    threshold
  );
  return {
    occurrences: result.countsByDhikrId['__single__'] ?? 0,
    wordsCount: result.wordsCount,
  };
}

interface CompiledAliasSpec {
  dhikrId: string;
  raw: string;
  compact: string;
  wordCount: number;
  isPreferred: boolean;
}

export interface MultiDhikrMatchResult {
  countsByDhikrId: Record<string, number>;
  totalOccurrences: number;
  lastMatchedDhikrId: string | null;
  wordsCount: number;
  bestTranscript: string;
}

function scanTranscriptAgainstSpecs(
  transcript: string,
  aliasSpecs: CompiledAliasSpec[],
  threshold: number
): {
  countsByDhikrId: Record<string, number>;
  totalOccurrences: number;
  similaritySum: number;
  lastMatchedDhikrId: string | null;
  wordsCount: number;
} {
  const normTranscript = normalizeText(transcript);
  if (!normTranscript) {
    return {
      countsByDhikrId: {},
      totalOccurrences: 0,
      similaritySum: 0,
      lastMatchedDhikrId: null,
      wordsCount: 0,
    };
  }

  const tokens = normTranscript.split(' ').filter(Boolean);
  const wordsCount = tokens.length;

  if (aliasSpecs.length === 0) {
    return {
      countsByDhikrId: {},
      totalOccurrences: 0,
      similaritySum: 0,
      lastMatchedDhikrId: null,
      wordsCount,
    };
  }

  const countsByDhikrId: Record<string, number> = {};
  let totalOccurrences = 0;
  let similaritySum = 0;
  let lastMatchedDhikrId: string | null = null;
  let i = 0;

  while (i < tokens.length) {
    let bestHit: {
      dhikrId: string;
      span: number;
      sim: number;
      wordCount: number;
      compactLen: number;
      isPreferred: boolean;
    } | null = null;

    // 1. Evaluate multi-word & single-word spans starting at i across all pretyped Dhikrs
    for (const spec of aliasSpecs) {
      const spanCandidates = Array.from(
        new Set([spec.wordCount, spec.wordCount + 1, Math.max(1, spec.wordCount - 1)])
      ).filter((span) => i + span <= tokens.length);

      const effectiveThreshold = spec.compact.length <= 4 ? Math.max(threshold, 0.84) : threshold;

      for (const span of spanCandidates) {
        const candidateSlice = tokens.slice(i, i + span).join(' ');
        const sim = phraseSimilarity(candidateSlice, spec.raw);
        if (sim >= effectiveThreshold) {
          let isBetter = false;
          if (!bestHit) {
            isBetter = true;
          } else if (sim > bestHit.sim + 0.025) {
            // Clearly higher similarity always wins (prevents bloated spans swallowing adjacent Dhikr words)
            isBetter = true;
          } else if (Math.abs(sim - bestHit.sim) <= 0.025) {
            if (spec.dhikrId === bestHit.dhikrId) {
              // Same Dhikr: prefer the tighter span that achieves the same similarity
              isBetter =
                span < bestHit.span || (span === bestHit.span && sim > bestHit.sim);
            } else {
              // Different Dhikrs: prefer longer multi-word phrase (e.g. "SubhanAllahi wa bihamdihi" over "SubhanAllah")
              isBetter =
                span > bestHit.span ||
                (span === bestHit.span && spec.isPreferred && !bestHit.isPreferred) ||
                (span === bestHit.span &&
                  spec.isPreferred === bestHit.isPreferred &&
                  spec.compact.length > bestHit.compactLen);
            }
          }

          if (isBetter) {
            bestHit = {
              dhikrId: spec.dhikrId,
              span,
              sim,
              wordCount: spec.wordCount,
              compactLen: spec.compact.length,
              isPreferred: spec.isPreferred,
            };
          }
        }
      }
    }

    if (bestHit) {
      countsByDhikrId[bestHit.dhikrId] = (countsByDhikrId[bestHit.dhikrId] ?? 0) + 1;
      totalOccurrences += 1;
      similaritySum += bestHit.sim;
      lastMatchedDhikrId = bestHit.dhikrId;
      i += bestHit.span;
      continue;
    }

    // 2. Check if a single long glued token contains multiple repetitions (e.g., "subhanallahsubhanallah")
    const token = tokens[i];
    let bestGlued: { dhikrId: string; hits: number; simSum: number } | null = null;
    for (const spec of aliasSpecs) {
      if (spec.compact.length >= 5 && token.length >= spec.compact.length * 1.7) {
        let pos = 0;
        let localHits = 0;
        let localSim = 0;
        const stepLen = spec.compact.length;
        while (pos + Math.floor(stepLen * 0.75) <= token.length) {
          const chunk = token.slice(pos, pos + stepLen);
          const sim = phraseSimilarity(chunk, spec.compact);
          if (sim >= threshold) {
            localHits += 1;
            localSim += sim;
            pos += stepLen;
          } else {
            pos += 1;
          }
        }
        if (localHits > 0 && (!bestGlued || localHits > bestGlued.hits)) {
          bestGlued = { dhikrId: spec.dhikrId, hits: localHits, simSum: localSim };
        }
      }
    }

    if (bestGlued) {
      countsByDhikrId[bestGlued.dhikrId] =
        (countsByDhikrId[bestGlued.dhikrId] ?? 0) + bestGlued.hits;
      totalOccurrences += bestGlued.hits;
      similaritySum += bestGlued.simSum;
      lastMatchedDhikrId = bestGlued.dhikrId;
    }

    i += 1;
  }

  return {
    countsByDhikrId,
    totalOccurrences,
    similaritySum,
    lastMatchedDhikrId,
    wordsCount,
  };
}

/**
 * Evaluates all Web Speech API alternative transcripts against a set of pretyped Dhikrs
 * and picks the strongest matching hypothesis.
 */
export function matchAllDhikrsInTranscript(
  transcripts: string[],
  targets: DhikrMatchTarget[],
  preferredDhikrId?: string,
  threshold = 0.72
): MultiDhikrMatchResult {
  const nonEmptyTranscripts = transcripts.map((t) => (t || '').trim()).filter(Boolean);
  if (nonEmptyTranscripts.length === 0) {
    return {
      countsByDhikrId: {},
      totalOccurrences: 0,
      lastMatchedDhikrId: null,
      wordsCount: 0,
      bestTranscript: '',
    };
  }

  const aliasSpecs: CompiledAliasSpec[] = [];
  for (const target of targets) {
    const aliases = buildDhikrAliases(target);
    const isPreferred = target.id === preferredDhikrId;
    for (const alias of aliases) {
      aliasSpecs.push({
        dhikrId: target.id,
        raw: alias,
        compact: alias.replace(/\s+/g, ''),
        wordCount: alias.split(' ').filter(Boolean).length,
        isPreferred,
      });
    }
  }

  aliasSpecs.sort(
    (a, b) =>
      b.wordCount - a.wordCount ||
      b.compact.length - a.compact.length ||
      Number(b.isPreferred) - Number(a.isPreferred)
  );

  let bestResult: (ReturnType<typeof scanTranscriptAgainstSpecs> & { bestTranscript: string }) | null =
    null;

  for (const alt of nonEmptyTranscripts) {
    const scan = scanTranscriptAgainstSpecs(alt, aliasSpecs, threshold);
    const isBetter =
      !bestResult ||
      scan.totalOccurrences > bestResult.totalOccurrences ||
      (scan.totalOccurrences === bestResult.totalOccurrences &&
        scan.similaritySum > bestResult.similaritySum + 0.01);

    if (isBetter) {
      bestResult = { ...scan, bestTranscript: alt };
    }
  }

  if (!bestResult) {
    return {
      countsByDhikrId: {},
      totalOccurrences: 0,
      lastMatchedDhikrId: null,
      wordsCount: countWords(nonEmptyTranscripts[0]),
      bestTranscript: nonEmptyTranscripts[0],
    };
  }

  return {
    countsByDhikrId: bestResult.countsByDhikrId,
    totalOccurrences: bestResult.totalOccurrences,
    lastMatchedDhikrId: bestResult.lastMatchedDhikrId,
    wordsCount: bestResult.wordsCount,
    bestTranscript: bestResult.bestTranscript,
  };
}

/**
 * Stateful incremental tracker for Web Speech API result streams (single-Dhikr backwards-compatible API).
 */
export interface StreamTrackerState {
  emittedCountsByIndex: Record<number, number>;
  emittedWordsByIndex: Record<number, number>;
}

export function createStreamTracker(): StreamTrackerState {
  return {
    emittedCountsByIndex: {},
    emittedWordsByIndex: {},
  };
}

export interface StreamUpdateOutput {
  deltaOccurrences: number;
  deltaWords: number;
  nextState: StreamTrackerState;
}

export function processSpeechSegment(
  state: StreamTrackerState,
  resultIndex: number,
  transcript: string,
  aliases: string[]
): StreamUpdateOutput {
  const { occurrences, wordsCount } = countDhikrOccurrences(transcript, aliases);
  const prevCount = state.emittedCountsByIndex[resultIndex] ?? 0;
  const prevWords = state.emittedWordsByIndex[resultIndex] ?? 0;

  const deltaOccurrences = Math.max(0, occurrences - prevCount);
  const deltaWords = Math.max(0, wordsCount - prevWords);

  return {
    deltaOccurrences,
    deltaWords,
    nextState: {
      emittedCountsByIndex: {
        ...state.emittedCountsByIndex,
        [resultIndex]: Math.max(prevCount, occurrences),
      },
      emittedWordsByIndex: {
        ...state.emittedWordsByIndex,
        [resultIndex]: Math.max(prevWords, wordsCount),
      },
    },
  };
}

/**
 * Multi-Dhikr incremental stream tracker for Web Speech API `maxAlternatives`.
 * Emits exact per-Dhikr deltas without double-counting as interim utterances evolve and finalize.
 */
export interface MultiStreamTrackerState {
  emittedByIndex: Record<number, Record<string, number>>;
  emittedWordsByIndex: Record<number, number>;
}

export function createMultiStreamTracker(): MultiStreamTrackerState {
  return {
    emittedByIndex: {},
    emittedWordsByIndex: {},
  };
}

export interface MultiStreamUpdateOutput {
  deltasByDhikrId: Record<string, number>;
  totalDeltaOccurrences: number;
  deltaWords: number;
  lastMatchedDhikrId: string | null;
  bestTranscript: string;
  nextState: MultiStreamTrackerState;
}

export function processMultiSpeechSegment(
  state: MultiStreamTrackerState,
  resultIndex: number,
  transcripts: string[],
  targets: DhikrMatchTarget[],
  preferredDhikrId?: string
): MultiStreamUpdateOutput {
  const match = matchAllDhikrsInTranscript(transcripts, targets, preferredDhikrId);
  const prevMap = state.emittedByIndex[resultIndex] ?? {};
  const prevWords = state.emittedWordsByIndex[resultIndex] ?? 0;

  const deltasByDhikrId: Record<string, number> = {};
  const nextIndexMap: Record<string, number> = { ...prevMap };
  let totalDeltaOccurrences = 0;
  let lastDeltaDhikrId: string | null = null;

  for (const [dhikrId, count] of Object.entries(match.countsByDhikrId)) {
    const alreadyEmitted = prevMap[dhikrId] ?? 0;
    const delta = Math.max(0, count - alreadyEmitted);
    if (delta > 0) {
      deltasByDhikrId[dhikrId] = delta;
      totalDeltaOccurrences += delta;
      lastDeltaDhikrId = dhikrId;
    }
    nextIndexMap[dhikrId] = Math.max(alreadyEmitted, count);
  }

  // Prefer match.lastMatchedDhikrId if it received a positive delta
  const resolvedLastDhikrId =
    match.lastMatchedDhikrId && deltasByDhikrId[match.lastMatchedDhikrId]
      ? match.lastMatchedDhikrId
      : lastDeltaDhikrId;

  const deltaWords = Math.max(0, match.wordsCount - prevWords);

  return {
    deltasByDhikrId,
    totalDeltaOccurrences,
    deltaWords,
    lastMatchedDhikrId: resolvedLastDhikrId,
    bestTranscript: match.bestTranscript,
    nextState: {
      emittedByIndex: {
        ...state.emittedByIndex,
        [resultIndex]: nextIndexMap,
      },
      emittedWordsByIndex: {
        ...state.emittedWordsByIndex,
        [resultIndex]: Math.max(prevWords, match.wordsCount),
      },
    },
  };
}
