import type { IncomingMessage, ServerResponse } from 'node:http';

export interface ApiRequest extends IncomingMessage {
  query?: Record<string, unknown>;
}

export interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (body: unknown) => unknown;
}

function sendJson(res: ApiResponse, statusCode: number, payload: unknown) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(statusCode);
    res.json(payload);
    return;
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function getQueryParam(req: ApiRequest, key: string): string {
  if (req.query && key in req.query) {
    const val = req.query[key];
    return Array.isArray(val) ? String(val[0] ?? '') : String(val ?? '');
  }
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    return url.searchParams.get(key) ?? '';
  } catch {
    return '';
  }
}

// In-memory short-lived cache for Prayer Times API responses (max 200 entries, 30 min TTL)
const prayerCache = new Map<string, { payload: unknown; expiresAt: number }>();

export async function handlePrayerTimesRequest(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed. Use GET.' });
    return;
  }

  const latNum = Number(getQueryParam(req, 'lat'));
  const lngNum = Number(getQueryParam(req, 'lng'));
  if (
    !Number.isFinite(latNum) ||
    !Number.isFinite(lngNum) ||
    latNum < -90 ||
    latNum > 90 ||
    lngNum < -180 ||
    lngNum > 180
  ) {
    sendJson(res, 400, {
      error: 'Valid latitude (-90..90) and longitude (-180..180) are required.',
    });
    return;
  }

  const rawDate = getQueryParam(req, 'date').trim();
  const dateParam = /^\d{2}-\d{2}-\d{4}$/.test(rawDate)
    ? rawDate
    : (() => {
        const d = new Date();
        return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
      })();

  const rawMethod = Number(getQueryParam(req, 'method'));
  const isSamasthaKerala = rawMethod === 101;
  const method = isSamasthaKerala
    ? 101
    : Number.isInteger(rawMethod) && rawMethod >= 0 && rawMethod <= 23
    ? rawMethod
    : 3;

  const rawSchool = Number(getQueryParam(req, 'school'));
  const school = isSamasthaKerala ? 0 : rawSchool === 1 ? 1 : 0;

  const cacheKey = `${latNum.toFixed(3)}:${lngNum.toFixed(3)}:${dateParam}:${method}:${school}`;
  const cached = prayerCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=3600');
    sendJson(res, 200, cached.payload);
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
      sendJson(res, 502, {
        error: `Prayer times service returned HTTP ${upstream.status}. Please try again.`,
      });
      return;
    }

    const json = (await upstream.json()) as {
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
      sendJson(res, 502, {
        error: 'Unexpected prayer times response from upstream service.',
      });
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
        ? "Samastha Kerala (Shafi'i · 18°/18° · Ihtiyat)"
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

    res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=3600');
    sendJson(res, 200, payload);
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    sendJson(res, isAbort ? 504 : 502, {
      error: isAbort
        ? 'Prayer times lookup timed out. Please check your connection and try again.'
        : 'Unable to reach the prayer times service right now. Please try again shortly.',
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  return handlePrayerTimesRequest(req, res);
}
