import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Plus } from 'lucide-react';

const DAILY_GOAL_STORAGE_KEY = 'tasbeehly_daily_dhikr_goal_v1';
const DAILY_GOAL_PRESETS = [99, 100, 300, 500, 1000] as const;

function loadDailyGoal(): number {
  if (typeof window === 'undefined' || !window.localStorage) return 99;
  try {
    const raw = window.localStorage.getItem(DAILY_GOAL_STORAGE_KEY);
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 10 && parsed <= 100000) {
      return Math.floor(parsed);
    }
    return 99;
  } catch {
    return 99;
  }
}

interface DhikrFlowChartProps {
  todayCount: number;
  streakDays: number;
  activeDhikrTitle: string;
  onQuickIncrement: () => void;
}

export const DhikrFlowChart: React.FC<DhikrFlowChartProps> = ({
  todayCount,
  streakDays,
  activeDhikrTitle,
  onQuickIncrement,
}) => {
  const [dailyGoal, setDailyGoal] = useState<number>(() => loadDailyGoal());
  const svgRef = useRef<SVGSVGElement | null>(null);
  const currentAngleRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(DAILY_GOAL_STORAGE_KEY, String(dailyGoal));
    } catch {
      // ignore storage errors
    }
  }, [dailyGoal]);

  const ratio = useMemo(
    () => (dailyGoal > 0 ? Math.min(1, Math.max(0, todayCount / dailyGoal)) : 0),
    [todayCount, dailyGoal]
  );
  const pct = Math.round(ratio * 100);
  const remaining = Math.max(0, dailyGoal - todayCount);
  const goalReached = todayCount >= dailyGoal;

  // Render & smoothly tween the circular progress arc using D3
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const size = 168;
    const cx = size / 2;
    const cy = size / 2;
    const outerRadius = 74;
    const thickness = 11;
    const innerRadius = outerRadius - thickness;
    const midRadius = (outerRadius + innerRadius) / 2;
    const TAU = Math.PI * 2;

    const svg = d3.select(svgEl);

    // Initialize static D3 layers once
    let root = svg.select<SVGGElement>('g.dhikr-flow-root');
    if (root.empty()) {
      root = svg
        .append('g')
        .attr('class', 'dhikr-flow-root')
        .attr('transform', `translate(${cx}, ${cy})`);

      // Subtle quarter milestone tick marks around outer halo
      const ticks = [0, 0.25, 0.5, 0.75];
      root
        .selectAll('line.flow-tick')
        .data(ticks)
        .enter()
        .append('line')
        .attr('class', 'flow-tick')
        .attr('x1', (d) => Math.sin(d * TAU) * (outerRadius + 4))
        .attr('y1', (d) => -Math.cos(d * TAU) * (outerRadius + 4))
        .attr('x2', (d) => Math.sin(d * TAU) * (outerRadius + 8))
        .attr('y2', (d) => -Math.cos(d * TAU) * (outerRadius + 8))
        .attr('stroke', 'var(--border-strong)')
        .attr('stroke-width', 1.5)
        .attr('stroke-linecap', 'round');

      // Full-circle track arc
      const trackArc = d3
        .arc<void>()
        .innerRadius(innerRadius)
        .outerRadius(outerRadius)
        .startAngle(0)
        .endAngle(TAU);

      root
        .append('path')
        .attr('class', 'flow-track')
        .attr('d', trackArc() || '')
        .attr('fill', 'var(--ring-track)');

      // Dynamic progress arc path
      root.append('path').attr('class', 'flow-progress');

      // Endpoint indicator dot riding the tip of the D3 progress arc
      root
        .append('circle')
        .attr('class', 'flow-tip-dot')
        .attr('r', 4.5)
        .attr('fill', 'var(--bg-surface)')
        .attr('stroke-width', 2.5);
    }

    const progressArc = d3
      .arc<number>()
      .innerRadius(innerRadius)
      .outerRadius(outerRadius)
      .startAngle(0)
      .endAngle((angle) => angle)
      .cornerRadius(thickness / 2);

    const startAngle = currentAngleRef.current;
    const targetAngle = ratio * TAU;
    const strokeColor = goalReached ? 'var(--accent-gold)' : 'var(--accent-emerald)';

    const progressPath = root.select<SVGPathElement>('path.flow-progress');
    const tipDot = root.select<SVGCircleElement>('circle.flow-tip-dot');

    const renderAngle = (angle: number) => {
      currentAngleRef.current = angle;
      progressPath
        .attr('fill', strokeColor)
        .attr('d', angle > 0.001 ? progressArc(angle) || '' : '');

      if (angle <= 0.01) {
        tipDot.attr('opacity', 0);
        return;
      }
      const x = Math.sin(angle) * midRadius;
      const y = -Math.cos(angle) * midRadius;
      tipDot
        .attr('opacity', 1)
        .attr('cx', x)
        .attr('cy', y)
        .attr('stroke', strokeColor);
    };

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || Math.abs(targetAngle - startAngle) < 0.0005) {
      renderAngle(targetAngle);
      return;
    }

    const interp = d3.interpolateNumber(startAngle, targetAngle);
    const duration = 360;
    const startedAt = performance.now();

    const step = (now: number) => {
      const elapsed = now - startedAt;
      const rawT = Math.min(1, Math.max(0, elapsed / duration));
      const easedT = d3.easeCubicOut(rawT);
      renderAngle(interp(easedT));

      if (rawT < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(step);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [ratio, goalReached]);

  return (
    <section
      aria-label="Dhikr Flow daily goal progress"
      data-testid="dhikr-flow-widget"
      className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
        {/* D3 Circular Progress Arc */}
        <div className="relative mx-auto sm:mx-0 flex h-[168px] w-[168px] shrink-0 items-center justify-center">
          <svg
            ref={svgRef}
            width={168}
            height={168}
            viewBox="0 0 168 168"
            role="img"
            aria-label={`Daily Dhikr Flow: ${todayCount} of ${dailyGoal} (${pct}%)`}
            className="overflow-visible"
          />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span
              data-testid="dhikr-flow-count"
              className={`font-mono-num text-2xl font-bold leading-none ${
                goalReached ? 'text-[var(--accent-gold)]' : 'text-[var(--text-primary)]'
              }`}
            >
              {todayCount.toLocaleString()}
            </span>
            <span className="mt-1 font-mono-num text-xs text-[var(--text-muted)]">
              of {dailyGoal.toLocaleString()}
            </span>
            <span
              data-testid="dhikr-flow-pct"
              className="mt-1 font-mono-num text-[11px] font-semibold text-[var(--accent-emerald-text)]"
            >
              {pct}%
            </span>
          </div>
        </div>

        {/* Daily Goal Details & Preset Selector */}
        <div className="min-w-0 flex-1 space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--accent-emerald-text)]">
                Dhikr Flow
              </p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-[var(--text-primary)] tracking-tight">
                {goalReached
                  ? 'Daily Dhikr Goal Complete'
                  : `${remaining.toLocaleString()} left for today's goal`}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                {streakDays > 0
                  ? `${streakDays}-day streak · Active: ${activeDhikrTitle}`
                  : `Every remembrance counts · Active: ${activeDhikrTitle}`}
              </p>
            </div>

            <button
              type="button"
              onClick={onQuickIncrement}
              data-testid="dhikr-flow-increment"
              aria-label={`Increment ${activeDhikrTitle} toward daily Dhikr Flow`}
              className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white whitespace-nowrap cursor-pointer active:scale-[0.97] transition-transform duration-150"
              style={{
                backgroundColor: goalReached
                  ? 'var(--accent-gold)'
                  : 'var(--accent-emerald-btn)',
              }}
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              +1 Count
            </button>
          </div>

          {/* Daily Goal Presets */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-[var(--text-muted)]">
              Daily goal target
            </span>
            <div
              role="radiogroup"
              aria-label="Daily Dhikr goal target"
              className="flex flex-wrap items-center gap-1.5"
            >
              {DAILY_GOAL_PRESETS.map((preset) => {
                const active = dailyGoal === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setDailyGoal(preset)}
                    className={`min-h-[36px] rounded-xl border px-3 font-mono-num text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald-text)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {preset.toLocaleString()}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
