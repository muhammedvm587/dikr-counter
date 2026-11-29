import React from 'react';
import { SkipBack, SkipForward, Square, Volume2 } from 'lucide-react';
import { RecitationPlayerHandle } from '../hooks/useRecitationPlayer';

interface RecitationMiniBarProps {
  player: RecitationPlayerHandle;
}

const SPEED_OPTIONS = [0.75, 0.95, 1.2];

export const RecitationMiniBar: React.FC<RecitationMiniBarProps> = ({ player }) => {
  if (!player.isPlaying || !player.activeTrack) return null;

  const isPlaylist = player.totalTracks > 1;
  const currentSpeedIdx = SPEED_OPTIONS.findIndex((s) => Math.abs(s - player.rate) < 0.08);
  const nextSpeed = SPEED_OPTIONS[(currentSpeedIdx + 1) % SPEED_OPTIONS.length];

  return (
    <div
      role="region"
      aria-label="Audio recitation player"
      className="shrink-0 border-t border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 sm:px-6"
    >
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald-text)]">
            <Volume2 className="h-4 w-4 animate-pulse" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
              {player.activeTrack.label}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              {player.audioSource === 'qari'
                ? player.activeTrack.reciterName || 'Sheikh Mishary Rashid Alafasy'
                : 'Voice Recitation'}
              {isPlaylist
                ? ` · ${player.currentIndex + 1} of ${player.totalTracks}`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => player.setRate(nextSpeed)}
            aria-label={`Change playback speed, currently ${player.rate}x`}
            className="flex h-9 min-w-[40px] items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] px-2 font-mono-num text-[11px] font-semibold text-[var(--text-primary)] cursor-pointer"
          >
            {player.rate === 0.95 ? '1x' : `${player.rate}x`}
          </button>

          {isPlaylist && (
            <>
              <button
                type="button"
                onClick={player.prev}
                disabled={player.currentIndex <= 0}
                aria-label="Previous recitation item"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-35 cursor-pointer"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={player.next}
                aria-label="Next recitation item"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={player.stop}
            aria-label="Stop recitation"
            className="flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--accent-gold)' }}
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            <span>Stop</span>
          </button>
        </div>
      </div>
    </div>
  );
};
