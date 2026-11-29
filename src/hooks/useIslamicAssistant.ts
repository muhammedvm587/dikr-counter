import { useCallback, useEffect, useRef, useState } from 'react';
import { ActiveTab } from '../types';

export interface IslamicChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  createdAt: number;
}

export type ChatSpeedMode = 'standard' | 'fast';

export interface PersonalAssistantContext {
  activePage: ActiveTab;
  activeDhikrTitle?: string;
  activeDhikrArabic?: string;
  todayCount: number;
  streakDays: number;
  userName?: string;
}

export interface UseIslamicAssistantOptions {
  quranArabicOnly: boolean;
  context: PersonalAssistantContext;
}

export interface IslamicAssistantHandle {
  messages: IslamicChatMessage[];
  mode: ChatSpeedMode;
  isStreaming: boolean;
  errorText: string | null;
  setMode: (mode: ChatSpeedMode) => void;
  sendPrompt: (rawText: string, baseMessages?: IslamicChatMessage[]) => Promise<void>;
  stopStreaming: () => void;
  retryLast: () => void;
  clearChat: () => void;
}

const CHAT_STORAGE_KEY = 'tasbeehly_islamic_chat_v1';
const MAX_STORED_MESSAGES = 40;

function loadSavedMessages(): IslamicChatMessage[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is IslamicChatMessage =>
          Boolean(m) &&
          typeof m === 'object' &&
          typeof (m as IslamicChatMessage).id === 'string' &&
          ((m as IslamicChatMessage).role === 'user' || (m as IslamicChatMessage).role === 'model') &&
          typeof (m as IslamicChatMessage).text === 'string' &&
          (m as IslamicChatMessage).text.trim().length > 0
      )
      .slice(-MAX_STORED_MESSAGES);
  } catch {
    return [];
  }
}

function saveMessages(messages: IslamicChatMessage[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const clean = messages.filter((m) => m.text.trim().length > 0).slice(-MAX_STORED_MESSAGES);
    window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
}

export function useIslamicAssistant({
  quranArabicOnly,
  context,
}: UseIslamicAssistantOptions): IslamicAssistantHandle {
  const [messages, setMessages] = useState<IslamicChatMessage[]>(() => loadSavedMessages());
  const [mode, setMode] = useState<ChatSpeedMode>('standard');
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const contextRef = useRef(context);
  contextRef.current = context;

  useEffect(() => {
    saveMessages(messages);
  }, [messages]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  }, []);

  const sendPrompt = useCallback(
    async (rawText: string, baseMessages?: IslamicChatMessage[]) => {
      const trimmed = rawText.trim();
      if (!trimmed || isStreaming) return;

      setErrorText(null);
      const historyBefore = baseMessages ?? messagesRef.current;
      const userMsg: IslamicChatMessage = {
        id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'user',
        text: trimmed,
        createdAt: Date.now(),
      };
      const assistantId = `m-${Date.now() + 1}-${Math.random().toString(36).slice(2, 6)}`;
      const assistantPlaceholder: IslamicChatMessage = {
        id: assistantId,
        role: 'model',
        text: '',
        createdAt: Date.now() + 1,
      };

      const requestHistory = [...historyBefore, userMsg].map((m) => ({
        role: m.role,
        text: m.text,
      }));

      setMessages([...historyBefore, userMsg, assistantPlaceholder]);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch('/api/islamic-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: requestHistory,
            mode,
            arabicOnly: quranArabicOnly,
            context: contextRef.current,
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          let errMsg = `Request failed (${res.status})`;
          try {
            const errJson = (await res.json()) as { error?: string };
            if (errJson.error) errMsg = errJson.error;
          } catch {
            // fallback to default status message
          }
          throw new Error(errMsg);
        }

        const reader = res.body?.getReader();
        if (!reader) {
          throw new Error('Streaming response unavailable.');
        }

        const decoder = new TextDecoder();
        let buffer = '';
        let accumulated = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const events = buffer.split('\n\n');
          buffer = events.pop() ?? '';

          for (const evt of events) {
            const line = evt.split('\n').find((l) => l.startsWith('data: '));
            if (!line) continue;

            const payloadStr = line.slice(6).trim();
            if (!payloadStr) continue;

            let parsed: { chunk?: string; error?: string; done?: boolean };
            try {
              parsed = JSON.parse(payloadStr) as { chunk?: string; error?: string; done?: boolean };
            } catch {
              continue;
            }

            if (parsed.error) {
              throw new Error(parsed.error);
            }
            if (parsed.chunk) {
              accumulated += parsed.chunk;
              const nextText = accumulated;
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, text: nextText } : m))
              );
            }
          }
        }

        if (!accumulated.trim()) {
          throw new Error('No response was returned. Please try again.');
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') {
          setMessages((prev) => prev.filter((m) => m.id !== assistantId || m.text.trim().length > 0));
        } else {
          const msg =
            err instanceof Error
              ? err.message
              : 'Unable to reach your Islamic Assistant right now. Please try again.';
          setErrorText(msg);
          setMessages((prev) => prev.filter((m) => m.id !== assistantId || m.text.trim().length > 0));
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsStreaming(false);
      }
    },
    [isStreaming, mode, quranArabicOnly]
  );

  const retryLast = useCallback(() => {
    const curr = messagesRef.current;
    const lastUserIdx = [...curr].reverse().findIndex((m) => m.role === 'user');
    if (lastUserIdx === -1) return;
    const actualIdx = curr.length - 1 - lastUserIdx;
    const lastUserMsg = curr[actualIdx];
    const prior = curr.slice(0, actualIdx);
    void sendPrompt(lastUserMsg.text, prior);
  }, [sendPrompt]);

  const clearChat = useCallback(() => {
    stopStreaming();
    setMessages([]);
    setErrorText(null);
  }, [stopStreaming]);

  return {
    messages,
    mode,
    isStreaming,
    errorText,
    setMode,
    sendPrompt,
    stopStreaming,
    retryLast,
    clearChat,
  };
}
