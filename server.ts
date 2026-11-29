import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import type { Content, GenerateContentResponse } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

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

const ISLAMIC_SYSTEM_INSTRUCTION = `You are the Tasbeehly Islamic Guide — a calm, respectful, knowledgeable Islamic companion built into the Tasbeehly app.

Your role and adab (etiquette):
- Answer questions about Islam with warmth, clarity, and humility: the Holy Quran, Tafsir reflections, authentic Hadith, Prophetic Duas and Adhkar, Salah, Wudu, fasting, Zakah, Islamic manners (Akhlaq), and Seerah.
- When quoting Quranic verses, include the Surah name and Ayah number (e.g., Surah Al-Baqarah 2:255) and provide accurate, properly vocalized Arabic text when helpful.
- When citing Hadith or Prophetic Duas, mention the source collection (e.g., Sahih al-Bukhari, Sahih Muslim, Hisn al-Muslim) whenever known, and never fabricate a verse or Hadith reference.
- Respect classical Sunni scholarship and mainstream Islamic etiquette (such as saying ﷺ after Prophet Muhammad and عليه السلام after other Prophets).
- For personal legal rulings (fatwa), complex inheritance, divorce, financial contracts, or medical matters, summarize general established principles clearly and gently encourage consulting a qualified local scholar or mufti.
- Respond in the same language the user writes in (English, Arabic, Malayalam, Urdu, etc.).
- Keep answers well-structured, concise, readable, and spiritually uplifting. Use clean short paragraphs or simple bullet points when listing steps or Adhkar.`;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw Object.assign(
      new Error('GEMINI_API_KEY is not configured. Please check your key in Settings > Secrets.'),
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
    return 'Unable to connect to the Islamic Guide right now. Please verify your Gemini API key in Settings > Secrets.';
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // In-memory short-lived cache for Prayer Times API responses (max 200 entries, 30 min TTL)
  const prayerCache = new Map<string, { payload: unknown; expiresAt: number }>();

  app.get('/api/prayer-times', async (req: Request, res: Response) => {
    const latNum = Number(req.query.lat);
    const lngNum = Number(req.query.lng);
    if (
      !Number.isFinite(latNum) ||
      !Number.isFinite(lngNum) ||
      latNum < -90 ||
      latNum > 90 ||
      lngNum < -180 ||
      lngNum > 180
    ) {
      res.status(400).json({ error: 'Valid latitude (-90..90) and longitude (-180..180) are required.' });
      return;
    }

    const rawDate = typeof req.query.date === 'string' ? req.query.date.trim() : '';
    const dateParam = /^\d{2}-\d{2}-\d{4}$/.test(rawDate)
      ? rawDate
      : (() => {
          const d = new Date();
          return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
        })();

    const rawMethod = Number(req.query.method);
    const isSamasthaKerala = rawMethod === 101;
    const method = isSamasthaKerala
      ? 101
      : Number.isInteger(rawMethod) && rawMethod >= 0 && rawMethod <= 23
      ? rawMethod
      : 3;

    const rawSchool = Number(req.query.school);
    const school = isSamasthaKerala ? 0 : rawSchool === 1 ? 1 : 0;

    const cacheKey = `${latNum.toFixed(3)}:${lngNum.toFixed(3)}:${dateParam}:${method}:${school}`;
    const cached = prayerCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    const upstreamUrl = new URL(`https://api.aladhan.com/v1/timings/${dateParam}`);
    upstreamUrl.searchParams.set('latitude', latNum.toFixed(5));
    upstreamUrl.searchParams.set('longitude', lngNum.toFixed(5));
    // Samastha Kerala: 18° Fajr & 18° Isha (Aladhan method 1), Shafi'i Asr (school 0),
    // with traditional Kerala Ihtiyat precaution offsets (Fajr +2m, Dhuhr +2m, Asr +1m, Maghrib +2m, Isha +2m)
    upstreamUrl.searchParams.set('method', String(isSamasthaKerala ? 1 : method));
    upstreamUrl.searchParams.set('school', String(school));
    if (isSamasthaKerala) {
      upstreamUrl.searchParams.set('tune', '0,2,0,2,1,2,0,2,0');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    try {
      const upstream = await fetch(upstreamUrl.toString(), {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Tasbeehly/1.0',
        },
        signal: controller.signal,
      });

      if (!upstream.ok) {
        res.status(502).json({
          error: `Prayer times service returned HTTP ${upstream.status}. Please try again.`,
        });
        return;
      }

      const json = (await upstream.json()) as {
        code?: number;
        status?: string;
        data?: {
          timings?: Record<string, string>;
          date?: {
            readable?: string;
            gregorian?: { date?: string };
            hijri?: {
              day?: string;
              year?: string;
              month?: { en?: string; ar?: string };
              weekday?: { ar?: string; en?: string };
            };
          };
          meta?: {
            timezone?: string;
            latitude?: number;
            longitude?: number;
            method?: { id?: number; name?: string };
          };
        };
      };

      const data = json?.data;
      const timings = data?.timings;
      if (!data || !timings || !timings.Fajr || !timings.Maghrib) {
        res.status(502).json({ error: 'Unexpected prayer times response from upstream service.' });
        return;
      }

      const clean = (val?: string) => {
        const m = String(val || '').match(/(\d{1,2}):(\d{2})/);
        return m ? `${m[1].padStart(2, '0')}:${m[2].padStart(2, '0')}` : '--:--';
      };

      const hijri = data.date?.hijri;
      const hijriDate = hijri
        ? `${hijri.day ?? ''} ${hijri.month?.en ?? ''} ${hijri.year ?? ''}`.trim()
        : '';
      const hijriArabic = hijri
        ? `${hijri.day ?? ''} ${hijri.month?.ar ?? ''} ${hijri.year ?? ''}`.trim()
        : '';

      const payload = {
        timings: {
          Fajr: clean(timings.Fajr),
          Sunrise: clean(timings.Sunrise),
          Dhuhr: clean(timings.Dhuhr),
          Asr: clean(timings.Asr),
          Maghrib: clean(timings.Maghrib),
          Isha: clean(timings.Isha),
          Imsak: timings.Imsak ? clean(timings.Imsak) : undefined,
          Midnight: timings.Midnight ? clean(timings.Midnight) : undefined,
        },
        gregorianDate: data.date?.gregorian?.date || dateParam,
        gregorianReadable: data.date?.readable || dateParam,
        hijriDate,
        hijriArabic,
        hijriWeekdayAr: hijri?.weekday?.ar || '',
        timezone: data.meta?.timezone || '',
        methodName: isSamasthaKerala
          ? 'Samastha Kerala (Shafi\'i · 18°/18° · Ihtiyat)'
          : data.meta?.method?.name || '',
        methodId: isSamasthaKerala ? 101 : data.meta?.method?.id ?? method,
        school,
        latitude: data.meta?.latitude ?? latNum,
        longitude: data.meta?.longitude ?? lngNum,
        fetchedAt: Date.now(),
      };

      if (prayerCache.size >= 200) {
        const oldestKey = prayerCache.keys().next().value;
        if (oldestKey) prayerCache.delete(oldestKey);
      }
      prayerCache.set(cacheKey, {
        payload,
        expiresAt: Date.now() + 30 * 60 * 1000,
      });

      res.json(payload);
    } catch (err) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      res.status(isAbort ? 504 : 502).json({
        error: isAbort
          ? 'Prayer times lookup timed out. Please check your connection and try again.'
          : 'Unable to reach the prayer times service right now. Please try again shortly.',
      });
    } finally {
      clearTimeout(timeoutId);
    }
  });

  app.post('/api/islamic-chat', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as IslamicChatRequestBody;

    let messages: IncomingChatMessage[];
    try {
      messages = validateMessages(body.messages);
    } catch (err) {
      const status = resolveStatusCode(err);
      res.status(status).json({ error: formatGeminiError(err) });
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
      res.status(resolveStatusCode(err)).json({ error: formatGeminiError(err) });
      return;
    }

    const priorTurns = messages.slice(0, -1);
    const latestTurn = messages[messages.length - 1];

    // Ensure history alternates starting with a user turn as expected by Gemini chat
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
        res.status(resolveStatusCode(err)).json({ error: message });
      }
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tasbeehly server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Tasbeehly server:', err);
  process.exit(1);
});
