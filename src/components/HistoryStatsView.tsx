import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DailyRecord, DhikrItem } from '../types';
import {
  calculateDailyStreak,
  DayChartBar,
  getLast7DaysSeries,
  toLocalDateKey,
} from '../utils/stats';

interface HistoryStatsViewProps {
  dhikrs: DhikrItem[];
  dailyHistory: Record<string, DailyRecord>;
  lifetimeCount: number;
  lifetimeWords: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: DayChartBar }>;
}

const DailyTrendTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-lg">
      <p className="text-xs font-semibold text-[var(--text-primary)]">
        {point.isToday ? `Today (${point.dayShort} ${point.dayNum})` : `${point.dayShort}, ${point.dateKey}`}
      </p>
      <p className="mt-1 font-mono-num text-sm font-semibold text-[var(--accent-emerald-text)]">
        {point.count.toLocaleString()} {point.count === 1 ? 'repetition' : 'repetitions'}
      </p>
      <p className="font-mono-num text-[11px] text-[var(--text-muted)]">
        {point.words.toLocaleString()} words recited
      </p>
    </div>
  );
};

interface DayTickProps {
  x?: number;
  y?: number;
  payload?: { value: string };
  series: DayChartBar[];
  selectedKey: string;
}

const DayAxisTick: React.FC<DayTickProps> = ({ x = 0, y = 0, payload, series, selectedKey }) => {
  const item = series.find((d) => d.dateKey === payload?.value);
  if (!item) return null;
  const isSelected = item.dateKey === selectedKey;
  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={0}
        y={12}
        textAnchor="middle"
        fill={isSelected ? 'var(--text-primary)' : 'var(--text-muted)'}
        fontSize={11}
        fontWeight={isSelected ? 600 : 500}
      >
        {item.dayShort}
      </text>
      <text
        x={0}
        y={25}
        textAnchor="middle"
        fill="var(--text-muted)"
        fontSize={10}
      >
        {item.dayNum}
      </text>
    </g>
  );
};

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

  const dailyAverage = Math.round(weekTotal / 7);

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

        {/* 7-Day Interactive Recharts Bar Chart */}
        <section
          aria-label="7-day Dhikr bar chart"
          data-testid="recharts-7day-trend"
          className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Last 7 Days Trend
              </h2>
              <p className="text-xs text-[var(--text-muted)] font-mono-num">
                {selectedDay.isToday ? 'Today' : selectedDay.dateKey} ·{' '}
                {selectedDay.count.toLocaleString()} repetitions ·{' '}
                {selectedDay.words.toLocaleString()} words
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono-num text-xs text-[var(--text-secondary)]">
              <span>Total: {weekTotal.toLocaleString()}</span>
              <span aria-hidden="true">·</span>
              <span>Avg: {dailyAverage.toLocaleString()}/day</span>
            </div>
          </div>

          <div className="mt-5 h-56 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartSeries}
                margin={{ top: 10, right: 8, left: -12, bottom: 16 }}
                barCategoryGap="24%"
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--border-hairline)"
                  strokeDasharray="3 4"
                />
                <XAxis
                  dataKey="dateKey"
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  tick={(props) => (
                    <DayAxisTick
                      x={Number(props.x)}
                      y={Number(props.y)}
                      payload={props.payload}
                      series={chartSeries}
                      selectedKey={selectedDay.dateKey}
                    />
                  )}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  width={42}
                  domain={[0, (dataMax: number) => Math.max(10, Math.ceil(dataMax * 1.15))]}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: 'var(--bg-surface-muted)', radius: 10, opacity: 0.55 }}
                  content={<DailyTrendTooltip />}
                />
                <Bar
                  dataKey="count"
                  name="Dhikr Count"
                  radius={[8, 8, 3, 3]}
                  maxBarSize={40}
                  minPointSize={4}
                  onClick={(barData) => {
                    const key = (barData as { dateKey?: string } | undefined)?.dateKey;
                    if (key) setSelectedDayKey(key);
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  {chartSeries.map((entry) => {
                    const isSelected = entry.dateKey === selectedDay.dateKey;
                    const fillColor = entry.isToday
                      ? 'var(--accent-gold)'
                      : 'var(--accent-emerald)';
                    const fillOpacity =
                      entry.count === 0 ? 0.22 : entry.isToday || isSelected ? 1 : 0.72;
                    return (
                      <Cell
                        key={entry.dateKey}
                        fill={fillColor}
                        fillOpacity={fillOpacity}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 flex items-center justify-end gap-4 text-[11px] text-[var(--text-muted)]">
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-xs"
                style={{ backgroundColor: 'var(--accent-emerald)', opacity: 0.85 }}
                aria-hidden="true"
              />
              Past 6 days
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-xs"
                style={{ backgroundColor: 'var(--accent-gold)' }}
                aria-hidden="true"
              />
              Today
            </span>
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
                      className="py-0.5 font-arabic text-base leading-[1.7] text-[var(--text-muted)] line-clamp-1"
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
