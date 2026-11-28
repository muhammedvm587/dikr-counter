import React, { useMemo, useState } from 'react';
import { DailyRecord, DhikrItem } from '../types';
import {
  calculateDailyStreak,
  getLast7DaysSeries,
  toLocalDateKey,
} from '../utils/stats';

interface HistoryStatsViewProps {
  dhikrs: DhikrItem[];
  dailyHistory: Record<string, DailyRecord>;
  lifetimeCount: number;
  lifetimeWords: number;
}

export const HistoryStatsView: React.FC<HistoryStatsViewProps> = ({
  dhikrs,
  dailyHistory,
  lifetimeCount,
  lifetimeWords,
}) => {
  const todayKey = toLocalDateKey();
  const todayRec = dailyHistory[todayKey];
  const todayCount = todayRec?.count ?? 0;
  const todayWords = todayRec?.words ?? 0;

  const streakDays = useMemo(
    () => calculateDailyStreak(dailyHistory, todayKey),
    [dailyHistory, todayKey]
  );

  const chartSeries = useMemo(
    () => getLast7DaysSeries(dailyHistory, todayKey),
    [dailyHistory, todayKey]
  );

  const [selectedDayKey, setSelectedDayKey] = useState<string>(todayKey);
  const selectedDay =
    chartSeries.find((d) => d.dateKey === selectedDayKey) ?? chartSeries[chartSeries.length - 1];

  const sortedByTotal = useMemo(
    () => [...dhikrs].sort((a, b) => b.totalCompleted - a.totalCompleted),
    [dhikrs]
  );

  const weekTotal = useMemo(
    () => chartSeries.reduce((acc, d) => acc + d.count, 0),
    [chartSeries]
  );

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0 overflow-y-auto scroll-quiet px-4 pt-4 pb-6 lg:px-8 lg:py-6 space-y-6">
        {/* Heading */}
        <div className="border-b border-[var(--border-hairline)] pb-4">
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            History &amp; Streaks
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Daily consistency, spoken words recited, and 7-day remembrance trend
          </p>
        </div>

        {/* Top Summary KPI Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-muted)]">Today&apos;s Dhikr</p>
            <p
              data-testid="stat-today"
              className="mt-1.5 font-mono-num text-2xl font-semibold text-[var(--text-primary)]"
            >
              {todayCount.toLocaleString()}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)] font-mono-num">
              {todayWords.toLocaleString()} words today
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-muted)]">Current Streak</p>
            <p
              data-testid="stat-streak"
              className="mt-1.5 font-mono-num text-2xl font-semibold text-[var(--accent-gold)]"
            >
              {streakDays} {streakDays === 1 ? 'day' : 'days'}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              {streakDays > 0 ? 'Keep the rhythm alive' : 'Begin today to start'}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-muted)]">Lifetime Total</p>
            <p
              data-testid="stat-lifetime"
              className="mt-1.5 font-mono-num text-2xl font-semibold text-[var(--accent-emerald-text)]"
            >
              {lifetimeCount.toLocaleString()}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">All repetitions</p>
          </div>

          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-muted)]">Words Recited</p>
            <p className="mt-1.5 font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
              {lifetimeWords.toLocaleString()}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">Voice &amp; counted</p>
          </div>
        </div>

        {/* 7-Day Interactive Bar Chart */}
        <section
          aria-label="7-day Dhikr bar chart"
          className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Last 7 Days</h2>
              <p className="text-xs text-[var(--text-muted)] font-mono-num">
                {selectedDay.isToday ? 'Today' : selectedDay.dateKey} ·{' '}
                {selectedDay.count.toLocaleString()} repetitions ·{' '}
                {selectedDay.words.toLocaleString()} words
              </p>
            </div>
            <span className="font-mono-num text-xs font-medium text-[var(--text-secondary)]">
              7-day total: {weekTotal.toLocaleString()}
            </span>
          </div>

          <div className="mt-6 grid h-44 grid-cols-7 items-end gap-2 sm:gap-4">
            {chartSeries.map((bar) => {
              const isSelected = bar.dateKey === selectedDay.dateKey;
              return (
                <button
                  key={bar.dateKey}
                  type="button"
                  onClick={() => setSelectedDayKey(bar.dateKey)}
                  aria-label={`${bar.dayShort} ${bar.dayNum}: ${bar.count} repetitions`}
                  className="group flex h-full flex-col items-center justify-end gap-2 focus-visible:outline-2 focus-visible:outline-[var(--accent-gold)] rounded-xl cursor-pointer"
                >
                  <span className="font-mono-num text-[11px] text-[var(--text-muted)] group-hover:text-[var(--text-primary)]">
                    {bar.count > 0 ? bar.count : ''}
                  </span>
                  <div className="flex w-full max-w-[36px] flex-1 items-end rounded-xl bg-[var(--bg-surface-muted)] p-0.5">
                    <div
                      className="w-full rounded-[10px] transition-all duration-300"
                      style={{
                        height: bar.count === 0 ? '4px' : `${bar.heightPct}%`,
                        backgroundColor: bar.isToday
                          ? 'var(--accent-gold)'
                          : isSelected
                          ? 'var(--accent-emerald)'
                          : 'var(--accent-emerald)',
                        opacity: bar.count === 0 ? 0.25 : isSelected || bar.isToday ? 1 : 0.65,
                      }}
                    />
                  </div>
                  <div className="flex flex-col items-center leading-tight">
                    <span
                      className={`text-[11px] font-medium ${
                        isSelected
                          ? 'text-[var(--text-primary)] font-semibold'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {bar.dayShort}
                    </span>
                    <span className="font-mono-num text-[10px] text-[var(--text-muted)]">
                      {bar.dayNum}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Per-Dhikr Lifetime Breakdown */}
        <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Remembrance Breakdown
          </h2>
          <div className="mt-3 divide-y divide-[var(--border-hairline)]">
            {sortedByTotal.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 py-3 first:pt-1 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                    {item.title}
                  </p>
                  {item.arabic && (
                    <p
                      className="font-arabic text-base text-[var(--text-muted)] truncate"
                      dir="rtl"
                    >
                      {item.arabic}
                    </p>
                  )}
                </div>
                <div className="text-right shrink-0 font-mono-num">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {item.totalCompleted.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Active {item.count}/{item.target ?? '∞'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
