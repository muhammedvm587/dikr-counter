import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { DhikrItem } from '../types';

interface SilentDimOverlayProps {
  isOpen: boolean;
  dhikr: DhikrItem;
  onIncrement: () => void;
  onClose: () => void;
}

export const SilentDimOverlay: React.FC<SilentDimOverlayProps> = ({
  isOpen,
  dhikr,
  onIncrement,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black text-neutral-400 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Silent dimmed touch counter"
    >
      {/* Top discreet exit control */}
      <div className="flex items-center justify-between px-5 pt-4 pb-2 pt-safe">
        <span className="text-xs text-neutral-600">Silent Screen · Tap anywhere to count</span>
        <button
          type="button"
          onClick={onClose}
          className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-neutral-800 px-3.5 py-2 text-xs font-medium text-neutral-300 hover:bg-neutral-900 cursor-pointer"
        >
          <X className="h-4 w-4" />
          Exit Silent Screen
        </button>
      </div>

      {/* Full-screen dimmed touch zone */}
      <button
        type="button"
        onClick={onIncrement}
        aria-label={`Silent tap count for ${dhikr.title}, currently ${dhikr.count}`}
        className="flex flex-1 flex-col items-center justify-center px-6 text-center focus:outline-none active:bg-neutral-950 transition-colors cursor-pointer"
      >
        {dhikr.arabic && (
          <p className="font-arabic py-1 text-3xl leading-[1.8] text-neutral-500 line-clamp-2" dir="rtl">
            {dhikr.arabic}
          </p>
        )}
        <p className="mt-2 text-sm text-neutral-600">{dhikr.title}</p>
        <span className="mt-8 font-mono-num text-7xl font-medium text-neutral-300">
          {dhikr.count.toLocaleString()}
        </span>
        <span className="mt-3 font-mono-num text-sm text-neutral-600">
          {dhikr.target ? `of ${dhikr.target.toLocaleString()}` : 'Open target'}
        </span>
      </button>
    </div>
  );
};
