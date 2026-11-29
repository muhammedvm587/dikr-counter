import React, { useEffect } from 'react';
import { ArrowRight, Check, RotateCcw, Plus } from 'lucide-react';
import { DhikrItem } from '../types';

interface GoalCompletionSheetProps {
  isOpen: boolean;
  dhikr: DhikrItem;
  nextDhikr: DhikrItem | null;
  onContinue: () => void;
  onReset: () => void;
  onNextDhikr: () => void;
}

export const GoalCompletionSheet: React.FC<GoalCompletionSheetProps> = ({
  isOpen,
  dhikr,
  nextDhikr,
  onContinue,
  onReset,
  onNextDhikr,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onContinue();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onContinue]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-complete-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onContinue();
      }}
    >
      <div
        className="w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 pt-3 pb-7 shadow-2xl pb-safe"
      >
        {/* Drag handle affordance */}
        <div
          className="mx-auto mb-5 h-1.5 w-10 rounded-full bg-[var(--border-strong)] sm:hidden"
          aria-hidden="true"
        />

        <div className="flex flex-col items-center text-center">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-full"
            style={{ backgroundColor: 'var(--accent-gold-soft)', color: 'var(--accent-gold)' }}
          >
            <Check className="h-6 w-6" strokeWidth={2.5} />
          </div>

          <h2
            id="goal-complete-title"
            className="mt-4 font-display text-2xl font-bold text-[var(--text-primary)]"
          >
            Target Completed
          </h2>

          {dhikr.arabic && (
            <p className="mt-1 font-arabic text-2xl text-[var(--accent-emerald-text)]" dir="rtl">
              {dhikr.arabic}
            </p>
          )}

          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {dhikr.title} · <span className="font-mono-num">{dhikr.count}</span> of{' '}
            <span className="font-mono-num">{dhikr.target}</span>
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          {nextDhikr && (
            <button
              type="button"
              onClick={onNextDhikr}
              className="flex min-h-[48px] w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--accent-emerald-btn)' }}
            >
              <span className="truncate">Next Dhikr: {nextDhikr.title}</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
          )}

          <button
            type="button"
            onClick={onContinue}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Continue Counting
          </button>

          <button
            type="button"
            onClick={onReset}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Reset to 0
          </button>
        </div>
      </div>
    </div>
  );
};
