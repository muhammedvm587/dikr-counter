/**
 * Pure fuzzy & phonetic Dhikr speech-matching engine for Mode A (Web Speech API).
 * Handles Arabic diacritics, Latin transliteration variance, concatenated repetitions
 * spoken in a single breath, and incremental transcript delta counting without double-counting.
 */

const ARABIC_DIACRITICS_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const PUNCTUATION_RE = /[.,!?;:'"()[\]{}\-–—_/\\|،؛؟]+/g;

/**
 * Normalizes Latin & Arabic text for resilient phonetic comparison.
 */
export function normalizeText(input: string): string {
  if (!input) return '';
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(ARABIC_DIACRITICS_RE, '')
    // Normalize Arabic Alef variants, Teh Marbuta, and Alef Maksura
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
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
 * (e.g., "subhanalla", "alhamdullilah", "astagfirulla", "allah hu akbar") still align.
 */
export function phoneticSkeleton(word: string): string {
  const clean = normalizeText(word).replace(/\s+/g, '');
  if (!clean) return '';
  // If Arabic script is present, collapse repeated letters only
  if (/[\u0600-\u06FF]/.test(clean)) {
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
    .replace(/w/g, 'u')
    .replace(/y/g, 'i')
    .replace(/h/g, '')
    .replace(/(.)\1+/g, '$1');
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
 * Computes normalized similarity score (0..1) combining raw normalized distance
 * and phonetic skeleton distance.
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

  return Math.max(rawScore, skelScore * 0.96);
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
  const normTranscript = normalizeText(transcript);
  if (!normTranscript) return { occurrences: 0, wordsCount: 0 };

  const tokens = normTranscript.split(' ').filter(Boolean);
  const wordsCount = tokens.length;

  const normalizedAliases = Array.from(
    new Set(
      aliases
        .map((a) => normalizeText(a))
        .filter((a) => a.length >= 2)
    )
  );

  if (normalizedAliases.length === 0) {
    return { occurrences: 0, wordsCount };
  }

  // Build candidate alias descriptors sorted by token length descending (prefer full phrases first)
  const aliasSpecs = normalizedAliases
    .map((alias) => ({
      raw: alias,
      compact: alias.replace(/\s+/g, ''),
      wordCount: alias.split(' ').filter(Boolean).length,
    }))
    .sort((a, b) => b.wordCount - a.wordCount || b.compact.length - a.compact.length);

  let occurrences = 0;
  let i = 0;

  while (i < tokens.length) {
    let matchedSpan = 0;

    // 1. Check multi-word and single-word spans starting at i
    for (const spec of aliasSpecs) {
      // Try exact wordCount, wordCount+1 (split word by STT like "subhan al lah"), and wordCount-1 (merged word like "subhanallah")
      const spanCandidates = Array.from(
        new Set([spec.wordCount, spec.wordCount + 1, Math.max(1, spec.wordCount - 1)])
      ).filter((span) => i + span <= tokens.length);

      for (const span of spanCandidates) {
        const candidateSlice = tokens.slice(i, i + span).join(' ');
        const sim = phraseSimilarity(candidateSlice, spec.raw);
        // Slightly stricter threshold for very short 1-word aliases to reduce false positives
        const effectiveThreshold = spec.compact.length <= 4 ? Math.max(threshold, 0.84) : threshold;
        if (sim >= effectiveThreshold) {
          matchedSpan = span;
          break;
        }
      }
      if (matchedSpan > 0) break;
    }

    if (matchedSpan > 0) {
      occurrences += 1;
      i += matchedSpan;
      continue;
    }

    // 2. Check if a single long glued token contains multiple repetitions (e.g., "subhanallahsubhanallah")
    const token = tokens[i];
    let gluedMatches = 0;
    for (const spec of aliasSpecs) {
      if (spec.compact.length >= 5 && token.length >= spec.compact.length * 1.7) {
        let pos = 0;
        let localHits = 0;
        const stepLen = spec.compact.length;
        while (pos + Math.floor(stepLen * 0.75) <= token.length) {
          const chunk = token.slice(pos, pos + stepLen);
          if (phraseSimilarity(chunk, spec.compact) >= threshold) {
            localHits += 1;
            pos += stepLen;
          } else {
            pos += 1;
          }
        }
        if (localHits > gluedMatches) {
          gluedMatches = localHits;
        }
      }
    }

    if (gluedMatches > 0) {
      occurrences += gluedMatches;
    }

    i += 1;
  }

  return { occurrences, wordsCount };
}

/**
 * Stateful incremental tracker for Web Speech API result streams.
 * Prevents double-counting as an interim utterance evolves and later finalizes.
 */
export interface StreamTrackerState {
  /** Number of occurrences already emitted for each resultIndex */
  emittedCountsByIndex: Record<number, number>;
  /** Number of words already emitted for each resultIndex */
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

/**
 * Computes incremental new Dhikr occurrences and new words for a specific Web Speech result index.
 */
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
