import React from 'react';
import {
  BarChart3,
  Bookmark,
  BookMarked,
  BookOpen,
  CircleDot,
  Compass,
  Play,
  Settings,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { RecitationPlayerHandle } from '../hooks/useRecitationPlayer';
import { ActiveTab, DhikrItem } from '../types';
import { BookmarkItem } from '../utils/bookmarks';
import { buildDhikrQueue } from '../utils/speechQueue';
import { LibrarySectionTab } from './LibraryView';

interface HomeViewProps {
  dhikrs: DhikrItem[];
  activeDhikr: DhikrItem;
  todayCount: number;
  lifetimeCount: number;
  streakDays: number;
  bookmarks: BookmarkItem[];
  player: RecitationPlayerHandle;
  quranArabicOnly: boolean;
  onNavigateTab: (tab: ActiveTab) => void;
  onOpenLibrarySection: (section: LibrarySectionTab) => void;
  onOpenAutoRecite: () => void;
  onSelectDhikr: (id: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  dhikrs,
  activeDhikr,
  todayCount,
  lifetimeCount,
  streakDays,
  bookmarks,
  player,
  quranArabicOnly,
  onNavigateTab,
  onOpenLibrarySection,
  onOpenAutoRecite,
  onSelectDhikr,
}) => {
  const activeTrackId = `dhikr-${activeDhikr.id}`;
  const isHearingActive = player.isPlaying && player.activeTrackId === activeTrackId;
  const pct = activeDhikr.target
    ? Math.min(100, Math.round((activeDhikr.count / activeDhikr.target) * 100))
    : 0;

  const hearDhikr = (item: DhikrItem) => {
    player.toggleSingle({
      id: `dhikr-${item.id}`,
      label: item.title,
      arabicText: item.arabic || item.title,
      fallbackText: item.title,
      lang: item.arabic ? 'ar-SA' : 'en-US',
    });
  };

  const hearAllDhikrs = () => {
    if (player.isPlaying && player.playlistTitle === 'All Saved Dhikrs') {
      player.stop();
      return;
    }
    player.playTracks(buildDhikrQueue(dhikrs), 'All Saved Dhikrs', 0);
  };

  const visibleBookmarksCount = bookmarks.filter(
    (b) => b.kind === 'quran' || b.kind === 'dhikr'
  ).length;

  const selectionCards: Array<{
    id: string;
    title: string;
    arabic: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    accent?: 'emerald' | 'gold';
    onClick: () => void;
  }> = [
    {
      id: 'sel-counter',
      title: 'Tasbih Counter',
      arabic: 'تسبيح',
      subtitle: 'Manual, Sound, Voice & Auto',
      icon: CircleDot,
      accent: 'emerald',
      onClick: () => onNavigateTab('counter'),
    },
    {
      id: 'sel-dhikrs',
      title: 'Default & My Dhikrs',
      arabic: 'أذكار',
      subtitle: `${dhikrs.length} saved · Edit & Hear all`,
      icon: BookOpen,
      onClick: () => onNavigateTab('dhikrs'),
    },
    {
      id: 'sel-quran',
      title: 'Holy Quran',
      arabic: 'القرآن',
      subtitle: '114 Surahs · Mishary Alafasy',
      icon: BookMarked,
      accent: 'emerald',
      onClick: () => onOpenLibrarySection('quran'),
    },
    {
      id: 'sel-qibla',
      title: 'Qibla Finder',
      arabic: 'القبلة',
      subtitle: 'Live GPS location & Kaaba compass',
      icon: Compass,
      accent: 'gold',
      onClick: () => onNavigateTab('qibla'),
    },
    {
      id: 'sel-bookmarks',
      title: 'Bookmarks',
      arabic: 'محفوظات',
      subtitle:
        visibleBookmarksCount > 0
          ? `${visibleBookmarksCount} saved · Read or Hear`
          : 'Save Surahs, Ayahs & Dhikrs',
      icon: Bookmark,
      accent: 'gold',
      onClick: () => onOpenLibrarySection('bookmarks'),
    },
    {
      id: 'sel-history',
      title: 'History & Stats',
      arabic: 'إحصائيات',
      subtitle: `${lifetimeCount.toLocaleString()} lifetime · 7-day chart`,
      icon: BarChart3,
      onClick: () => onNavigateTab('history'),
    },
    {
      id: 'sel-settings',
      title: 'Settings & Sync',
      arabic: 'إعدادات',
      subtitle: 'Quran Arabic Only, voice & cloud',
      icon: Settings,
      onClick: () => onNavigateTab('settings'),
    },
  ];

  const quickDhikrs = dhikrs.slice(0, 4);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col min-h-0 overflow-y-auto scroll-quiet px-4 pt-4 pb-6 lg:px-8 lg:py-6 space-y-5">
        {/* Serene Greeting & Compact Today Telemetry */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-arabic text-left text-xl text-[var(--accent-emerald-text)]" dir="rtl">
              السَّلَامُ عَلَيْكُمْ
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight">
              Tasbeehly
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              Tasbih, Holy Quran, Qibla Finder, Bookmarks &amp; Stats
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('history')}
            className="flex items-center gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-left hover:bg-[var(--bg-surface-muted)] cursor-pointer"
          >
            <div>
              <p className="text-[11px] text-[var(--text-muted)]">Today</p>
              <p className="font-mono-num text-base font-bold text-[var(--text-primary)]">
                {todayCount.toLocaleString()}
              </p>
            </div>
            <div className="h-7 w-px bg-[var(--border-hairline)]" />
            <div>
              <p className="text-[11px] text-[var(--text-muted)]">Streak</p>
              <p className="font-mono-num text-base font-bold text-[var(--accent-gold)]">
                {streakDays}d
              </p>
            </div>
          </button>
        </div>

        {/* Active Dhikr Resume Hero Card */}
        <section
          aria-label="Current Tasbih session"
          className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--accent-gold)]">
                Active Dhikr
              </span>
              {activeDhikr.arabic && (
                <p
                  dir="rtl"
                  className="mt-1 py-0.5 font-arabic text-left text-2xl sm:text-3xl leading-[1.7] text-[var(--accent-emerald-text)] line-clamp-1"
                >
                  {activeDhikr.arabic}
                </p>
              )}
              <h2 className="text-lg font-bold text-[var(--text-primary)] truncate">
                {activeDhikr.title}
              </h2>
              {!quranArabicOnly && activeDhikr.meaning && (
                <p className="text-xs text-[var(--text-muted)] truncate">
                  {activeDhikr.meaning}
                </p>
              )}
            </div>

            <div className="text-right shrink-0">
              <span className="font-mono-num text-2xl font-bold text-[var(--text-primary)]">
                {activeDhikr.count.toLocaleString()}
              </span>
              <span className="font-mono-num text-xs text-[var(--text-muted)]">
                {' '}
                / {activeDhikr.target ? activeDhikr.target.toLocaleString() : '∞'}
              </span>
            </div>
          </div>

          {activeDhikr.target && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ring-track)]">
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{
                  width: `${pct}%`,
                  backgroundColor:
                    pct >= 100 ? 'var(--accent-gold)' : 'var(--accent-emerald)',
                }}
              />
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateTab('counter')}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold text-white whitespace-nowrap cursor-pointer"
              style={{ backgroundColor: 'var(--accent-emerald-btn)' }}
            >
              <Play className="h-4 w-4 fill-current" />
              Continue Tasbih
            </button>

            <div className="grid grid-cols-2 sm:flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenAutoRecite}
                className="flex min-h-[44px] sm:min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                Auto-Recite
              </button>

              <button
                type="button"
                onClick={() => hearDhikr(activeDhikr)}
                aria-label={isHearingActive ? `Stop hearing ${activeDhikr.title}` : `Hear ${activeDhikr.title}`}
                className="flex min-h-[44px] sm:min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] whitespace-nowrap cursor-pointer"
              >
                {isHearingActive ? (
                  <>
                    <Square className="h-3.5 w-3.5 text-[var(--accent-gold)] fill-current" />
                    Stop
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4 text-[var(--accent-emerald-text)]" />
                    Hear
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        {/* All Selections Grid */}
        <section aria-label="All app sections" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              All Selections
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={hearAllDhikrs}
                className="flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] whitespace-nowrap cursor-pointer"
              >
                {player.isPlaying && player.playlistTitle === 'All Saved Dhikrs' ? (
                  <>
                    <Square className="h-3 w-3 text-[var(--accent-gold)] fill-current" />
                    Stop Dhikrs
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-[var(--accent-emerald-text)]" />
                    Hear Dhikrs
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            {selectionCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={card.onClick}
                  className="group flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-left hover:border-[var(--accent-emerald)] hover:bg-[var(--bg-surface-muted)] cursor-pointer min-h-[118px]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        card.accent === 'gold'
                          ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                          : 'bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald-text)]'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span
                      dir="rtl"
                      className="font-arabic text-base text-[var(--text-muted)] group-hover:text-[var(--accent-emerald-text)]"
                    >
                      {card.arabic}
                    </span>
                  </div>

                  <div className="mt-3">
                    <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {card.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-muted)] line-clamp-2">
                      {card.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Quick Default Dhikrs Strip with Instant Hear & Count */}
        <section aria-label="Quick Dhikrs" className="space-y-2.5 pb-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Quick Dhikrs
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('dhikrs')}
              className="text-xs font-semibold text-[var(--accent-emerald-text)] hover:underline cursor-pointer"
            >
              See all {dhikrs.length}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {quickDhikrs.map((item) => {
              const speakingThis =
                player.isPlaying && player.activeTrackId === `dhikr-${item.id}`;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-3"
                >
                  <button
                    type="button"
                    onClick={() => onSelectDhikr(item.id)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {item.title}
                    </p>
                    {item.arabic && (
                      <p
                        dir="rtl"
                        className="py-0.5 font-arabic text-left text-base leading-[1.7] text-[var(--accent-emerald-text)] line-clamp-1"
                      >
                        {item.arabic}
                      </p>
                    )}
                    <p className="font-mono-num text-xs text-[var(--text-muted)] truncate">
                      {item.count}/{item.target ?? '∞'}
                      {!quranArabicOnly && item.meaning ? ` · ${item.meaning}` : ''}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => hearDhikr(item)}
                    aria-label={speakingThis ? `Stop hearing ${item.title}` : `Hear ${item.title}`}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl cursor-pointer ${
                      speakingThis
                        ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                        : 'bg-[var(--bg-surface-muted)] text-[var(--accent-emerald-text)] hover:bg-[var(--accent-emerald-soft)]'
                    }`}
                  >
                    {speakingThis ? (
                      <Square className="h-3.5 w-3.5 fill-current" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
