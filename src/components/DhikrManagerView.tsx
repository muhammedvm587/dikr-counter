import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Pencil,
  Plus,
  Search,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { RecitationPlayerHandle } from '../hooks/useRecitationPlayer';
import { DhikrItem, TARGET_PRESETS } from '../types';
import { buildDhikrQueue } from '../utils/speechQueue';

interface DhikrManagerViewProps {
  dhikrs: DhikrItem[];
  activeDhikrId: string;
  autoOpenNewToken?: number;
  player: RecitationPlayerHandle;
  quranArabicOnly: boolean;
  onSelectDhikr: (id: string) => void;
  onCreateDhikr: (draft: Omit<DhikrItem, 'id' | 'count' | 'totalCompleted'>) => void;
  onEditDhikr: (id: string, draft: Omit<DhikrItem, 'id' | 'count' | 'totalCompleted'>) => void;
  onDeleteDhikr: (id: string) => void;
  onReorderDhikr: (fromIndex: number, toIndex: number) => void;
}

export const DhikrManagerView: React.FC<DhikrManagerViewProps> = ({
  dhikrs,
  activeDhikrId,
  autoOpenNewToken = 0,
  player,
  quranArabicOnly,
  onSelectDhikr,
  onCreateDhikr,
  onEditDhikr,
  onDeleteDhikr,
  onReorderDhikr,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const visibleDhikrs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return dhikrs.map((item, idx) => ({ item, idx }));
    return dhikrs
      .map((item, idx) => ({ item, idx }))
      .filter(
        ({ item }) =>
          item.title.toLowerCase().includes(q) ||
          item.arabic.includes(searchQuery.trim()) ||
          item.aliases.some((a) => a.toLowerCase().includes(q))
      );
  }, [dhikrs, searchQuery]);

  // Editor form state
  const [title, setTitle] = useState('');
  const [arabic, setArabic] = useState('');
  const [meaning, setMeaning] = useState('');
  const [aliasesInput, setAliasesInput] = useState('');
  const [target, setTarget] = useState<number | null>(33);
  const [customTargetInput, setCustomTargetInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const openNewEditor = () => {
    setEditingId(null);
    setTitle('');
    setArabic('');
    setMeaning('');
    setAliasesInput('');
    setTarget(33);
    setCustomTargetInput('');
    setFormError(null);
    setEditorOpen(true);
  };

  useEffect(() => {
    if (autoOpenNewToken > 0) {
      openNewEditor();
    }
  }, [autoOpenNewToken]);

  useEffect(() => {
    if (!editorOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setEditorOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editorOpen]);

  const openEditEditor = (item: DhikrItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setArabic(item.arabic);
    setMeaning(item.meaning);
    setAliasesInput(item.aliases.join(', '));
    setTarget(item.target);
    const isPreset = TARGET_PRESETS.includes(item.target);
    setCustomTargetInput(item.target && !isPreset ? String(item.target) : '');
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError('Please enter a Dhikr title.');
      return;
    }

    let resolvedTarget: number | null = target;
    if (customTargetInput.trim() !== '') {
      const parsed = Number(customTargetInput);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 1000000) {
        setFormError('Custom target must be a whole number between 1 and 1,000,000.');
        return;
      }
      resolvedTarget = parsed;
    }

    const parsedAliases = aliasesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);

    // Ensure at least the title (and Arabic text if provided) is included for Voice matching
    const cleanArabic = arabic.trim().slice(0, 300);
    const finalAliases =
      parsedAliases.length > 0
        ? parsedAliases
        : [cleanTitle.toLowerCase(), ...(cleanArabic ? [cleanArabic] : [])];

    const payload = {
      title: cleanTitle.slice(0, 120),
      arabic: cleanArabic,
      meaning: meaning.trim().slice(0, 300),
      aliases: finalAliases,
      target: resolvedTarget,
    };

    if (editingId) {
      onEditDhikr(editingId, payload);
    } else {
      onCreateDhikr(payload);
    }
    setEditorOpen(false);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0 px-4 pt-4 pb-4 lg:px-8 lg:py-6">
        {/* Header row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-hairline)]">
          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              My Dhikrs
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              {dhikrs.length} saved · Select one to recite, hear aloud, or reorder
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (player.isPlaying && player.playlistTitle === 'All Saved Dhikrs') {
                  player.stop();
                } else {
                  player.playTracks(buildDhikrQueue(dhikrs), 'All Saved Dhikrs', 0);
                }
              }}
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] whitespace-nowrap cursor-pointer"
            >
              {player.isPlaying && player.playlistTitle === 'All Saved Dhikrs' ? (
                <>
                  <Square className="h-3.5 w-3.5 text-[var(--accent-gold)] fill-current" />
                  Stop All
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4 text-[var(--accent-emerald-text)]" />
                  Hear All
                </>
              )}
            </button>

            <button
              type="button"
              onClick={openNewEditor}
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
              style={{ backgroundColor: 'var(--accent-emerald-btn)' }}
            >
              <Plus className="h-4 w-4" />
              New Dhikr
            </button>
          </div>
        </div>

        {/* Search bar for Dhikrs & Salawats */}
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Dhikrs & Salawats (e.g. Nariyyah, Latif, Swalat, Munjiyyah)..."
            aria-label="Search Dhikrs"
            className="min-h-[42px] w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-10 pr-4 text-sm text-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent-emerald)]"
          />
        </div>

        {/* Scrollable Dhikr List */}
        <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto scroll-quiet pb-4">
          {visibleDhikrs.length === 0 ? (
            <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                No matching Dhikrs found
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Try a different keyword or clear your search filter.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-4 min-h-[40px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            visibleDhikrs.map(({ item, idx }) => {
            const isActive = item.id === activeDhikrId;
            const isHearingThis = player.isPlaying && player.activeTrackId === `dhikr-${item.id}`;
            const pct = item.target ? Math.min(100, Math.round((item.count / item.target) * 100)) : 0;

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 transition-colors ${
                  isHearingThis
                    ? 'border-[var(--accent-gold)] bg-[var(--bg-surface)]'
                    : isActive
                    ? 'border-[var(--accent-emerald)] bg-[var(--bg-surface)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectDhikr(item.id)}
                    className="min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-gold)] rounded-lg"
                  >
                    <div className="flex items-baseline gap-2">
                      <span className="text-base font-semibold text-[var(--text-primary)] truncate">
                        {item.title}
                      </span>
                      {isActive && (
                        <span className="text-xs font-medium text-[var(--accent-emerald-text)] shrink-0">
                          · Active
                        </span>
                      )}
                    </div>

                    {item.arabic && (
                      <p
                        className="mt-0.5 py-0.5 font-arabic text-left text-xl leading-[1.8] text-[var(--accent-emerald-text)] line-clamp-2"
                        dir="rtl"
                      >
                        {item.arabic}
                      </p>
                    )}

                    {!quranArabicOnly && item.meaning && (
                      <p className="mt-0.5 text-xs text-[var(--text-muted)] line-clamp-1">
                        {item.meaning}
                      </p>
                    )}

                    <div className="mt-2.5 flex items-center gap-3 text-xs text-[var(--text-secondary)] font-mono-num">
                      <span>
                        {item.count} / {item.target ?? 'Unlimited'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Lifetime {item.totalCompleted.toLocaleString()}</span>
                    </div>

                    {item.target && (
                      <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-[var(--ring-track)]">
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
                  </button>

                  {/* Accessible Hear + Reorder + Edit + Delete Controls */}
                  <div className="flex items-center justify-end gap-1 pt-2 border-t border-[var(--border-hairline)] sm:border-t-0 sm:pt-0 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        player.toggleSingle({
                          id: `dhikr-${item.id}`,
                          label: item.title,
                          arabicText: item.arabic || item.title,
                          fallbackText: item.title,
                          lang: item.arabic ? 'ar-SA' : 'en-US',
                        })
                      }
                      aria-label={isHearingThis ? `Stop hearing ${item.title}` : `Hear ${item.title}`}
                      className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl cursor-pointer ${
                        isHearingThis
                          ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                          : 'text-[var(--accent-emerald-text)] hover:bg-[var(--bg-surface-muted)]'
                      }`}
                    >
                      {isHearingThis ? (
                        <Square className="h-3.5 w-3.5 fill-current" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onReorderDhikr(idx, idx - 1)}
                      disabled={idx === 0}
                      aria-label={`Move ${item.title} up`}
                      className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onReorderDhikr(idx, idx + 1)}
                      disabled={idx === dhikrs.length - 1}
                      aria-label={`Move ${item.title} down`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditEditor(item)}
                      aria-label={`Edit ${item.title}`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>

                    {dhikrs.length > 1 && (
                      confirmDeleteId === item.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteDhikr(item.id);
                              setConfirmDeleteId(null);
                            }}
                            aria-label={`Confirm delete ${item.title}`}
                            className="flex h-10 px-2.5 items-center justify-center rounded-xl bg-red-600 text-xs font-semibold text-white cursor-pointer"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            aria-label="Cancel delete"
                            className="flex h-10 w-9 items-center justify-center rounded-xl bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] cursor-pointer"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          aria-label={`Delete ${item.title}`}
                          className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            );
          })
          )}
        </div>
      </div>

      {/* Create / Edit Dhikr Bottom Sheet / Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dhikr-editor-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditorOpen(false);
          }}
        >
          <div className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-3xl sm:rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl pb-safe">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-6 py-4">
              <h2
                id="dhikr-editor-title"
                className="text-base font-semibold text-[var(--text-primary)]"
              >
                {editingId ? 'Edit Dhikr' : 'Create Custom Dhikr'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close editor"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto scroll-quiet px-6 py-5 space-y-4">
              {formError && (
                <p
                  role="alert"
                  className="rounded-xl bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:text-red-400"
                >
                  {formError}
                </p>
              )}

              <div>
                <label htmlFor="dhikr-title" className="block text-xs font-semibold text-[var(--text-primary)]">
                  Title / Transliteration *
                </label>
                <input
                  id="dhikr-title"
                  type="text"
                  maxLength={120}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="e.g. SubhanAllahi wa bihamdihi"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent-emerald)]"
                />
              </div>

              <div>
                <label htmlFor="dhikr-arabic" className="block text-xs font-semibold text-[var(--text-primary)]">
                  Arabic Text (optional)
                </label>
                <input
                  id="dhikr-arabic"
                  type="text"
                  dir="rtl"
                  maxLength={300}
                  value={arabic}
                  onChange={(e) => setArabic(e.target.value)}
                  placeholder="سُبْحَانَ اللَّهِ وَبِحَمْدِهِ"
                  className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 font-arabic text-xl text-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent-emerald)]"
                />
              </div>

              <div>
                <label htmlFor="dhikr-meaning" className="block text-xs font-semibold text-[var(--text-primary)]">
                  Meaning / Translation (optional)
                </label>
                <input
                  id="dhikr-meaning"
                  type="text"
                  maxLength={300}
                  value={meaning}
                  onChange={(e) => setMeaning(e.target.value)}
                  placeholder="Glory be to Allah and praise Him"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent-emerald)]"
                />
              </div>

              <div>
                <label htmlFor="dhikr-aliases" className="block text-xs font-semibold text-[var(--text-primary)]">
                  Spoken Trigger Keywords (comma-separated for Voice Mode)
                </label>
                <input
                  id="dhikr-aliases"
                  type="text"
                  value={aliasesInput}
                  onChange={(e) => setAliasesInput(e.target.value)}
                  placeholder="subhanallahi wa bihamdihi, subhanallah, سبحان الله وبحمده"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent-emerald)]"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-[var(--text-primary)]">
                  Target Count
                </span>
                <div className="mt-2 grid grid-cols-5 gap-1.5">
                  {TARGET_PRESETS.map((preset) => {
                    const selected = customTargetInput === '' && target === preset;
                    return (
                      <button
                        key={String(preset)}
                        type="button"
                        onClick={() => {
                          setTarget(preset);
                          setCustomTargetInput('');
                        }}
                        className={`min-h-[42px] rounded-xl border text-xs font-semibold font-mono-num transition-colors cursor-pointer ${
                          selected
                            ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald-text)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {preset === null ? 'Open' : preset}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2.5">
                  <label htmlFor="dhikr-custom-target" className="sr-only">
                    Custom target number
                  </label>
                  <input
                    id="dhikr-custom-target"
                    type="number"
                    min={1}
                    max={1000000}
                    value={customTargetInput}
                    onChange={(e) => {
                      setCustomTargetInput(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="Or enter a custom target number (e.g. 500)"
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-sm font-mono-num text-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent-emerald)]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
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
                  {editingId ? 'Save Changes' : 'Create Dhikr'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
