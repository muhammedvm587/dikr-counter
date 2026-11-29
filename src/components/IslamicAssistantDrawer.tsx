import React, { useEffect } from 'react';
import {
  Maximize2,
  MessageCircle,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  IslamicAssistantHandle,
  PersonalAssistantContext,
} from '../hooks/useIslamicAssistant';
import { RecitationPlayerHandle } from '../hooks/useRecitationPlayer';
import { ActiveTab } from '../types';
import { IslamicAssistantPanel } from './IslamicChatView';

interface IslamicAssistantDrawerProps {
  isOpen: boolean;
  hideLauncher?: boolean;
  miniBarVisible?: boolean;
  activeTab: ActiveTab;
  assistant: IslamicAssistantHandle;
  player: RecitationPlayerHandle;
  context: PersonalAssistantContext;
  onOpen: () => void;
  onClose: () => void;
  onExpandFullPage: () => void;
}

const PAGE_CONTEXT_LABELS: Record<ActiveTab, string> = {
  home: 'Home',
  counter: 'Tasbih Counter',
  dhikrs: 'My Dhikrs',
  library: 'Holy Quran',
  'prayer-times': 'Prayer Times',
  qibla: 'Qibla Finder',
  chat: 'Islamic Guide',
  history: 'History & Stats',
  settings: 'Settings',
};

export const IslamicAssistantDrawer: React.FC<IslamicAssistantDrawerProps> = ({
  isOpen,
  hideLauncher = false,
  miniBarVisible = false,
  activeTab,
  assistant,
  player,
  context,
  onOpen,
  onClose,
  onExpandFullPage,
}) => {
  // Close drawer cleanly on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const showFloatingLauncher = !isOpen && !hideLauncher && activeTab !== 'chat';

  return (
    <>
      {/* Global Floating Personal Islamic Assistant Launcher (every page) */}
      {showFloatingLauncher && (
        <button
          type="button"
          onClick={onOpen}
          data-testid="floating-islamic-assistant-btn"
          aria-label="Open Personal Islamic Assistant"
          className={`fixed right-4 lg:right-6 z-30 flex min-h-[48px] items-center gap-2 rounded-2xl px-3.5 sm:px-4 text-xs font-semibold text-white shadow-lg transition-transform duration-150 hover:scale-[1.02] active:scale-[0.97] cursor-pointer whitespace-nowrap ${
            miniBarVisible
              ? 'bottom-[136px] lg:bottom-[82px]'
              : 'bottom-[78px] lg:bottom-6'
          }`}
          style={{
            backgroundColor: 'var(--accent-emerald-btn)',
            boxShadow: '0 10px 28px -8px rgba(6, 78, 59, 0.5)',
          }}
        >
          <MessageCircle className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">Islamic Assistant</span>
          <span className="sm:hidden">Ask AI</span>
        </button>
      )}

      {/* Slide-Over Drawer (Desktop right panel / Mobile bottom sheet) */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Personal Islamic Assistant"
          data-testid="islamic-assistant-drawer"
          className="fixed inset-0 z-50 flex items-end lg:items-stretch lg:justify-end"
        >
          {/* Backdrop */}
          <div
            aria-hidden="true"
            onClick={onClose}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity"
          />

          {/* Drawer Container */}
          <div className="relative z-10 flex h-[84dvh] w-full flex-col rounded-t-3xl border-t border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 pt-2.5 pb-3 shadow-2xl lg:h-full lg:w-[440px] lg:max-w-[92vw] lg:rounded-none lg:border-t-0 lg:border-l lg:px-5 lg:py-4 pb-safe">
            {/* Mobile drag handle indicator */}
            <div
              aria-hidden="true"
              className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-[var(--border-strong)] lg:hidden"
            />

            {/* Drawer Header */}
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-[var(--text-primary)] truncate">
                    Islamic Assistant
                  </h2>
                  <span
                    dir="rtl"
                    className="font-arabic text-base text-[var(--accent-emerald-text)] shrink-0"
                  >
                    مساعدك
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] truncate">
                  Personal guide · Viewing {PAGE_CONTEXT_LABELS[activeTab]}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {/* Compact Guide / Fast Switch */}
                <div
                  role="radiogroup"
                  aria-label="Assistant speed"
                  className="flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] p-0.5"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={assistant.mode === 'standard'}
                    onClick={() => assistant.setMode('standard')}
                    title="Detailed Guide mode"
                    className={`flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                      assistant.mode === 'standard'
                        ? 'bg-[var(--bg-surface)] text-[var(--accent-emerald-text)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    <Sparkles className="h-3 w-3" />
                    Guide
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={assistant.mode === 'fast'}
                    onClick={() => assistant.setMode('fast')}
                    title="Fast reply mode"
                    className={`flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                      assistant.mode === 'fast'
                        ? 'bg-[var(--bg-surface)] text-[var(--accent-emerald-text)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    <Zap className="h-3 w-3" />
                    Fast
                  </button>
                </div>

                {assistant.messages.length > 0 && (
                  <button
                    type="button"
                    onClick={assistant.clearChat}
                    aria-label="New chat"
                    title="New chat"
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={onExpandFullPage}
                  aria-label="Open full-page Islamic Guide"
                  title="Open full page"
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Islamic Assistant"
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Shared Live Conversation Thread & Composer */}
            <IslamicAssistantPanel
              assistant={assistant}
              player={player}
              context={context}
              compact
              inputId="islamic-drawer-input"
            />
          </div>
        </div>
      )}
    </>
  );
};
