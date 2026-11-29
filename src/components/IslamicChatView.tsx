import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  Zap,
} from 'lucide-react';
import {
  IslamicAssistantHandle,
  IslamicChatMessage,
  PersonalAssistantContext,
} from '../hooks/useIslamicAssistant';
import { RecitationPlayerHandle } from '../hooks/useRecitationPlayer';

export type { IslamicChatMessage };

interface StarterPrompt {
  label: string;
  arabic: string;
  prompt: string;
}

const GENERAL_STARTER_PROMPTS: StarterPrompt[] = [
  {
    label: 'Dua for Peace of Heart',
    arabic: 'دعاء للطمأنينة',
    prompt: 'Share a short authentic Prophetic Dua for peace of heart and relief from anxiety.',
  },
  {
    label: 'Ayat al-Kursi Virtue',
    arabic: 'آية الكرسي',
    prompt: 'Explain the virtue and key lessons of Ayat al-Kursi (Surah Al-Baqarah 2:255).',
  },
  {
    label: 'Morning & Evening Adhkar',
    arabic: 'أذكار الصباح والمساء',
    prompt: 'What are the essential morning and evening Adhkar from the Sunnah?',
  },
  {
    label: 'Istikhara Prayer Guide',
    arabic: 'صلاة الاستخارة',
    prompt: 'How do I perform Salat al-Istikhara and what is its Dua?',
  },
  {
    label: 'Surah Al-Ikhlas Reflection',
    arabic: 'سورة الإخلاص',
    prompt: 'Share a concise spiritual reflection on Surah Al-Ikhlas (112).',
  },
  {
    label: 'Friday (Jumu‘ah) Sunnahs',
    arabic: 'سنن يوم الجمعة',
    prompt: 'What are the recommended Sunnahs and Dhikrs to recite on Friday (Jumu‘ah)?',
  },
];

export function getContextualStarterPrompts(context?: PersonalAssistantContext): StarterPrompt[] {
  if (!context) return GENERAL_STARTER_PROMPTS;

  switch (context.activePage) {
    case 'counter':
    case 'dhikrs': {
      const dhikrName = context.activeDhikrTitle || 'SubhanAllah';
      return [
        {
          label: `Virtue of ${dhikrName}`,
          arabic: 'فضل الذكر',
          prompt: `What is the spiritual virtue, reward, and Sunnah context of reciting "${dhikrName}"?`,
        },
        {
          label: 'Tasbih After Salah',
          arabic: 'تسبيح بعد الصلاة',
          prompt: 'Share the authentic Sunnah Dhikrs and counts to recite right after Fard Salah.',
        },
        {
          label: 'Presence of Heart',
          arabic: 'حضور القلب',
          prompt: 'How can I maintain humility and presence of heart (khushu) during daily Dhikr?',
        },
        GENERAL_STARTER_PROMPTS[0],
      ];
    }
    case 'library':
      return [
        {
          label: 'Adab of Reciting Quran',
          arabic: 'آداب التلاوة',
          prompt: 'What are the etiquettes (Adab) and Duas before and after reciting the Holy Quran?',
        },
        {
          label: 'Ayat al-Kursi Virtue',
          arabic: 'آية الكرسي',
          prompt: 'Explain the virtue and key lessons of Ayat al-Kursi (Surah Al-Baqarah 2:255).',
        },
        {
          label: 'Surahs for Protection',
          arabic: 'المعوذات',
          prompt: 'Which Surahs and verses did the Prophet ﷺ recommend reciting daily for protection?',
        },
        GENERAL_STARTER_PROMPTS[4],
      ];
    case 'prayer-times':
      return [
        {
          label: 'Sunnah Rawatib Prayers',
          arabic: 'السنن الرواتب',
          prompt: 'List the 12 daily Sunnah Rawatib rak‘ahs linked to the five Fard prayers.',
        },
        {
          label: 'Dua After Adhan',
          arabic: 'دعاء الأذان',
          prompt: 'Share the authentic Prophetic Dua to recite after hearing the Adhan.',
        },
        {
          label: 'Duas After Salah',
          arabic: 'أذكار بعد الصلاة',
          prompt: 'What are the best authentic Duas and Adhkar to say right after finishing Salah?',
        },
        {
          label: 'Making Up Missed Salah',
          arabic: 'قضاء الصلاة',
          prompt: 'What is the general guidance for making up a missed prayer (Qada Salah)?',
        },
      ];
    case 'qibla':
      return [
        {
          label: 'Story of the Qibla',
          arabic: 'تحويل القبلة',
          prompt: 'Tell me briefly about the Quranic story of the Qibla changing toward the Kaaba in Makkah.',
        },
        {
          label: 'Traveler Prayer (Qasr)',
          arabic: 'صلاة المسافر',
          prompt: 'Summarize the general Islamic rules for shortening and combining prayers while traveling.',
        },
        {
          label: 'Dua Facing the Kaaba',
          arabic: 'دعاء عند الكعبة',
          prompt: 'Share authentic Duas and reflections connected to the Sacred House (Al-Kaaba).',
        },
        GENERAL_STARTER_PROMPTS[0],
      ];
    default:
      return GENERAL_STARTER_PROMPTS;
  }
}

function isPrimarilyArabic(line: string): boolean {
  const arabicChars = (line.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g) ?? []).length;
  const latinChars = (line.match(/[A-Za-z]/g) ?? []).length;
  return arabicChars >= 4 && arabicChars >= latinChars;
}

function hasArabic(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

function renderInlineFormatted(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-[var(--text-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={`${keyPrefix}-i-${idx}`} className="italic text-[var(--text-secondary)]">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

export const FormattedMessageText: React.FC<{ text: string }> = ({ text }) => {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyIdx: number) => {
    if (listItems.length === 0) return;
    const captured = [...listItems];
    listItems = [];
    blocks.push(
      <ul key={`list-${keyIdx}`} className="my-1.5 space-y-1.5 pl-4 list-disc marker:text-[var(--accent-gold)]">
        {captured.map((item, i) => {
          const arabic = isPrimarilyArabic(item);
          return (
            <li
              key={`li-${keyIdx}-${i}`}
              dir={arabic ? 'rtl' : undefined}
              className={
                arabic
                  ? 'py-0.5 font-arabic text-xl leading-[1.9] text-[var(--accent-emerald-text)]'
                  : 'text-sm leading-relaxed text-[var(--text-primary)]'
              }
            >
              {renderInlineFormatted(item, `li-${keyIdx}-${i}`)}
            </li>
          );
        })}
      </ul>
    );
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }

    if (/^(?:\*{3,}|-{3,}|_{3,})$/.test(line)) {
      flushList(idx);
      blocks.push(<hr key={`hr-${idx}`} className="my-1.5 border-[var(--border-hairline)]" />);
      return;
    }

    const bulletMatch = line.match(/^(?:[-*•]|\d+[.)])\s+(.+)$/);
    if (bulletMatch) {
      listItems.push(bulletMatch[1]);
      return;
    }

    flushList(idx);

    const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      blocks.push(
        <p key={`h-${idx}`} className="pt-1 text-sm font-semibold text-[var(--accent-emerald-text)]">
          {renderInlineFormatted(headingMatch[1], `h-${idx}`)}
        </p>
      );
      return;
    }

    if (isPrimarilyArabic(line)) {
      blocks.push(
        <p
          key={`ar-${idx}`}
          dir="rtl"
          className="rounded-xl bg-[var(--bg-canvas)] px-3.5 py-2 font-arabic text-right text-xl leading-[2.0] text-[var(--accent-emerald-text)]"
        >
          {line.replace(/\*\*/g, '')}
        </p>
      );
      return;
    }

    blocks.push(
      <p key={`p-${idx}`} className="text-sm leading-relaxed text-[var(--text-primary)]">
        {renderInlineFormatted(line, `p-${idx}`)}
      </p>
    );
  });

  flushList(lines.length);

  return <div className="space-y-2">{blocks}</div>;
};

interface IslamicAssistantPanelProps {
  assistant: IslamicAssistantHandle;
  player: RecitationPlayerHandle;
  context?: PersonalAssistantContext;
  compact?: boolean;
  inputId?: string;
}

export const IslamicAssistantPanel: React.FC<IslamicAssistantPanelProps> = ({
  assistant,
  player,
  context,
  compact = false,
  inputId = 'islamic-chat-input',
}) => {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const starterPrompts = useMemo(
    () => getContextualStarterPrompts(context),
    [context]
  );

  useEffect(() => {
    if (assistant.messages.length === 0) return;
    threadEndRef.current?.scrollIntoView({
      behavior: assistant.isStreaming ? 'auto' : 'smooth',
    });
  }, [assistant.messages, assistant.isStreaming]);

  const submitMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || assistant.isStreaming) return;
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    void assistant.sendPrompt(trimmed);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMessage(input);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1600);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleHearMessage = (msg: IslamicChatMessage) => {
    const trackId = `chat-${msg.id}`;
    if (player.isPlaying && player.activeTrackId === trackId) {
      player.stop();
      return;
    }
    const cleanText = msg.text.replace(/\*\*/g, '').replace(/^#{1,3}\s+/gm, '');
    const arabicPreferred =
      isPrimarilyArabic(cleanText) || (hasArabic(cleanText) && cleanText.length < 180);
    player.toggleSingle({
      id: trackId,
      label: 'Islamic Assistant Reply',
      arabicText: cleanText,
      fallbackText: cleanText,
      lang: arabicPreferred ? 'ar-SA' : 'en-US',
    });
  };

  return (
    <>
      {/* Scrollable Conversation Thread */}
      <div
        data-testid={compact ? 'islamic-drawer-thread' : 'islamic-chat-thread'}
        className="mt-3 flex-1 min-h-0 overflow-y-auto scroll-quiet pr-0.5 space-y-3.5 pb-3"
      >
        {assistant.messages.length === 0 ? (
          <div className="space-y-4 py-1">
            <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 text-center space-y-2">
              <p
                dir="rtl"
                className="py-0.5 font-arabic text-2xl leading-[1.8] text-[var(--accent-emerald-text)]"
              >
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </p>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                {context?.userName
                  ? `Assalamu Alaikum, ${context.userName}`
                  : 'Assalamu Alaikum — How can I help you today?'}
              </h2>
              <p className="mx-auto max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                Your personal Islamic companion for Quran reflections, Prophetic Duas, daily Adhkar,
                and Salah guidance. For personal legal rulings, consult a qualified local scholar.
              </p>
            </div>

            <div className={compact ? 'grid grid-cols-1 gap-2' : 'grid grid-cols-1 sm:grid-cols-2 gap-2.5'}>
              {starterPrompts.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => submitMessage(item.prompt)}
                  className="group flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 text-left hover:border-[var(--accent-emerald)] hover:bg-[var(--bg-surface-muted)] cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {item.label}
                    </span>
                    <span
                      dir="rtl"
                      className="font-arabic text-sm text-[var(--accent-emerald-text)] shrink-0"
                    >
                      {item.arabic}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-snug text-[var(--text-muted)] line-clamp-2">
                    {item.prompt}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          assistant.messages.map((msg) => {
            const isUser = msg.role === 'user';
            const isHearingThis = player.isPlaying && player.activeTrackId === `chat-${msg.id}`;
            const isEmptyStreaming = !isUser && assistant.isStreaming && msg.text.length === 0;

            return (
              <div
                key={msg.id}
                data-testid={`chat-msg-${msg.role}`}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[92%] sm:max-w-[85%] rounded-3xl px-4 py-3.5 ${
                    isUser
                      ? 'rounded-br-lg text-white'
                      : 'rounded-bl-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  }`}
                  style={
                    isUser ? { backgroundColor: 'var(--accent-emerald-btn)' } : undefined
                  }
                >
                  {!isUser && (
                    <div className="mb-1.5 flex items-center justify-between gap-3">
                      <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[var(--accent-gold)]">
                        <MessageCircle className="h-3 w-3" />
                        Islamic Assistant
                      </span>
                      {msg.text.trim().length > 0 && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleHearMessage(msg)}
                            aria-label={isHearingThis ? 'Stop reading reply' : 'Hear reply aloud'}
                            className={`flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer ${
                              isHearingThis
                                ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                                : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {isHearingThis ? (
                              <Square className="h-3 w-3 fill-current" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCopy(msg.id, msg.text)}
                            aria-label="Copy reply"
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <Check className="h-3.5 w-3.5 text-[var(--accent-emerald-text)]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {isUser ? (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                  ) : isEmptyStreaming ? (
                    <div className="flex items-center gap-2 py-1 text-xs text-[var(--text-muted)]">
                      <span>Reflecting on your question...</span>
                    </div>
                  ) : (
                    <FormattedMessageText text={msg.text} />
                  )}
                </div>
              </div>
            );
          })
        )}

        {assistant.errorText && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--accent-gold-soft)] px-4 py-3 text-xs text-[var(--text-primary)]"
          >
            <p className="leading-relaxed flex-1 min-w-[180px]">{assistant.errorText}</p>
            <button
              type="button"
              onClick={assistant.retryLast}
              className="flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        )}

        <div ref={threadEndRef} />
      </div>

      {/* Bottom Sticky Message Composer */}
      <form
        onSubmit={handleSubmit}
        className="mt-2 flex items-end gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 shrink-0 focus-within:border-[var(--accent-emerald)]"
      >
        <label htmlFor={inputId} className="sr-only">
          Ask your personal Islamic assistant
        </label>
        <textarea
          ref={textareaRef}
          id={inputId}
          rows={1}
          maxLength={2000}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submitMessage(input);
            }
          }}
          placeholder="Ask about Quran, Duas, or Islam..."
          className="min-h-[42px] max-h-[120px] flex-1 resize-none bg-transparent px-2.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />

        {assistant.isStreaming ? (
          <button
            type="button"
            onClick={assistant.stopStreaming}
            aria-label="Stop response"
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl text-white cursor-pointer"
            style={{ backgroundColor: 'var(--accent-gold)' }}
          >
            <Square className="h-4 w-4 fill-current" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label="Send message"
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl text-white disabled:opacity-40 cursor-pointer"
            style={{ backgroundColor: 'var(--accent-emerald-btn)' }}
          >
            <Send className="h-4 w-4" />
          </button>
        )}
      </form>
    </>
  );
};

interface IslamicChatViewProps {
  assistant: IslamicAssistantHandle;
  player: RecitationPlayerHandle;
  context?: PersonalAssistantContext;
}

export const IslamicChatView: React.FC<IslamicChatViewProps> = ({
  assistant,
  player,
  context,
}) => {
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0 px-4 pt-4 pb-3 lg:px-8 lg:py-6">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-hairline)] pb-3.5 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] truncate">
                Islamic Guide
              </h1>
              <span
                dir="rtl"
                className="font-arabic text-lg text-[var(--accent-emerald-text)] hidden sm:inline"
              >
                مساعد إسلامي
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Personal Islamic assistant · Quran, Sunnah, Duas, Adhkar &amp; Salah
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Standard vs Fast Mode */}
            <div
              role="radiogroup"
              aria-label="Response speed mode"
              className="flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] p-0.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={assistant.mode === 'standard'}
                onClick={() => assistant.setMode('standard')}
                className={`flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  assistant.mode === 'standard'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-emerald-text)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Guide
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={assistant.mode === 'fast'}
                onClick={() => assistant.setMode('fast')}
                className={`flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  assistant.mode === 'fast'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-emerald-text)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Zap className="h-3.5 w-3.5" />
                Fast
              </button>
            </div>

            {assistant.messages.length > 0 && (
              <button
                type="button"
                onClick={assistant.clearChat}
                aria-label="Clear chat history"
                className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-red-500/10 hover:text-red-500 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">New Chat</span>
              </button>
            )}
          </div>
        </div>

        <IslamicAssistantPanel
          assistant={assistant}
          player={player}
          context={context}
          inputId="islamic-chat-full-input"
        />
      </div>
    </div>
  );
};
