import React, { useEffect, useState } from 'react';
import { Check, Target, X } from 'lucide-react';
import { DhikrItem, TARGET_PRESETS } from '../types';

interface TargetPickerSheetProps {
  isOpen: boolean;
  dhikr: DhikrItem;
  onSaveTarget: (target: number | null) => void;
  onClose: () => void;
}

export const TargetPickerSheet: React.FC<TargetPickerSheetProps> = ({
  isOpen,
  dhikr,
  onSaveTarget,
  onClose,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<number | null>(dhikr.target);
  const [customInput, setCustomInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedPreset(dhikr.target);
    const isPreset = TARGET_PRESETS.includes(dhikr.target);
    setCustomInput(dhikr.target && !isPreset ? String(dhikr.target) : '');
    setError(null);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, dhikr.id, dhikr.target, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customInput.trim() !== '') {
      const parsed = Number(customInput);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 1000000) {
        setError('Enter a whole number between 1 and 1,000,000.');
        return;
      }
      onSaveTarget(parsed);
      onClose();
      return;
    }
    onSaveTarget(selectedPreset);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="target-picker-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 pt-3 pb-6 shadow-2xl pb-safe">
        <div
          className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-[var(--border-strong)] sm:hidden"
          aria-hidden="true"
        />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-[var(--accent-gold)]" />
            <h2 id="target-picker-title" className="text-base font-semibold text-[var(--text-primary)]">
              Set Target for {dhikr.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close target picker"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <p role="alert" className="rounded-xl bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <div className="grid grid-cols-5 gap-1.5">
            {TARGET_PRESETS.map((preset) => {
              const active = customInput === '' && selectedPreset === preset;
              return (
                <button
                  key={String(preset)}
                  type="button"
                  onClick={() => {
                    setSelectedPreset(preset);
                    setCustomInput('');
                    setError(null);
                  }}
                  className={`min-h-[44px] rounded-xl border text-xs font-semibold font-mono-num cursor-pointer ${
                    active
                      ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald-text)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {preset === null ? 'Open' : preset}
                </button>
              );
            })}
          </div>

          <div>
            <label
              htmlFor="quick-custom-target"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Custom target count
            </label>
            <input
              id="quick-custom-target"
              type="number"
              min={1}
              max={1000000}
              value={customInput}
              onChange={(e) => {
                setCustomInput(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. 7, 40, 313, 500"
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-sm font-mono-num text-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent-emerald)]"
            />
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] text-sm font-medium text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-xl text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--accent-emerald-btn)' }}
            >
              <Check className="h-4 w-4" />
              Save Target
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
