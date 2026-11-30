import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { Content, GenerateContentResponse } from '@google/genai';

export interface ChatApiRequest extends IncomingMessage {
  body?: unknown;
}

export interface ChatApiResponse extends ServerResponse {
  status?: (code: number) => ChatApiResponse;
  json?: (body: unknown) => unknown;
}

type ChatRole = 'user' | 'model';

interface IncomingChatMessage {
  role: ChatRole;
  text: string;
}

interface AssistantContextPayload {
  activePage?: unknown;
  activeDhikrTitle?: unknown;
  activeDhikrArabic?: unknown;
  todayCount?: unknown;
  streakDays?: unknown;
  userName?: unknown;
}

interface IslamicChatRequestBody {
  messages?: unknown;
  mode?: unknown;
  arabicOnly?: unknown;
  context?: AssistantContextPayload;
}

const ISLAMIC_SYSTEM_INSTRUCTION = `You are the Tasbeehly Islamic Guide — a calm, respectful, knowledgeable Islamic companion built into the Tasbeehly app.

Your role and adab (etiquette):
- Answer questions about Islam with warmth, clarity, and humility: the Holy Quran, Tafsir reflections, authentic Hadith, Prophetic Duas and Adhkar, Salah, Wudu, fasting, Zakah, Islamic manners (Akhlaq), and Seerah.
- When quoting Quranic verses, include the Surah name and Ayah number (e.g., Surah Al-Baqarah 2:255) and provide accurate, properly vocalized Arabic text when helpful.
- When citing Hadith or Prophetic Duas, mention the source collection (e.g., Sahih al-Bukhari, Sahih Muslim, Hisn al-Muslim) whenever known, and never fabricate a verse or Hadith reference.
- Respect classical Sunni scholarship and mainstream Islamic etiquette (such as saying ﷺ after Prophet Muhammad and عليه السلام after other Prophets).
- For personal legal rulings (fatwa), complex inheritance, divorce, financial contracts, or medical matters, summarize general established principles clearly and gently encourage consulting a qualified local scholar or mufti.
- Respond in the same language the user writes in (English, Arabic, Malayalam, Urdu, etc.).
- Keep answers well-structured, concise, readable, and spiritually uplifting. Use clean short paragraphs or simple bullet points when listing steps or Adhkar.`;

function sendJson(res: ChatApiResponse, statusCode: number, payload: unknown) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(statusCode);
    res.json(payload);
    return;
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: ChatApiRequest): Promise<IslamicChatRequestBody> {
  if (req.body && typeof req.body === 'object') {
    return req.body as IslamicChatRequestBody;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as IslamicChatRequestBody;
    } catch {
      return {};
    }
  }
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > 1024 * 1024) {
      throw Object.assign(new Error('Request payload is too large.'), { statusCode: 413 });
    }
    chunks.push(buf);
  }
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as IslamicChatRequestBody;
  } catch {
    return {};
  }
}

function buildPersonalContextNote(raw: AssistantContextPayload | undefined): string {
  if (!raw || typeof raw !== 'object') return '';
  const parts: string[] = [];

  const cleanStr = (val: unknown, maxLen: number) =>
    typeof val === 'string' ? val.replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen) : '';

  const userName = cleanStr(raw.userName, 40);
  if (userName) parts.push(`User name: ${userName}`);

  const pageLabels: Record<string, string> = {
    home: 'Home dashboard',
    counter: 'Tasbih Counter',
    dhikrs: 'My Dhikrs list',
    library: 'Holy Quran reader',
    'prayer-times': 'Daily Prayer Times',
    qibla: 'Qibla Finder',
    history: 'Dhikr History & Stats',
    settings: 'App Settings',
    chat: 'Full Islamic Guide',
  };
  const pageKey = cleanStr(raw.activePage, 24);
  if (pageKey && pageLabels[pageKey]) {
    parts.push(`Current screen: ${pageLabels[pageKey]}`);
  }

  const dhikrTitle = cleanStr(raw.activeDhikrTitle, 80);
  const dhikrArabic = cleanStr(raw.activeDhikrArabic, 120);
  if (dhikrTitle) {
    parts.push(
      dhikrArabic
        ? `Active Dhikr on Tasbih: ${dhikrTitle} (${dhikrArabic})`
        : `Active Dhikr on Tasbih: ${dhikrTitle}`
    );
  }

  if (typeof raw.todayCount === 'number' && Number.isFinite(raw.todayCount) && raw.todayCount >= 0) {
    parts.push(`Today's Dhikr count: ${Math.floor(raw.todayCount)}`);
  }
  if (typeof raw.streakDays === 'number' && Number.isFinite(raw.streakDays) && raw.streakDays > 0) {
    parts.push(`Current daily streak: ${Math.floor(raw.streakDays)} days`);
  }

  if (parts.length === 0) return '';
  return `\n\nPersonal Tasbeehly session context (use subtly only when relevant to the user's question; never recite it robotically):\n- ${parts.join('\n- ')}`;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw Object.assign(
      new Error(
        'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets (or Vercel Environment Variables).'
      ),
      { statusCode: 500 }
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function validateMessages(raw: unknown): IncomingChatMessage[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw Object.assign(new Error('Please enter a message to start the conversation.'), {
      statusCode: 400,
    });
  }

  const bounded = raw.slice(-24);
  const cleaned: IncomingChatMessage[] = [];

  for (const item of bounded) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: unknown }).role;
    const text = (item as { text?: unknown }).text;
    if ((role !== 'user' && role !== 'model') || typeof text !== 'string') continue;
    const trimmed = text.trim();
    if (!trimmed) continue;
    cleaned.push({
      role,
      text: trimmed.slice(0, 4000),
    });
  }

  if (cleaned.length === 0 || cleaned[cleaned.length - 1].role !== 'user') {
    throw Object.assign(new Error('The latest message must be a non-empty user question.'), {
      statusCode: 400,
    });
  }

  return cleaned;
}

function resolveStatusCode(err: unknown): number {
  if (err && typeof err === 'object') {
    const rec = err as { status?: number; statusCode?: number; code?: number };
    if (typeof rec.statusCode === 'number' && rec.statusCode >= 400 && rec.statusCode < 600) {
      return rec.statusCode;
    }
    if (typeof rec.status === 'number' && rec.status >= 400 && rec.status < 600) {
      return rec.status;
    }
    if (typeof rec.code === 'number' && rec.code >= 400 && rec.code < 600) {
      return rec.code;
    }
  }
  return 500;
}

function formatGeminiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? 'Unknown error');
  if (/API_KEY_INVALID|PERMISSION_DENIED|API key not valid/i.test(raw)) {
    return 'Unable to connect to the Islamic Guide right now. Please verify your GEMINI_API_KEY configuration.';
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(raw)) {
    return 'The Islamic Guide is temporarily busy due to rate limits. Please wait a moment and try again.';
  }
  return raw || 'Unable to generate a response right now. Please try again.';
}

async function createStreamWithRetry(
  ai: GoogleGenAI,
  model: string,
  history: Content[],
  latestMessage: string,
  systemInstruction: string
) {
  const maxAttempts = 2;
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const chat = ai.chats.create({
        model,
        history,
        config: {
          systemInstruction,
          ...(model === 'gemini-4-hydrogen'
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
        },
      });
      return await chat.sendMessageStream({ message: latestMessage });
    } catch (err) {
      lastError = err;
      const status = resolveStatusCode(err);
      const retryable = status === 503 || status === 500 || status === 429;
      if (!retryable || attempt >= maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }

  throw lastError;
}

export async function handleIslamicChatRequest(req: ChatApiRequest, res: ChatApiResponse) {
  if (req.method && req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed. Use POST.' });
    return;
  }

  let body: IslamicChatRequestBody;
  let messages: IncomingChatMessage[];
  try {
    body = await readJsonBody(req);
    messages = validateMessages(body.messages);
  } catch (err) {
    sendJson(res, resolveStatusCode(err), { error: formatGeminiError(err) });
    return;
  }

  const mode = body.mode === 'fast' ? 'fast' : 'standard';
  const arabicOnly = Boolean(body.arabicOnly);
  const model = mode === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';

  const contextNote = buildPersonalContextNote(body.context);
  const baseInstruction = arabicOnly
    ? `${ISLAMIC_SYSTEM_INSTRUCTION}\n\nDisplay preference: When sharing Quranic verses or Arabic Duas, keep the Quranic/Dua text in pure vocalized Arabic without adding English word-by-word translations unless the user explicitly asks for a translation.`
    : ISLAMIC_SYSTEM_INSTRUCTION;
  const systemInstruction = `${baseInstruction}${contextNote}`;

  let ai: GoogleGenAI;
  try {
    ai = getGeminiClient();
  } catch (err) {
    sendJson(res, resolveStatusCode(err), { error: formatGeminiError(err) });
    return;
  }

  const priorTurns = messages.slice(0, -1);
  const latestTurn = messages[messages.length - 1];

  const history: Content[] = [];
  for (const msg of priorTurns) {
    if (history.length === 0 && msg.role !== 'user') continue;
    const prev = history[history.length - 1];
    if (prev && prev.role === msg.role) {
      prev.parts = [...(prev.parts ?? []), { text: msg.text }];
    } else {
      history.push({ role: msg.role, parts: [{ text: msg.text }] });
    }
  }
  if (history.length > 0 && history[history.length - 1].role === 'user') {
    history.pop();
  }

  let aborted = false;
  res.on('close', () => {
    if (!res.writableEnded) {
      aborted = true;
    }
  });

  try {
    const stream = await createStreamWithRetry(
      ai,
      model,
      history,
      latestTurn.text,
      systemInstruction
    );

    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let emittedText = false;
    for await (const chunk of stream) {
      if (aborted) break;
      const c = chunk as GenerateContentResponse;
      const text = c.text;
      if (text) {
        emittedText = true;
        res.write(`data: ${JSON.stringify({ chunk: text })}\n\n`);
      }
    }

    if (!aborted) {
      if (!emittedText) {
        res.write(
          `data: ${JSON.stringify({ error: 'No response was returned. Please try rephrasing your question.' })}\n\n`
        );
      } else {
        res.write(`data: ${JSON.stringify({ done: true, model })}\n\n`);
      }
      res.end();
    }
  } catch (err) {
    const message = formatGeminiError(err);
    if (res.headersSent) {
      if (!aborted) {
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        res.end();
      }
    } else {
      sendJson(res, resolveStatusCode(err), { error: message });
    }
  }
}

export default async function handler(req: ChatApiRequest, res: ChatApiResponse) {
  return handleIslamicChatRequest(req, res);
}
