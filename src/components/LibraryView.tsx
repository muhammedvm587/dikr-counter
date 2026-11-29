import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Loader2,
  Search,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  ALAFASY_RECITER_NAME,
  AYAT_AL_KURSI,
  getAlafasyAyahUrl,
  OFFLINE_QURAN_SURAHS,
  QURAN_SURAH_META,
  QuranAyah,
  QuranSurahMeta,
} from '../data/islamicLibrary';
import { RecitationPlayerHandle } from '../hooks/useRecitationPlayer';
import { DhikrItem } from '../types';
import {
  BookmarkItem,
  filterBookmarks,
  isBookmarked,
  makeBookmarkId,
} from '../utils/bookmarks';
import { buildAyatAlKursiTrack, buildSurahQueue } from '../utils/speechQueue';

export type LibrarySectionTab = 'quran' | 'bookmarks';

interface LibraryViewProps {
  bookmarks: BookmarkItem[];
  dhikrs: DhikrItem[];
  player: RecitationPlayerHandle;
  quranArabicOnly: boolean;
  onToggleQuranArabicOnly: (arabicOnly: boolean) => void;
  initialTab?: LibrarySectionTab;
  onToggleBookmark: (item: Omit<BookmarkItem, 'createdAt'>) => void;
  onOpenDhikrById: (dhikrId: string) => void;
}

const QURAN_CACHE_KEY = 'sakinah_quran_cache_v1';
const surahAudioUrlCache: Record<number, Record<number, string>> = {};

async function fetchSurahBackupAudioUrls(surahNum: number): Promise<Record<number, string>> {
  if (surahAudioUrlCache[surahNum]) {
    return surahAudioUrlCache[surahNum];
  }
  try {
    const res = await fetch(`https://api.alquran.cloud/v1/surah/${surahNum}/ar.alafasy`);
    if (!res.ok) return {};
    const json = (await res.json()) as {
      data?: { ayahs?: Array<{ numberInSurah: number; audio?: string }> };
    };
    const map: Record<number, string> = {};
    for (const a of json.data?.ayahs ?? []) {
      if (a.audio) map[a.numberInSurah] = a.audio;
    }
    if (Object.keys(map).length > 0) {
      surahAudioUrlCache[surahNum] = map;
    }
    return map;
  } catch {
    return {};
  }
}

function loadCachedSurah(surahNum: number): QuranAyah[] | null {
  if (OFFLINE_QURAN_SURAHS[surahNum]) {
    return OFFLINE_QURAN_SURAHS[surahNum];
  }
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(`${QURAN_CACHE_KEY}_${surahNum}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as QuranAyah[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function saveCachedSurah(surahNum: number, ayahs: QuranAyah[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(`${QURAN_CACHE_KEY}_${surahNum}`, JSON.stringify(ayahs));
  } catch {
    // ignore quota errors
  }
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  bookmarks,
  dhikrs,
  player,
  quranArabicOnly,
  onToggleQuranArabicOnly,
  initialTab = 'quran',
  onToggleBookmark,
  onOpenDhikrById,
}) => {
  const [subTab, setSubTab] = useState<LibrarySectionTab>(initialTab);

  // Quran state
  const [quranSearch, setQuranSearch] = useState('');
  const [activeSurah, setActiveSurah] = useState<QuranSurahMeta | null>(null);
  const [showKursiCard, setShowKursiCard] = useState(false);
  const [surahAyahs, setSurahAyahs] = useState<QuranAyah[]>([]);
  const [surahBackupAudioMap, setSurahBackupAudioMap] = useState<Record<number, string>>({});
  const [surahLoading, setSurahLoading] = useState(false);
  const [surahError, setSurahError] = useState<string | null>(null);
  const [arabicScale, setArabicScale] = useState<'md' | 'lg' | 'xl'>('lg');

  // Bookmarks filter (Quran & Dhikr only)
  const [bookmarkFilter, setBookmarkFilter] = useState<'all' | 'quran' | 'dhikr'>('all');

  useEffect(() => {
    setSubTab(initialTab);
  }, [initialTab]);

  // Only show Quran and Dhikr bookmarks
  const visibleBookmarks = useMemo(
    () => bookmarks.filter((b) => b.kind === 'quran' || b.kind === 'dhikr'),
    [bookmarks]
  );

  const handleToggleSingleHear = (
    id: string,
    label: string,
    arabicText: string,
    fallbackText: string,
    audioUrl?: string,
    fallbackAudioUrl?: string,
    reciterName?: string
  ) => {
    player.toggleSingle({
      id,
      label,
      arabicText,
      fallbackText,
      audioUrl,
      fallbackAudioUrl,
      reciterName,
      lang: 'ar-SA',
    });
  };

  const handleHearFullSurah = (meta: QuranSurahMeta, ayahs: QuranAyah[], startIdx = 0) => {
    const title = `Surah ${meta.nameEnglish}`;
    if (startIdx === 0 && player.isPlaying && player.playlistTitle === title) {
      player.stop();
      return;
    }
    if (ayahs.length === 0) return;
    const queue = buildSurahQueue(meta, ayahs, surahBackupAudioMap);
    player.playTracks(queue, title, startIdx);
  };

  const handleHearBookmark = (bm: BookmarkItem) => {
    const bmTrackId = `bm-${bm.id}`;
    if (player.isPlaying && player.activeTrackId === bmTrackId) {
      player.stop();
      return;
    }
    if (bm.kind === 'dhikr') {
      const found = dhikrs.find((d) => d.id === bm.refId);
      if (found) {
        handleToggleSingleHear(
          `dhikr-${found.id}`,
          found.title,
          found.arabic || found.title,
          found.title
        );
        return;
      }
    }
    if (bm.kind === 'quran') {
      if (bm.refId === 'kursi') {
        player.toggleSingle(buildAyatAlKursiTrack());
        return;
      }
      const surahNum = Number(bm.refId);
      const cached = loadCachedSurah(surahNum);
      if (cached && bm.ayahNumber) {
        const ayah = cached.find((a) => a.numberInSurah === bm.ayahNumber);
        if (ayah) {
          handleToggleSingleHear(
            `surah-${surahNum}-${ayah.numberInSurah}`,
            bm.title,
            ayah.arabic,
            ayah.transliteration || bm.title,
            getAlafasyAyahUrl(surahNum, ayah.numberInSurah),
            undefined,
            ALAFASY_RECITER_NAME
          );
          return;
        }
      }
    }
    handleToggleSingleHear(
      bmTrackId,
      bm.title,
      bm.arabicPreview || bm.title,
      bm.title
    );
  };

  const openSurah = async (meta: QuranSurahMeta, autoPlay = false) => {
    setShowKursiCard(false);
    setActiveSurah(meta);
    setSurahError(null);
    setSurahBackupAudioMap(surahAudioUrlCache[meta.number] ?? {});

    // Preload backup Alafasy CDN URLs in background without blocking playback
    void fetchSurahBackupAudioUrls(meta.number).then((audioMap) => {
      setSurahBackupAudioMap(audioMap);
    });

    const cached = loadCachedSurah(meta.number);
    if (cached) {
      setSurahAyahs(cached);
      setSurahLoading(false);
      if (autoPlay) {
        handleHearFullSurah(meta, cached, 0);
      }
      return;
    }

    setSurahAyahs([]);
    setSurahLoading(true);
    try {
      const res = await fetch(
        `https://api.alquran.cloud/v1/surah/${meta.number}/editions/quran-uthmani,en.asad`
      );
      if (!res.ok) throw new Error('Unable to load Surah right now.');
      const json = (await res.json()) as {
        data?: Array<{ ayahs?: Array<{ numberInSurah: number; text: string }> }>;
      };
      const arList = json.data?.[0]?.ayahs ?? [];
      const enList = json.data?.[1]?.ayahs ?? [];
      if (arList.length === 0) throw new Error('Surah text unavailable.');
      const combined: QuranAyah[] = arList.map((a, idx) => ({
        numberInSurah: a.numberInSurah,
        arabic: a.text,
        translation: enList[idx]?.text ?? '',
      }));
      saveCachedSurah(meta.number, combined);
      setSurahAyahs(combined);
      if (autoPlay) {
        handleHearFullSurah(meta, combined, 0);
      }
    } catch {
      setSurahError(
        'Could not fetch this Surah while offline. Built-in Surahs (Al-Fatiha, Ash-Sharh, Al-Qadr, Al-Asr, Al-Kawthar, Al-Kafirun, Al-Ikhlas, Al-Falaq, An-Nas, and Ayat al-Kursi) are always available offline.'
      );
    } finally {
      setSurahLoading(false);
    }
  };

  const filteredSurahs = useMemo(() => {
    const q = quranSearch.trim().toLowerCase();
    if (!q) return QURAN_SURAH_META;
    return QURAN_SURAH_META.filter(
      (s) =>
        s.nameEnglish.toLowerCase().includes(q) ||
        s.nameArabic.includes(q) ||
        String(s.number) === q
    );
  }, [quranSearch]);

  const filteredBookmarks = useMemo(
    () => filterBookmarks(visibleBookmarks, bookmarkFilter),
    [visibleBookmarks, bookmarkFilter]
  );

  const handleOpenBookmark = (bm: BookmarkItem) => {
    if (bm.kind === 'dhikr') {
      onOpenDhikrById(bm.refId);
      return;
    }
    if (bm.kind === 'quran') {
      setSubTab('quran');
      if (bm.refId === 'kursi') {
        setActiveSurah(null);
        setShowKursiCard(true);
        return;
      }
      const num = Number(bm.refId);
      const meta = QURAN_SURAH_META.find((s) => s.number === num);
      if (meta) {
        void openSurah(meta);
      }
    }
  };

  const arabicTextClass =
    arabicScale === 'xl'
      ? 'text-[30px] leading-[2.2]'
      : arabicScale === 'lg'
      ? 'text-[26px] leading-[2.1]'
      : 'text-[22px] leading-[2.0]';

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0 px-4 pt-4 pb-4 lg:px-8 lg:py-6">
        {/* Top Holy Quran Header & 2-Tab Sub-Navigation */}
        <div className="border-b border-[var(--border-hairline)] pb-3.5 space-y-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              Holy Quran &amp; Bookmarks
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              114 Surahs · Voice: {ALAFASY_RECITER_NAME}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Quran and Bookmarks sections"
            className="grid grid-cols-2 gap-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] p-1"
          >
            {(
              [
                { id: 'quran', label: 'Holy Quran' },
                {
                  id: 'bookmarks',
                  label:
                    visibleBookmarks.length > 0
                      ? `Bookmarks (${visibleBookmarks.length})`
                      : 'Bookmarks',
                },
              ] as const
            ).map((t) => {
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSubTab(t.id);
                  }}
                  className={`min-h-[40px] rounded-xl px-2 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-emerald-text)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content Area */}
        <div className="mt-4 flex-1 overflow-y-auto scroll-quiet pb-4">
          {/* ================= QURAN TAB ================= */}
          {subTab === 'quran' && (
            <>
              {showKursiCard ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setShowKursiCard(false)}
                      className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      All Surahs
                    </button>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={quranArabicOnly}
                        onClick={() => onToggleQuranArabicOnly(!quranArabicOnly)}
                        className={`min-h-[40px] rounded-xl border px-3 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                          quranArabicOnly
                            ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald-text)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {quranArabicOnly ? 'Arabic Only' : 'Arabic + Meaning'}
                      </button>

                      <button
                        type="button"
                        onClick={() => player.toggleSingle(buildAyatAlKursiTrack())}
                        className="flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white cursor-pointer"
                        style={{
                          backgroundColor:
                            player.isPlaying && player.activeTrackId === 'quran-kursi'
                              ? 'var(--accent-gold)'
                              : 'var(--accent-emerald-btn)',
                        }}
                      >
                        {player.isPlaying && player.activeTrackId === 'quran-kursi' ? (
                          <>
                            <Square className="h-3.5 w-3.5 fill-current" />
                            Stop
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5" />
                            Hear Alafasy
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onToggleBookmark({
                            id: makeBookmarkId('quran', 'kursi', 255),
                            kind: 'quran',
                            refId: 'kursi',
                            ayahNumber: 255,
                            title: 'Ayat al-Kursi (2:255)',
                            subtitle: 'Al-Baqarah · 2:255',
                            arabicPreview: AYAT_AL_KURSI.arabic.slice(0, 72),
                          })
                        }
                        aria-label="Bookmark Ayat al-Kursi"
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] cursor-pointer"
                      >
                        <Bookmark
                          className="h-4 w-4"
                          fill={
                            isBookmarked(bookmarks, makeBookmarkId('quran', 'kursi', 255))
                              ? 'var(--accent-gold)'
                              : 'none'
                          }
                          color={
                            isBookmarked(bookmarks, makeBookmarkId('quran', 'kursi', 255))
                              ? 'var(--accent-gold)'
                              : 'currentColor'
                          }
                        />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
                    <div>
                      <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                        آيَةُ الْكُرْسِيِّ · Ayat al-Kursi
                      </h2>
                      <p className="text-xs text-[var(--text-muted)]">
                        Al-Baqarah 2:255 · Voice: {ALAFASY_RECITER_NAME}
                      </p>
                    </div>
                    <p
                      dir="rtl"
                      className={`font-arabic text-right text-[var(--accent-emerald-text)] ${arabicTextClass}`}
                    >
                      {AYAT_AL_KURSI.arabic}
                    </p>
                    {!quranArabicOnly && (
                      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                        {AYAT_AL_KURSI.translation}
                      </p>
                    )}
                  </div>
                </div>
              ) : activeSurah ? (
                <div className="space-y-4">
                  {/* Surah Reader Top Controls */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSurah(null);
                        }}
                        className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        All Surahs
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onToggleBookmark({
                            id: makeBookmarkId('quran', String(activeSurah.number)),
                            kind: 'quran',
                            refId: String(activeSurah.number),
                            title: `Surah ${activeSurah.nameEnglish}`,
                            subtitle: `${activeSurah.ayahCount} Ayahs`,
                            arabicPreview: activeSurah.nameArabic,
                          })
                        }
                        aria-label={`Bookmark Surah ${activeSurah.nameEnglish}`}
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] cursor-pointer"
                      >
                        <Bookmark
                          className="h-4 w-4"
                          fill={
                            isBookmarked(bookmarks, makeBookmarkId('quran', String(activeSurah.number)))
                              ? 'var(--accent-gold)'
                              : 'none'
                          }
                          color={
                            isBookmarked(bookmarks, makeBookmarkId('quran', String(activeSurah.number)))
                              ? 'var(--accent-gold)'
                              : 'currentColor'
                          }
                        />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={quranArabicOnly}
                          onClick={() => onToggleQuranArabicOnly(!quranArabicOnly)}
                          className={`min-h-[38px] rounded-xl border px-2.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                            quranArabicOnly
                              ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald-text)]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {quranArabicOnly ? 'Arabic Only' : 'Arabic + Meaning'}
                        </button>

                        <button
                          type="button"
                          disabled={surahAyahs.length === 0}
                          onClick={() => handleHearFullSurah(activeSurah, surahAyahs, 0)}
                          className="flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-white whitespace-nowrap disabled:opacity-50 cursor-pointer"
                          style={{
                            backgroundColor:
                              player.isPlaying &&
                              player.playlistTitle === `Surah ${activeSurah.nameEnglish}`
                                ? 'var(--accent-gold)'
                                : 'var(--accent-emerald-btn)',
                          }}
                        >
                          {player.isPlaying &&
                          player.playlistTitle === `Surah ${activeSurah.nameEnglish}` ? (
                            <>
                              <Square className="h-3.5 w-3.5 fill-current" />
                              Stop
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-3.5 w-3.5" />
                              Hear Alafasy
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5">
                        {(['md', 'lg', 'xl'] as const).map((sz, idx) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setArabicScale(sz)}
                            aria-label={`Set Arabic font size ${sz}`}
                            className={`h-8 px-2 rounded-lg text-xs font-semibold cursor-pointer ${
                              arabicScale === sz
                                ? 'bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald-text)]'
                                : 'text-[var(--text-muted)]'
                            }`}
                          >
                            {idx === 0 ? 'A-' : idx === 1 ? 'A' : 'A+'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Surah Banner */}
                  <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 text-center">
                    <p className="font-arabic text-3xl text-[var(--accent-emerald-text)]" dir="rtl">
                      {activeSurah.nameArabic}
                    </p>
                    <h2 className="mt-1 font-display text-xl font-bold text-[var(--text-primary)]">
                      {activeSurah.number}. {activeSurah.nameEnglish}
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      {activeSurah.ayahCount} Ayahs · {activeSurah.revelation} · {ALAFASY_RECITER_NAME}
                    </p>
                    {activeSurah.number !== 1 && activeSurah.number !== 9 && (
                      <p
                        dir="rtl"
                        className="mt-3 pt-3 border-t border-[var(--border-hairline)] font-arabic text-2xl text-[var(--text-primary)]"
                      >
                        بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                      </p>
                    )}
                  </div>

                  {surahLoading && (
                    <div className="flex items-center justify-center gap-2 py-12 text-xs text-[var(--text-muted)]">
                      <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-emerald)]" />
                      Loading Surah {activeSurah.nameEnglish}...
                    </div>
                  )}

                  {surahError && (
                    <div
                      role="alert"
                      className="rounded-2xl border border-[var(--border-strong)] bg-[var(--accent-gold-soft)] p-4 text-xs leading-relaxed text-[var(--text-primary)]"
                    >
                      {surahError}
                    </div>
                  )}

                  {/* Ayah Cards */}
                  <div className="space-y-3">
                    {surahAyahs.map((ayah, ayahIdx) => {
                      const ayahBmId = makeBookmarkId(
                        'quran',
                        String(activeSurah.number),
                        ayah.numberInSurah
                      );
                      const saved = isBookmarked(bookmarks, ayahBmId);
                      const speakKey = `surah-${activeSurah.number}-${ayah.numberInSurah}`;
                      const isPlayingThis = player.isPlaying && player.activeTrackId === speakKey;

                      return (
                        <article
                          key={ayah.numberInSurah}
                          className={`rounded-2xl border bg-[var(--bg-surface)] p-4 space-y-2.5 ${
                            isPlayingThis
                              ? 'border-[var(--accent-gold)]'
                              : 'border-[var(--border-hairline)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono-num text-xs font-semibold text-[var(--accent-gold)]">
                              {activeSurah.number}:{ayah.numberInSurah}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  if (isPlayingThis) {
                                    player.stop();
                                  } else {
                                    handleHearFullSurah(activeSurah, surahAyahs, ayahIdx);
                                  }
                                }}
                                aria-label={`Listen to Ayah ${ayah.numberInSurah} by Alafasy`}
                                className={`flex h-9 w-9 items-center justify-center rounded-xl cursor-pointer ${
                                  isPlayingThis
                                    ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                                    : 'text-[var(--accent-emerald-text)] hover:bg-[var(--bg-surface-muted)]'
                                }`}
                              >
                                {isPlayingThis ? (
                                  <Square className="h-3.5 w-3.5 fill-current" />
                                ) : (
                                  <Volume2 className="h-4 w-4" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onToggleBookmark({
                                    id: ayahBmId,
                                    kind: 'quran',
                                    refId: String(activeSurah.number),
                                    ayahNumber: ayah.numberInSurah,
                                    title: `${activeSurah.nameEnglish} ${activeSurah.number}:${ayah.numberInSurah}`,
                                    subtitle: `${activeSurah.nameArabic}`,
                                    arabicPreview: ayah.arabic.slice(0, 72),
                                  })
                                }
                                aria-label={`Bookmark Ayah ${activeSurah.number}:${ayah.numberInSurah}`}
                                className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                              >
                                <Bookmark
                                  className="h-4 w-4"
                                  fill={saved ? 'var(--accent-gold)' : 'none'}
                                  color={saved ? 'var(--accent-gold)' : 'currentColor'}
                                />
                              </button>
                            </div>
                          </div>

                          <p
                            dir="rtl"
                            className={`font-arabic text-right text-[var(--text-primary)] ${arabicTextClass}`}
                          >
                            {ayah.arabic}
                          </p>

                          {!quranArabicOnly && ayah.translation && (
                            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                              {ayah.translation}
                            </p>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Quran Settings Strip (Arabic Only Toggle + Alafasy Reciter) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        Reciter: {ALAFASY_RECITER_NAME}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        114 Surahs · Tap any speaker icon to listen
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={quranArabicOnly}
                      onClick={() => onToggleQuranArabicOnly(!quranArabicOnly)}
                      className={`min-h-[36px] rounded-xl border px-3 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                        quranArabicOnly
                          ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald-text)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]'
                      }`}
                    >
                      Quran Arabic Only: {quranArabicOnly ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  {/* Quran Search */}
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input
                      type="search"
                      value={quranSearch}
                      onChange={(e) => setQuranSearch(e.target.value)}
                      placeholder="Search any of 114 Surahs (e.g. Fatiha, Ya-Sin, Al-Mulk, 112)..."
                      aria-label="Search Quran Surahs"
                      className="min-h-[44px] w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-10 pr-4 text-sm text-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent-emerald)]"
                    />
                  </div>

                  {/* Quick Beloved Surahs Bar */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setShowKursiCard(true)}
                      className="min-h-[38px] rounded-xl border border-[var(--border-strong)] bg-[var(--accent-gold-soft)] px-3 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                    >
                      Ayat al-Kursi
                    </button>
                    {[1, 36, 56, 67, 112, 113, 114].map((num) => {
                      const s = QURAN_SURAH_META.find((m) => m.number === num);
                      if (!s) return null;
                      return (
                        <button
                          key={num}
                          type="button"
                          onClick={() => void openSurah(s)}
                          className="min-h-[38px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                        >
                          {s.nameEnglish}
                        </button>
                      );
                    })}
                  </div>

                  {/* Surah Directory List */}
                  <div className="space-y-2">
                    {filteredSurahs.length === 0 ? (
                      <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
                        <p className="text-sm font-semibold text-[var(--text-primary)]">
                          No matching Surahs found
                        </p>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          Search by Surah name (e.g. Al-Mulk, Ya-Sin) or number (1–114).
                        </p>
                        <button
                          type="button"
                          onClick={() => setQuranSearch('')}
                          className="mt-4 min-h-[40px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                        >
                          Clear search
                        </button>
                      </div>
                    ) : (
                      filteredSurahs.map((surah) => {
                      const isPlayingSurah =
                        player.isPlaying && player.playlistTitle === `Surah ${surah.nameEnglish}`;
                      return (
                        <div
                          key={surah.number}
                          className={`flex min-h-[60px] w-full items-center justify-between gap-2 rounded-2xl border bg-[var(--bg-surface)] px-3.5 py-2.5 ${
                            isPlayingSurah
                              ? 'border-[var(--accent-gold)]'
                              : 'border-[var(--border-hairline)]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => void openSurah(surah)}
                            className="flex flex-1 items-center justify-between gap-3 min-w-0 text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface-muted)] font-mono-num text-xs font-semibold text-[var(--accent-emerald-text)]">
                                {surah.number}
                              </span>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                                  {surah.nameEnglish}
                                </p>
                                <p className="text-[11px] text-[var(--text-muted)] truncate">
                                  {quranArabicOnly
                                    ? `${surah.ayahCount} Ayahs · ${surah.revelation}`
                                    : `${surah.meaning} · ${surah.ayahCount} Ayahs`}
                                </p>
                              </div>
                            </div>
                            <span
                              dir="rtl"
                              className="font-arabic text-xl text-[var(--accent-emerald-text)] shrink-0"
                            >
                              {surah.nameArabic}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (isPlayingSurah) {
                                player.stop();
                              } else {
                                void openSurah(surah, true);
                              }
                            }}
                            aria-label={
                              isPlayingSurah
                                ? `Stop Surah ${surah.nameEnglish}`
                                : `Hear Surah ${surah.nameEnglish} by Alafasy`
                            }
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl cursor-pointer ${
                              isPlayingSurah
                                ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                                : 'text-[var(--accent-emerald-text)] hover:bg-[var(--bg-surface-muted)]'
                            }`}
                          >
                            {isPlayingSurah ? (
                              <Square className="h-3.5 w-3.5 fill-current" />
                            ) : (
                              <Volume2 className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      );
                    })
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ================= BOOKMARKS TAB ================= */}
          {subTab === 'bookmarks' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'quran', label: 'Quran' },
                    { id: 'dhikr', label: 'Dhikr' },
                  ] as const
                ).map((f) => {
                  const active = bookmarkFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setBookmarkFilter(f.id)}
                      className={`min-h-[36px] rounded-xl border px-3 text-xs font-semibold cursor-pointer ${
                        active
                          ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald-text)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              {filteredBookmarks.length === 0 ? (
                <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
                  <BookOpen className="mx-auto h-8 w-8 text-[var(--text-muted)] opacity-50" />
                  <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                    No bookmarks saved yet
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Tap the bookmark icon on any Quran Surah, Ayah, or Dhikr to save it here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredBookmarks.map((bm) => (
                    <div
                      key={bm.id}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenBookmark(bm)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--accent-gold)]">
                          {bm.kind}
                        </span>
                        <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {bm.title}
                        </p>
                        {bm.arabicPreview && (
                          <p
                            dir="rtl"
                            className="mt-0.5 py-0.5 font-arabic text-left text-lg leading-[1.7] text-[var(--accent-emerald-text)] line-clamp-1"
                          >
                            {bm.arabicPreview}
                          </p>
                        )}
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleHearBookmark(bm)}
                          aria-label={`Hear bookmark ${bm.title}`}
                          className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--accent-emerald-text)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleBookmark(bm)}
                          aria-label={`Remove bookmark ${bm.title}`}
                          className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
