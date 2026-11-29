import React, { useEffect, useRef, useState } from 'react';
import { AudioVisualizerFrame } from '../hooks/useRecognitionEngine';

interface TasbihRingProps {
  count: number;
  target: number | null;
  title: string;
  isListening: boolean;
  isAutoReciting?: boolean;
  isCalibrating: boolean;
  visualizerRef: React.MutableRefObject<AudioVisualizerFrame>;
  lastTapAt: number;
  celebrateAt: number;
  onIncrement: () => void;
}

interface SparkleParticle {
  angle: number;
  speed: number;
  size: number;
  phase: number;
  delay: number;
}

const SPARKLES: SparkleParticle[] = Array.from({ length: 16 }, (_, i) => ({
  angle: (i / 16) * Math.PI * 2 + (i % 2 === 0 ? 0.08 : -0.06),
  speed: 22 + (i % 4) * 9,
  size: i % 3 === 0 ? 6.2 : 4.2,
  phase: i * 0.9,
  delay: (i % 4) * 0.045,
}));

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  alpha: number,
  color: string
) {
  if (alpha <= 0.01 || outerR <= 0.3) return;
  const innerR = outerR * 0.32;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.fill();
  ctx.restore();
}

export const TasbihRing: React.FC<TasbihRingProps> = ({
  count,
  target,
  title,
  isListening,
  isAutoReciting = false,
  isCalibrating,
  visualizerRef,
  lastTapAt,
  celebrateAt,
  onIncrement,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pulseRef = useRef(0);
  const [isCelebrating, setIsCelebrating] = useState(false);

  // Trigger a gentle ripple on every count increment
  useEffect(() => {
    if (lastTapAt > 0) {
      pulseRef.current = 1;
    }
  }, [lastTapAt]);

  // Trigger subtle golden glow & celebratory state when a cycle target is reached
  useEffect(() => {
    if (celebrateAt <= 0) return;
    setIsCelebrating(true);
    const timer = window.setTimeout(() => setIsCelebrating(false), 1750);
    return () => window.clearTimeout(timer);
  }, [celebrateAt]);

  // Draw the smooth circular waveform, tap ripple, and golden target-completion sparkle burst
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId: number | null = null;
    const size = 344;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const baseRadius = 122;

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

      const now = Date.now();
      const celElapsed = celebrateAt > 0 ? (now - celebrateAt) / 1650 : 2;
      const celActive = celElapsed >= 0 && celElapsed < 1;

      const activeEnergy = isListening || isCalibrating ? Math.max(level, 0.04) : 0;

      // Soft radial aura ring when listening, pulsing, or celebrating
      const celGlow = celActive ? Math.sin(celElapsed * Math.PI) * 0.55 : 0;
      const glowStrength = Math.max(activeEnergy * 0.45, pulseRef.current * 0.35, celGlow);
      if (glowStrength > 0.01) {
        const outerR = baseRadius + 20 + activeEnergy * 24 + pulseRef.current * 18 + celGlow * 32;
        const grad = ctx.createRadialGradient(cx, cy, baseRadius - 8, cx, cy, outerR);
        const useGold = isCalibrating || celActive;
        grad.addColorStop(0, useGold ? 'rgba(245, 158, 11, 0.03)' : 'rgba(16, 185, 129, 0.02)');
        grad.addColorStop(
          0.55,
          useGold
            ? `rgba(245, 158, 11, ${glowStrength * 0.65})`
            : `rgba(16, 185, 129, ${glowStrength * 0.55})`
        );
        grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Tactile tap ripple ring
      if (pulseRef.current > 0.02 && !reducedMotion) {
        const rippleR = baseRadius + (1 - pulseRef.current) * 32;
        ctx.beginPath();
        ctx.arc(cx, cy, rippleR, 0, Math.PI * 2);
        ctx.strokeStyle = gold;
        ctx.globalAlpha = pulseRef.current * 0.42;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Celebratory golden pulse rings & delicate Islamic 4-point star sparkles
      if (celActive && !reducedMotion) {
        // Two staggered soft expanding golden halos
        for (let wave = 0; wave < 2; wave++) {
          const t = Math.max(0, Math.min(1, (celElapsed - wave * 0.14) / 0.86));
          if (t > 0 && t < 1) {
            const easeOut = 1 - Math.pow(1 - t, 3);
            const r = baseRadius + 4 + easeOut * (36 + wave * 14);
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.strokeStyle = gold;
            ctx.globalAlpha = (1 - t) * (wave === 0 ? 0.65 : 0.4);
            ctx.lineWidth = wave === 0 ? 2.6 : 1.5;
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }

        // Gentle golden 4-point sparkles drifting outward with soft twinkle
        for (const p of SPARKLES) {
          const localT = (celElapsed - p.delay) / (1 - p.delay);
          if (localT <= 0 || localT >= 1) continue;
          const ease = 1 - Math.pow(1 - localT, 2.4);
          const dist = baseRadius + 8 + ease * p.speed;
          const sx = cx + Math.cos(p.angle) * dist;
          const sy = cy + Math.sin(p.angle) * dist;
          const twinkle = 0.65 + 0.35 * Math.sin(localT * Math.PI * 3 + p.phase);
          const alpha = Math.sin(localT * Math.PI) * twinkle * 0.92;
          const starSize = p.size * (0.6 + 0.55 * Math.sin(localT * Math.PI));
          drawFourPointStar(ctx, sx, sy, starSize, alpha, gold);
        }
      }

      // Live circular waveform petals when mic is active
      if (isListening || isCalibrating) {
        const segments = 48;
        ctx.save();
        ctx.lineCap = 'round';
        for (let i = 0; i < segments; i++) {
          const angle = (i / segments) * Math.PI * 2 - Math.PI / 2;
          const barIdx = Math.floor(i % 24);
          const mag = (bars[barIdx] ?? 0) * 0.65 + activeEnergy * 0.55;
          const barLen = 4 + Math.min(1, mag) * 26;
          const r1 = baseRadius + 11;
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

      if (isListening || isCalibrating || pulseRef.current > 0.01 || celActive) {
        rafId = requestAnimationFrame(draw);
      } else {
        rafId = null;
      }
    };

    draw();
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isListening, isCalibrating, lastTapAt, celebrateAt, visualizerRef]);

  const progress = target && target > 0 ? Math.min(1, count / target) : 0;
  const isGoalReached = target !== null && count >= target;
  const svgSize = 248;
  const strokeWidth = 7;
  const radius = (svgSize - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = target ? circumference * (1 - progress) : circumference * 0.12;
  const beadCount = 33;

  return (
    <div
      className="relative flex items-center justify-center select-none"
      data-celebrating={isCelebrating ? 'true' : 'false'}
    >
      {/* Live Audio Visualizer & Golden Sparkle Canvas */}
      <canvas
        ref={canvasRef}
        data-testid="audio-visualizer"
        aria-hidden="true"
        className="pointer-events-none absolute h-[344px] w-[344px] max-w-[92vw] max-h-[92vw]"
      />

      {/* Interactive Main Counter Button */}
      <button
        type="button"
        onClick={onIncrement}
        aria-label={`Count ${title}, currently ${count}${target ? ` of ${target}` : ''}`}
        className={`group relative flex h-[228px] w-[228px] sm:h-[248px] sm:w-[248px] items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-gold)] active:scale-[0.975] transition-transform duration-200 cursor-pointer ${
          isCelebrating ? 'scale-[1.03]' : 'scale-100'
        }`}
        style={{
          backgroundColor: 'var(--counter-face)',
          boxShadow: isCelebrating
            ? '0 0 0 3px rgba(245, 158, 11, 0.45), 0 0 42px 6px rgba(245, 158, 11, 0.25)'
            : 'var(--counter-shadow)',
        }}
      >
        {/* SVG Progress Track & Beads */}
        <svg
          viewBox={`0 0 ${svgSize} ${svgSize}`}
          className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={svgSize / 2}
            cy={svgSize / 2}
            r={radius}
            fill="none"
            stroke="var(--ring-track)"
            strokeWidth={strokeWidth}
          />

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

          <circle
            cx={svgSize / 2}
            cy={svgSize / 2}
            r={radius}
            fill="none"
            stroke={isGoalReached || isCelebrating ? 'var(--accent-gold)' : 'var(--ring-fill)'}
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
            className={`font-mono-num leading-none font-semibold tracking-tight text-[var(--text-primary)] ${
              count >= 100000
                ? 'text-[34px]'
                : count >= 10000
                ? 'text-[40px]'
                : count >= 1000
                ? 'text-[50px]'
                : 'text-[58px] sm:text-[64px]'
            }`}
          >
            {count.toLocaleString()}
          </span>
          <span className="mt-2 text-sm font-medium text-[var(--text-muted)] font-mono-num">
            {target ? `of ${target.toLocaleString()}` : 'Open target'}
          </span>
          <span className="mt-2.5 text-xs text-[var(--text-muted)] opacity-80 group-hover:opacity-100 transition-opacity">
            {isCelebrating
              ? 'Cycle complete'
              : isCalibrating
              ? 'Calibrating voice...'
              : isAutoReciting
              ? 'Reciting · Tap anytime'
              : isListening
              ? 'Listening · Tap anytime'
              : 'Tap to count'}
          </span>
        </div>
      </button>
    </div>
  );
};
