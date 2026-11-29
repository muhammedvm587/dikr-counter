import { DhikrItem } from '../types';

export type BookmarkKind = 'quran' | 'baith' | 'majlisnoor' | 'dhikr';

export interface BookmarkItem {
  id: string; // Deterministic key e.g. "quran:1:1", "baith:baith-burda", "majlisnoor:majlis-badr-refrain", "dhikr:preset-subhanallah"
  kind: BookmarkKind;
  refId: string; // Surah number, baith ID, majlis section ID, or dhikr ID
  ayahNumber?: number;
  title: string;
  subtitle?: string;
  arabicPreview?: string;
  createdAt: string;
}

const BOOKMARKS_STORAGE_KEY = 'sakinah_bookmarks_v1';

export function makeBookmarkId(kind: BookmarkKind, refId: string, ayahNumber?: number): string {
  return ayahNumber !== undefined ? `${kind}:${refId}:${ayahNumber}` : `${kind}:${refId}`;
}

export function isBookmarked(bookmarks: BookmarkItem[], id: string): boolean {
  return bookmarks.some((b) => b.id === id);
}

export function toggleBookmarkItem(
  bookmarks: BookmarkItem[],
  candidate: Omit<BookmarkItem, 'createdAt'>
): { next: BookmarkItem[]; added: boolean } {
  const exists = bookmarks.some((b) => b.id === candidate.id);
  if (exists) {
    return {
      next: bookmarks.filter((b) => b.id !== candidate.id),
      added: false,
    };
  }
  const created: BookmarkItem = {
    ...candidate,
    createdAt: new Date().toISOString(),
  };
  return {
    next: [created, ...bookmarks],
    added: true,
  };
}

export function filterBookmarks(
  bookmarks: BookmarkItem[],
  kind: BookmarkKind | 'all'
): BookmarkItem[] {
  if (kind === 'all') return bookmarks;
  return bookmarks.filter((b) => b.kind === kind);
}

export function loadBookmarks(): BookmarkItem[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (b): b is BookmarkItem =>
        Boolean(b && typeof b.id === 'string' && typeof b.kind === 'string' && typeof b.title === 'string')
    );
  } catch {
    return [];
  }
}

export function saveBookmarks(bookmarks: BookmarkItem[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(bookmarks));
  } catch {
    // Ignore storage quota errors
  }
}

export interface AutoRecitePrompt {
  text: string;
  lang: string;
  estimatedDurationMs: number;
}

/**
 * Resolves the spoken text, BCP-47 speech language, and fallback duration
 * for the App Auto-Recite & Count system.
 */
export function resolveAutoRecitePrompt(
  dhikr: Pick<DhikrItem, 'title' | 'arabic'>,
  preferLang: 'arabic' | 'title',
  rate: number
): AutoRecitePrompt {
  const safeRate = Math.max(0.5, Math.min(2.0, rate || 1.0));
  const useArabic = preferLang === 'arabic' && Boolean(dhikr.arabic && dhikr.arabic.trim());
  const text = useArabic ? dhikr.arabic.trim() : dhikr.title.trim();
  const lang = useArabic ? 'ar-SA' : 'en-US';
  const wordCount = Math.max(1, text.split(/\s+/).filter(Boolean).length);
  const estimatedDurationMs = Math.max(900, Math.round(((wordCount * 460 + 550) / safeRate)));
  return { text, lang, estimatedDurationMs };
}
