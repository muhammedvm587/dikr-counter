import {
  ALAFASY_RECITER_NAME,
  AYAT_AL_KURSI,
  BaithItem,
  getAlafasyAyahUrl,
  MajlisSection,
  QuranAyah,
  QuranSurahMeta,
} from '../data/islamicLibrary';
import { DhikrItem } from '../types';

export interface RecitationTrack {
  id: string;
  label: string;
  arabicText: string;
  fallbackText: string;
  audioUrl?: string;
  fallbackAudioUrl?: string;
  reciterName?: string;
  lang?: string;
}

/**
 * Splits long text into short chunks on natural punctuation or word boundaries
 * so browser SpeechSynthesis engines never silently drop long utterances.
 */
export function chunkLongText(text: string, maxChars = 160): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  // First split by common Arabic/Latin clause punctuation
  const sentences = clean
    .split(/(?<=[.!?؟،؛\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let buffer = '';

  const flush = () => {
    if (buffer.trim()) {
      chunks.push(buffer.trim());
      buffer = '';
    }
  };

  for (const sentence of sentences) {
    if (sentence.length > maxChars) {
      flush();
      const words = sentence.split(' ');
      let part = '';
      for (const word of words) {
        if ((part + ' ' + word).trim().length > maxChars && part) {
          chunks.push(part.trim());
          part = word;
        } else {
          part = (part + ' ' + word).trim();
        }
      }
      if (part.trim()) chunks.push(part.trim());
      continue;
    }

    if ((buffer + ' ' + sentence).trim().length > maxChars && buffer) {
      flush();
      buffer = sentence;
    } else {
      buffer = (buffer + ' ' + sentence).trim();
    }
  }
  flush();

  return chunks;
}

/**
 * Selects Arabic TTS text when an Arabic voice is available (or voices have not loaded yet),
 * and gracefully falls back to transliteration/title when the browser reports voices with
 * zero Arabic voice support so users always hear clear spoken audio.
 */
export function chooseBestTextForVoices(
  arabicText: string,
  fallbackText: string,
  availableVoiceLangs: string[]
): { text: string; lang: string } {
  const cleanArabic = arabicText.trim();
  const cleanFallback = fallbackText.trim();

  if (!cleanArabic) {
    return { text: cleanFallback, lang: 'en-US' };
  }

  if (availableVoiceLangs.length === 0) {
    // Voices not populated yet — prefer Arabic if available
    return { text: cleanArabic, lang: 'ar-SA' };
  }

  const hasArabicVoice = availableVoiceLangs.some((l) =>
    l.toLowerCase().startsWith('ar')
  );
  if (hasArabicVoice) {
    return { text: cleanArabic, lang: 'ar-SA' };
  }

  // No Arabic voice installed on device — use transliteration/title if available so it is audible
  if (cleanFallback) {
    return { text: cleanFallback, lang: 'en-US' };
  }

  return { text: cleanArabic, lang: 'ar-SA' };
}

export function buildSurahQueue(
  surah: QuranSurahMeta,
  ayahs: QuranAyah[],
  fallbackAudioUrls?: Record<number, string>
): RecitationTrack[] {
  return ayahs.map((ayah) => ({
    id: `surah-${surah.number}-${ayah.numberInSurah}`,
    label: `${surah.nameEnglish} ${surah.number}:${ayah.numberInSurah}`,
    arabicText: ayah.arabic,
    fallbackText:
      ayah.transliteration ||
      `${surah.nameEnglish} Ayah ${ayah.numberInSurah}`,
    audioUrl: getAlafasyAyahUrl(surah.number, ayah.numberInSurah),
    fallbackAudioUrl: fallbackAudioUrls?.[ayah.numberInSurah],
    reciterName: ALAFASY_RECITER_NAME,
    lang: 'ar-SA',
  }));
}

export function buildAyatAlKursiTrack(): RecitationTrack {
  return {
    id: 'quran-kursi',
    label: 'Ayat al-Kursi (2:255)',
    arabicText: AYAT_AL_KURSI.arabic,
    fallbackText: AYAT_AL_KURSI.transliteration || 'Ayat al-Kursi',
    audioUrl: getAlafasyAyahUrl(2, 255),
    fallbackAudioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/262.mp3',
    reciterName: ALAFASY_RECITER_NAME,
    lang: 'ar-SA',
  };
}

export function buildMajlisQueue(sections: MajlisSection[]): RecitationTrack[] {
  return sections.map((sec) => {
    const isKursi = sec.id === 'haddad-kursi';
    return {
      id: `majlis-${sec.id}`,
      label: `Step ${sec.order}: ${sec.title}`,
      arabicText: sec.ttsArabic || sec.arabic,
      fallbackText: sec.transliteration || sec.title,
      audioUrl: isKursi ? getAlafasyAyahUrl(2, 255) : undefined,
      fallbackAudioUrl: isKursi
        ? 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/262.mp3'
        : undefined,
      reciterName: isKursi ? ALAFASY_RECITER_NAME : undefined,
      lang: 'ar-SA',
    };
  });
}

export function buildBaithQueue(baith: BaithItem): RecitationTrack[] {
  const tracks: RecitationTrack[] = [];
  if (baith.refrain) {
    tracks.push({
      id: `baith-${baith.id}-refrain`,
      label: `${baith.title} · Refrain`,
      arabicText: baith.refrain.arabic,
      fallbackText: baith.refrain.transliteration || baith.title,
      lang: 'ar-SA',
    });
  }
  baith.verses.forEach((v, idx) => {
    tracks.push({
      id: `baith-${baith.id}-${idx}`,
      label: `${baith.title} · Stanza ${idx + 1}`,
      arabicText: v.arabic,
      fallbackText: v.transliteration || `${baith.title} stanza ${idx + 1}`,
      lang: 'ar-SA',
    });
  });
  return tracks;
}

export function buildDhikrQueue(dhikrs: DhikrItem[]): RecitationTrack[] {
  return dhikrs.map((d) => ({
    id: `dhikr-${d.id}`,
    label: d.title,
    arabicText: d.arabic || d.title,
    fallbackText: d.title,
    lang: d.arabic ? 'ar-SA' : 'en-US',
  }));
}
