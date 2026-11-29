import React, { useMemo } from 'react';
import {
  BarChart3,
  Bookmark,
  BookMarked,
  BookOpen,
  CircleDot,
  Clock,
  Compass,
  MessageCircle,
  Play,
  Plus,
  Settings,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { RecitationPlayerHandle } from '../hooks/useRecitationPlayer';
import { ActiveTab, DailyRecord, DhikrItem } from '../types';
import { BookmarkItem } from '../utils/bookmarks';
import { buildDhikrQueue } from '../utils/speechQueue';
import { findMostActiveDhikr } from '../utils/stats';
import { DhikrFlowChart } from './DhikrFlowChart';
import { LibrarySectionTab } from './LibraryView';

interface HomeViewProps {
  dhikrs: DhikrItem[];
  activeDhikr: DhikrItem;
  dailyHistory: Record<string, DailyRecord>;
  todayKey: string;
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
  onIncrementDhikr: (id: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  dhikrs,
  activeDhikr,
  dailyHistory,
  todayKey,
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
  onIncrementDhikr,
}) => {
  const activeTrackId = `dhikr-${activeDhikr.id}`;
  const isHearingActive = player.isPlaying && player.activeTrackId === activeTrackId;
  const pct = activeDhikr.target
    ? Math.min(100, Math.round((activeDhikr.count / activeDhikr.target) * 100))
    : 0;

  const snapshot = useMemo(
    () => findMostActiveDhikr(dhikrs, dailyHistory, todayKey, activeDhikr.id),
    [dhikrs, dailyHistory, todayKey, activeDhikr.id]
  );

  const snapshotDhikr = snapshot.dhikr;
  const snapshotHasTarget = snapshotDhikr.target !== null && snapshotDhikr.target > 0;
  const snapshotPct = snapshotHasTarget
    ? Math.min(100, Math.round((snapshotDhikr.count / (snapshotDhikr.target as number)) * 100))
    : snapshotDhikr.count > 0
    ? Math.min(100, ((snapshotDhikr.count % 33) / 33) * 100 || 100)
    : 0;
  const snapshotCompleted = snapshotHasTarget && snapshotDhikr.count >= (snapshotDhikr.target as number);
  const snapshotRemaining = snapshotHasTarget
    ? Math.max(0, (snapshotDhikr.target as number) - snapshotDhikr.count)
    : null;
  const snapshotRingRadius = 31;
  const snapshotRingCircumference = 2 * Math.PI * snapshotRingRadius;
  const snapshotRingOffset =
    snapshotRingCircumference - (snapshotPct / 100) * snapshotRingCircumference;
  const snapshotReasonLabel =
    snapshot.reason === 'today'
      ? `Most active today · ${snapshot.todayCountForDhikr.toLocaleString()} today`
      : snapshot.reason === 'session'
      ? 'Most active session'
      : snapshot.reason === 'lifetime'
      ? `Top Dhikr · ${snapshotDhikr.totalCompleted.toLocaleString()} lifetime`
      : 'Ready to begin';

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
      id: 'sel-prayer-times',
      title: 'Prayer Times',
      arabic: 'مواقيت الصلاة',
      subtitle: 'Daily Salah timings via live GPS',
      icon: Clock,
      accent: 'emerald',
      onClick: () => onNavigateTab('prayer-times'),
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
      id: 'sel-chat',
      title: 'Islamic Guide',
      arabic: 'إرشاد',
      subtitle: 'Ask Quran, Sunnah, Duas & Salah',
      icon: MessageCircle,
      accent: 'emerald',
      onClick: () => onNavigateTab('chat'),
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
              Tasbih, Holy Quran, Prayer Times, Qibla Finder &amp; Islamic Guide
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

        {/* Primary Hero Split: Active Dhikr & Dhikr Snapshot */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          {/* Active Dhikr Resume Hero Card */}
          <section
            aria-label="Current Tasbih session"
            className="flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <span className="text-xs font-semibold text-[var(--accent-gold)]">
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
            </div>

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

          {/* Dhikr Snapshot Widget (Most-Active Dhikr with Progress Ring & Quick Increment) */}
          <section
            aria-label="Dhikr Snapshot"
            data-testid="dhikr-snapshot-widget"
            className="flex flex-col justify-between rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--accent-emerald-text)]">
                  Dhikr Snapshot
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-muted)] truncate">
                  {snapshotReasonLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectDhikr(snapshotDhikr.id)}
                className="text-xs font-semibold text-[var(--accent-emerald-text)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Counter
              </button>
            </div>

            <div className="flex items-center gap-4">
              {/* Compact SVG Progress Ring */}
              <button
                type="button"
                onClick={() => onSelectDhikr(snapshotDhikr.id)}
                aria-label={`Open ${snapshotDhikr.title} in Counter (${snapshotDhikr.count} of ${snapshotDhikr.target ?? 'unlimited'})`}
                className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center cursor-pointer"
              >
                <svg
                  width={76}
                  height={76}
                  viewBox="0 0 76 76"
                  aria-hidden="true"
                  className="-rotate-90"
                >
                  <circle
                    cx={38}
                    cy={38}
                    r={snapshotRingRadius}
                    fill="none"
                    stroke="var(--ring-track)"
                    strokeWidth={6}
                  />
                  <circle
                    cx={38}
                    cy={38}
                    r={snapshotRingRadius}
                    fill="none"
                    stroke={snapshotCompleted ? 'var(--accent-gold)' : 'var(--accent-emerald)'}
                    strokeWidth={6}
                    strokeLinecap="round"
                    strokeDasharray={snapshotRingCircumference}
                    strokeDashoffset={snapshotRingOffset}
                    style={{ transition: 'stroke-dashoffset 220ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span
                    data-testid="dhikr-snapshot-pct"
                    className={`font-mono-num text-sm font-bold leading-none ${
                      snapshotCompleted ? 'text-[var(--accent-gold)]' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {snapshotHasTarget ? `${snapshotPct}%` : snapshotDhikr.count.toLocaleString()}
                  </span>
                  <span className="mt-0.5 font-mono-num text-[10px] text-[var(--text-muted)]">
                    {snapshotHasTarget ? 'goal' : 'count'}
                  </span>
                </div>
              </button>

              {/* Most-Active Dhikr Details */}
              <div className="min-w-0 flex-1 space-y-0.5">
                {snapshotDhikr.arabic && (
                  <p
                    dir="rtl"
                    className="font-arabic text-left text-xl leading-[1.6] text-[var(--accent-emerald-text)] line-clamp-1"
                  >
                    {snapshotDhikr.arabic}
                  </p>
                )}
                <h2
                  data-testid="dhikr-snapshot-title"
                  className="text-base font-bold text-[var(--text-primary)] truncate"
                >
                  {snapshotDhikr.title}
                </h2>
                <p
                  data-testid="dhikr-snapshot-count"
                  className="font-mono-num text-xs text-[var(--text-muted)]"
                >
                  {snapshotDhikr.count.toLocaleString()} /{' '}
                  {snapshotHasTarget ? snapshotDhikr.target?.toLocaleString() : '∞'}
                  {snapshotRemaining !== null
                    ? snapshotRemaining === 0
                      ? ' · Target reached'
                      : ` · ${snapshotRemaining.toLocaleString()} left`
                    : ' · Open cycle'}
                </p>
              </div>
            </div>

            {/* Quick Increment Action */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onIncrementDhikr(snapshotDhikr.id)}
                data-testid="dhikr-snapshot-increment"
                aria-label={`Increment ${snapshotDhikr.title}`}
                className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold text-white whitespace-nowrap cursor-pointer active:scale-[0.97] transition-transform duration-150"
                style={{
                  backgroundColor: snapshotCompleted
                    ? 'var(--accent-gold)'
                    : 'var(--accent-emerald-btn)',
                }}
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
                Increment
              </button>

              <button
                type="button"
                onClick={() => hearDhikr(snapshotDhikr)}
                aria-label={`Hear ${snapshotDhikr.title}`}
                className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] text-[var(--accent-emerald-text)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              >
                {player.isPlaying && player.activeTrackId === `dhikr-${snapshotDhikr.id}` ? (
                  <Square className="h-3.5 w-3.5 text-[var(--accent-gold)] fill-current" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
            </div>
          </section>
        </div>

        {/* D3 Daily Dhikr Flow Circular Progress Arc */}
        <DhikrFlowChart
          todayCount={todayCount}
          streakDays={streakDays}
          activeDhikrTitle={activeDhikr.title}
          onQuickIncrement={() => onIncrementDhikr(activeDhikr.id)}
        />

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
