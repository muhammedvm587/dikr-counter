import React, { useEffect, useRef } from 'react';
import { AudioVisualizerFrame } from '../hooks/useRecognitionEngine';

interface TasbihRingProps {
  count: number;
  target: number | null;
  title: string;
  isListening: boolean;
  isCalibrating: boolean;
  visualizerRef: React.MutableRefObject<AudioVisualizerFrame>;
  lastTapAt: number;
  onIncrement: () => void;
}

export const TasbihRing: React.FC<TasbihRingProps> = ({
  count,
  target,
  title,
  isListening,
  isCalibrating,
  visualizerRef,
  lastTapAt,
  onIncrement,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pulseRef = useRef(0);

  // Trigger a gentle ripple on every count increment
  useEffect(() => {
    if (lastTapAt > 0) {
      pulseRef.current = 1;
    }
  }, [lastTapAt]);

  // Draw the smooth circular waveform & audio-level ring around the counter
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId: number | null = null;
    const size = 312;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const baseRadius = 114;

    const readColors = () => {
      const style = getComputedStyle(document.documentElement);
      return {
        emerald: style.getPropertyValue('--accent-emerald').trim() || '#064E3B',
        gold: style.getPropertyValue('--accent-gold').trim() || '#D97706',
      };
    };

    const draw = () => {
      ctx.clearRect(0, 0, size, size);
      const { level, bars } = visualizerRef.current;
      const { emerald, gold } = readColors();

      // Decay tactile tap ripple smoothly
      if (pulseRef.current > 0.01) {
        pulseRef.current *= 0.88;
      } else {
        pulseRef.current = 0;
      }

      const activeEnergy = isListening || isCalibrating ? Math.max(level, 0.04) : 0;

      // Soft radial aura ring when listening or pulsing
      const glowStrength = Math.max(activeEnergy * 0.45, pulseRef.current * 0.35);
      if (glowStrength > 0.01) {
        const outerR = baseRadius + 18 + activeEnergy * 24 + pulseRef.current * 18;
        const grad = ctx.createRadialGradient(cx, cy, baseRadius - 6, cx, cy, outerR);
        grad.addColorStop(0, isCalibrating ? 'rgba(217, 119, 6, 0.02)' : 'rgba(16, 185, 129, 0.02)');
        grad.addColorStop(
          0.6,
          isCalibrating
            ? `rgba(217, 119, 6, ${glowStrength * 0.6})`
            : `rgba(16, 185, 129, ${glowStrength * 0.55})`
        );
        grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Tap ripple ring
      if (pulseRef.current > 0.02) {
        const rippleR = baseRadius + (1 - pulseRef.current) * 34;
        ctx.beginPath();
        ctx.arc(cx, cy, rippleR, 0, Math.PI * 2);
        ctx.strokeStyle = gold;
        ctx.globalAlpha = pulseRef.current * 0.45;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Live circular waveform petals when mic is active
      if (isListening || isCalibrating) {
        const segments = 48;
        ctx.save();
        ctx.lineCap = 'round';
        for (let i = 0; i < segments; i++) {
          const angle = (i / segments) * Math.PI * 2 - Math.PI / 2;
          const barIdx = Math.floor((i % 24));
          const mag = (bars[barIdx] ?? 0) * 0.65 + activeEnergy * 0.55;
          const barLen = 4 + Math.min(1, mag) * 26;
          const r1 = baseRadius + 13;
          const r2 = r1 + barLen;

          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
          ctx.lineTo(cx + Math.cos(angle) * r2, cy + Math.sin(angle) * r2);
          ctx.strokeStyle = isCalibrating ? gold : i % 4 === 0 ? gold : emerald;
          ctx.globalAlpha = 0.25 + Math.min(0.7, mag * 0.75);
          ctx.lineWidth = 2.4;
          ctx.stroke();
        }
        ctx.restore();
      }

      if (isListening || isCalibrating || pulseRef.current > 0.01) {
        rafId = requestAnimationFrame(draw);
      } else {
        rafId = null;
      }
    };

    draw();
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isListening, isCalibrating, lastTapAt, visualizerRef]);

  const progress = target && target > 0 ? Math.min(1, count / target) : 0;
  const isGoalReached = target !== null && count >= target;
  const svgSize = 248;
  const strokeWidth = 7;
  const radius = (svgSize - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = target ? circumference * (1 - progress) : circumference * 0.12;

  // Subtle 33-bead perimeter markers
  const beadCount = 33;

  return (
    <div className="relative flex items-center justify-center select-none">
      {/* Live Audio Visualizer Canvas */}
      <canvas
        ref={canvasRef}
        data-testid="audio-visualizer"
        aria-hidden="true"
        className="pointer-events-none absolute h-[312px] w-[312px] max-w-[86vw] max-h-[86vw]"
      />

      {/* Interactive Main Counter Button */}
      <button
        type="button"
        onClick={onIncrement}
        aria-label={`Count ${title}, currently ${count}${target ? ` of ${target}` : ''}`}
        className="group relative flex h-[248px] w-[248px] items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-gold)] active:scale-[0.975] transition-transform duration-150 cursor-pointer"
        style={{
          backgroundColor: 'var(--counter-face)',
          boxShadow: 'var(--counter-shadow)',
        }}
      >
        {/* SVG Progress Track & Beads */}
        <svg
          width={svgSize}
          height={svgSize}
          viewBox={`0 0 ${svgSize} ${svgSize}`}
          className="pointer-events-none absolute inset-0 -rotate-90"
          aria-hidden="true"
        >
          {/* Base track */}
          <circle
            cx={svgSize / 2}
            cy={svgSize / 2}
            r={radius}
            fill="none"
            stroke="var(--ring-track)"
            strokeWidth={strokeWidth}
          />

          {/* Subtle bead tick dots inside ring */}
          {Array.from({ length: beadCount }).map((_, idx) => {
            const angle = (idx / beadCount) * Math.PI * 2;
            const dotR = radius - 14;
            const dx = svgSize / 2 + Math.cos(angle) * dotR;
            const dy = svgSize / 2 + Math.sin(angle) * dotR;
            const activeBead = target ? idx / beadCount < progress : idx < count % beadCount;
            return (
              <circle
                key={idx}
                cx={dx}
                cy={dy}
                r={idx % 11 === 0 ? 2.2 : 1.35}
                fill={activeBead ? 'var(--accent-gold)' : 'var(--border-strong)'}
                opacity={activeBead ? 0.95 : 0.45}
              />
            );
          })}

          {/* Progress stroke */}
          <circle
            cx={svgSize / 2}
            cy={svgSize / 2}
            r={radius}
            fill="none"
            stroke={isGoalReached ? 'var(--accent-gold)' : 'var(--ring-fill)'}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={target ? dashOffset : circumference}
            className="transition-[stroke-dashoffset,stroke] duration-200 ease-out"
          />
        </svg>

        {/* Center Numerical Readout */}
        <div className="relative z-10 flex flex-col items-center justify-center px-6 text-center">
          <span
            data-testid="counter-value"
            className="font-mono-num text-[64px] leading-none font-semibold tracking-tight text-[var(--text-primary)]"
          >
            {count}
          </span>
          <span className="mt-2 text-sm font-medium text-[var(--text-muted)] font-mono-num">
            {target ? `of ${target}` : 'Open target'}
          </span>
          <span className="mt-3 text-xs text-[var(--text-muted)] opacity-80 group-hover:opacity-100 transition-opacity">
            {isCalibrating
              ? 'Calibrating voice...'
              : isListening
              ? 'Listening · Tap anytime'
              : 'Tap to count'}
          </span>
        </div>
      </button>
    </div>
  );
};
