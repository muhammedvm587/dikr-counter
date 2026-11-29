import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  LocateFixed,
  MapPin,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AsrSchool,
  buildPrayerCacheKey,
  computePrayerProgress,
  formatCountdown,
  formatPrayerTime,
  getSecondsSinceMidnightInZone,
  isSameLocalDay,
  loadCachedPrayerTimes,
  loadPrayerSettings,
  PRAYER_CALCULATION_METHODS,
  PRAYER_ROWS,
  PrayerSettings,
  PrayerTimesData,
  SAMASTHA_KERALA_METHOD_ID,
  saveCachedPrayerTimes,
  savePrayerSettings,
  TimeFormat,
  toAladhanDateParam,
} from '../utils/prayerTimes';
import { findNearestCityLabel, GeoCoords, PRESET_CITIES } from '../utils/qibla';

const LOCATION_STORAGE_KEY = 'sakinah_qibla_location_v1';
const LOCATION_SERVICE_KEY = 'tasbeehly_location_service_v1';

interface SavedLocation extends GeoCoords {
  label: string;
  source?: 'gps' | 'manual';
  accuracyMeters?: number;
}

type GpsStatus = 'idle' | 'locating' | 'live' | 'denied' | 'unavailable' | 'error' | 'manual';

interface PrayerTimesViewProps {
  onOpenQibla?: () => void;
}

function loadSavedLocation(): SavedLocation {
  const defaultCity = PRESET_CITIES.find((c) => c.name === 'Kochi') ?? PRESET_CITIES[0];
  const fallback: SavedLocation = {
    lat: defaultCity.lat,
    lng: defaultCity.lng,
    label: `${defaultCity.name}, ${defaultCity.country}`,
    source: 'manual',
  };
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(LOCATION_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SavedLocation>;
    if (typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
      return {
        lat: parsed.lat,
        lng: parsed.lng,
        label: String(parsed.label || findNearestCityLabel(parsed.lat, parsed.lng)),
        source: parsed.source === 'gps' ? 'gps' : 'manual',
        accuracyMeters: typeof parsed.accuracyMeters === 'number' ? parsed.accuracyMeters : undefined,
      };
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function loadLocationServiceEnabled(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return true;
  try {
    const raw = window.localStorage.getItem(LOCATION_SERVICE_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export const PrayerTimesView: React.FC<PrayerTimesViewProps> = ({ onOpenQibla }) => {
  const [location, setLocation] = useState<SavedLocation>(() => loadSavedLocation());
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>(() =>
    loadLocationServiceEnabled() ? 'locating' : 'manual'
  );
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [settings, setSettings] = useState<PrayerSettings>(() => loadPrayerSettings());
  const [prayerData, setPrayerData] = useState<PrayerTimesData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState<Date>(() => new Date());

  const abortRef = useRef<AbortController | null>(null);

  // Live 1-second clock tick for accurate next-prayer countdown
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowTick(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Persist shared location so Qibla and Prayer Times stay aligned
  useEffect(() => {
    try {
      window.localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(location));
    } catch {
      // ignore storage errors
    }
  }, [location]);

  // Persist prayer settings
  useEffect(() => {
    savePrayerSettings(settings);
  }, [settings]);

  const requestCurrentGps = useCallback(() => {
    setGpsError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('unavailable');
      setGpsError('GPS is not supported by this browser. Choose a city below to load Salah times.');
      return;
    }

    setGpsStatus('locating');
    try {
      window.localStorage.setItem(LOCATION_SERVICE_KEY, 'true');
    } catch {
      // ignore
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        const accuracyMeters =
          typeof pos.coords.accuracy === 'number' && Number.isFinite(pos.coords.accuracy)
            ? Math.round(pos.coords.accuracy)
            : undefined;

        setGpsStatus('live');
        setGpsError(null);
        setLocation({
          lat,
          lng,
          label: findNearestCityLabel(lat, lng),
          source: 'gps',
          accuracyMeters,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGpsStatus('denied');
          setGpsError(
            'Location access was denied. Allow GPS permission in your browser or choose a city below.'
          );
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setGpsStatus('error');
          setGpsError('GPS signal is unavailable right now. Showing your last saved location.');
        } else {
          setGpsStatus('error');
          setGpsError('GPS request timed out. Tap Use Current GPS to retry or pick a city below.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  }, []);

  // Fetch user's current GPS on mount when Location Service is enabled
  useEffect(() => {
    if (loadLocationServiceEnabled()) {
      requestCurrentGps();
    }
  }, [requestCurrentGps]);

  const dateParam = useMemo(() => toAladhanDateParam(selectedDate), [selectedDate]);
  const viewingToday = useMemo(() => isSameLocalDay(selectedDate, nowTick), [selectedDate, nowTick]);

  const fetchTimings = useCallback(
    async (forceNetwork = false) => {
      const cacheKey = buildPrayerCacheKey(
        location.lat,
        location.lng,
        dateParam,
        settings.methodId,
        settings.school
      );

      const cached = !forceNetwork ? loadCachedPrayerTimes(cacheKey) : null;
      if (cached) {
        setPrayerData(cached);
        setFetchError(null);
        setIsLoading(false);
      } else {
        setIsLoading(true);
        setFetchError(null);
      }

      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const params = new URLSearchParams({
          lat: location.lat.toFixed(4),
          lng: location.lng.toFixed(4),
          date: dateParam,
          method: String(settings.methodId),
          school: String(settings.school),
        });

        const response = await fetch(`/api/prayer-times?${params.toString()}`, {
          signal: controller.signal,
        });
        const payload = (await response.json()) as PrayerTimesData & { error?: string };

        if (!response.ok || payload.error || !payload.timings) {
          throw new Error(payload.error || 'Could not load prayer times for this location.');
        }

        saveCachedPrayerTimes(cacheKey, payload);
        setPrayerData(payload);
        setFetchError(null);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to fetch daily prayer times. Please check your connection.';
        if (!cached) {
          setFetchError(msg);
        }
      } finally {
        if (abortRef.current === controller) {
          setIsLoading(false);
        }
      }
    },
    [location.lat, location.lng, dateParam, settings.methodId, settings.school]
  );

  useEffect(() => {
    fetchTimings(false);
    return () => {
      abortRef.current?.abort();
    };
  }, [fetchTimings]);

  const progress = useMemo(() => {
    if (!prayerData || !viewingToday) return null;
    const nowSeconds = getSecondsSinceMidnightInZone(nowTick, prayerData.timezone || undefined);
    return computePrayerProgress(prayerData.timings, nowSeconds);
  }, [prayerData, viewingToday, nowTick]);

  const nextPrayerMeta = useMemo(() => {
    if (!progress) return null;
    return PRAYER_ROWS.find((r) => r.id === progress.nextPrayerId) ?? PRAYER_ROWS[0];
  }, [progress]);

  const currentPeriodMeta = useMemo(() => {
    if (!progress) return null;
    return PRAYER_ROWS.find((r) => r.id === progress.currentPeriodId) ?? null;
  }, [progress]);

  const shiftDate = (days: number) => {
    setSelectedDate((prev) => {
      const next = new Date(prev);
      next.setDate(next.getDate() + days);
      return next;
    });
  };

  const isSamasthaActive = settings.methodId === SAMASTHA_KERALA_METHOD_ID;

  const handleMethodChange = (methodId: number) => {
    setSettings((prev) => ({
      ...prev,
      methodId,
      school: methodId === SAMASTHA_KERALA_METHOD_ID ? 0 : prev.school,
    }));
  };

  const handleActivateSamasthaKerala = () => {
    setSettings((prev) => ({
      ...prev,
      methodId: SAMASTHA_KERALA_METHOD_ID,
      school: 0,
    }));
  };

  const handleSchoolChange = (school: AsrSchool) => {
    setSettings((prev) => ({
      ...prev,
      school,
      methodId: school === 1 && prev.methodId === SAMASTHA_KERALA_METHOD_ID ? 1 : prev.methodId,
    }));
  };

  const handleTimeFormatChange = (timeFormat: TimeFormat) => {
    setSettings((prev) => ({ ...prev, timeFormat }));
  };

  const handleCitySelect = (cityName: string) => {
    const found = PRESET_CITIES.find((c) => c.name === cityName);
    if (!found) return;
    setGpsStatus('manual');
    setGpsError(null);
    try {
      window.localStorage.setItem(LOCATION_SERVICE_KEY, 'false');
    } catch {
      // ignore
    }
    setLocation({
      lat: found.lat,
      lng: found.lng,
      label: `${found.name}, ${found.country}`,
      source: 'manual',
    });
  };

  const selectedCityName = useMemo(() => {
    if (location.source !== 'manual') return '';
    return (
      PRESET_CITIES.find(
        (c) => Math.abs(c.lat - location.lat) < 0.01 && Math.abs(c.lng - location.lng) < 0.01
      )?.name ?? ''
    );
  }, [location]);

  const formattedGregorianLabel = useMemo(() => {
    return selectedDate.toLocaleDateString(undefined, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }, [selectedDate]);

  const gpsStatusText =
    gpsStatus === 'live'
      ? location.accuracyMeters
        ? `Live GPS · ±${location.accuracyMeters} m`
        : 'Live GPS'
      : gpsStatus === 'locating'
      ? 'Locating GPS...'
      : gpsStatus === 'denied'
      ? 'GPS Permission Denied'
      : gpsStatus === 'unavailable'
      ? 'GPS Unavailable'
      : gpsStatus === 'error'
      ? 'GPS Signal Weak'
      : 'Manual City';

  const activeMethodOption = useMemo(
    () =>
      PRAYER_CALCULATION_METHODS.find((m) => m.id === settings.methodId) ??
      PRAYER_CALCULATION_METHODS[0],
    [settings.methodId]
  );

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col min-h-0 overflow-y-auto scroll-quiet px-4 pt-4 pb-6 lg:px-8 lg:py-6 space-y-5">
        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight">
              Prayer Times
            </h1>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              <span data-testid="prayer-location-label">{location.label}</span>
              {prayerData?.timezone ? ` · ${prayerData.timezone}` : ''}
              {` · ${gpsStatusText}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleActivateSamasthaKerala}
              aria-pressed={isSamasthaActive}
              data-testid="samastha-kerala-btn"
              className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isSamasthaActive
                  ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald-text)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
              }`}
            >
              <span>Samastha Kerala</span>
            </button>

            <button
              type="button"
              onClick={requestCurrentGps}
              disabled={gpsStatus === 'locating'}
              data-testid="prayer-gps-btn"
              className="flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
              style={{ backgroundColor: 'var(--accent-emerald-btn)' }}
            >
              <LocateFixed className={`h-4 w-4 ${gpsStatus === 'locating' ? 'animate-spin' : ''}`} />
              {gpsStatus === 'locating' ? 'Locating GPS...' : 'Use Current GPS'}
            </button>
          </div>
        </div>

        {/* GPS Error Notice */}
        {gpsError && (
          <p
            role="status"
            className="rounded-2xl border border-[var(--border-strong)] bg-[var(--accent-gold-soft)] px-4 py-2.5 text-xs text-[var(--text-primary)]"
          >
            {gpsError}
          </p>
        )}

        {/* API Fetch Error Notice */}
        {fetchError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--accent-gold-soft)] px-4 py-3 text-xs text-[var(--text-primary)]"
          >
            <span>{fetchError}</span>
            <button
              type="button"
              onClick={() => fetchTimings(true)}
              className="flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-strong)] whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* Focal Anchor: Next Salah Countdown Hero (visible when viewing today and data is loaded) */}
        {viewingToday && prayerData && progress && nextPrayerMeta && (
          <section
            aria-label="Next prayer countdown"
            data-testid="next-prayer-hero"
            className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  {progress.isTomorrowFajr ? "Tomorrow's Fajr" : 'Next Salah'}
                  {currentPeriodMeta ? ` · Current period: ${currentPeriodMeta.name}` : ''}
                </p>
                <div className="flex items-baseline gap-3 flex-wrap">
                  <h2
                    data-testid="next-prayer-name"
                    className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] tracking-tight"
                  >
                    {nextPrayerMeta.name}
                  </h2>
                  <span
                    dir="rtl"
                    className="font-arabic text-2xl sm:text-3xl text-[var(--accent-emerald-text)]"
                  >
                    {nextPrayerMeta.arabic}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  {formattedGregorianLabel}
                  {prayerData.hijriDate ? ` · ${prayerData.hijriDate} AH` : ''}
                </p>
              </div>

              <div className="sm:text-right shrink-0 space-y-0.5">
                <p
                  data-testid="next-prayer-time"
                  className="font-mono-num text-2xl sm:text-3xl font-bold text-[var(--accent-emerald-text)]"
                >
                  {formatPrayerTime(progress.nextPrayerTime, settings.timeFormat)}
                </p>
                <p
                  data-testid="next-prayer-countdown"
                  className="font-mono-num text-sm font-semibold text-[var(--accent-gold)]"
                >
                  in {formatCountdown(progress.remainingSeconds)}
                </p>
              </div>
            </div>

            {/* Clean period progress bar */}
            <div className="space-y-1.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ring-track)]">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${progress.progressPercent}%`,
                    backgroundColor: 'var(--accent-emerald)',
                  }}
                />
              </div>
              {prayerData.hijriArabic && (
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                  <span className="truncate">{activeMethodOption.shortName} · {settings.school === 1 ? 'Hanafi Asr' : 'Standard Asr'}</span>
                  <span dir="rtl" className="font-arabic text-sm text-[var(--text-secondary)] shrink-0">
                    {prayerData.hijriWeekdayAr ? `${prayerData.hijriWeekdayAr}، ` : ''}
                    {prayerData.hijriArabic}
                  </span>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Two-Column Main Workspace */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.25fr_340px] items-start">
          {/* Left Column: Daily Salah Timetable */}
          <section
            aria-label="Daily Salah schedule"
            className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
          >
            {/* Date Navigation Header */}
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-3.5 sm:px-5">
              <button
                type="button"
                onClick={() => shiftDate(-1)}
                aria-label="Previous day"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="min-w-0 text-center">
                <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {viewingToday ? 'Today' : formattedGregorianLabel}
                </p>
                <p className="text-xs text-[var(--text-muted)] truncate">
                  {viewingToday
                    ? formattedGregorianLabel
                    : prayerData?.hijriDate
                    ? `${prayerData.hijriDate} AH`
                    : dateParam}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!viewingToday && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate(new Date())}
                    className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--accent-emerald-text)] hover:bg-[var(--bg-surface-muted)] whitespace-nowrap cursor-pointer"
                  >
                    Today
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => shiftDate(1)}
                  aria-label="Next day"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Loading Skeleton */}
            {isLoading && !prayerData ? (
              <div className="divide-y divide-[var(--border-hairline)] px-5 py-2" aria-busy="true">
                {PRAYER_ROWS.map((row) => (
                  <div
                    key={row.id}
                    className="flex min-h-[64px] items-center justify-between py-3 animate-pulse"
                  >
                    <div className="space-y-1.5">
                      <div className="h-4 w-24 rounded bg-[var(--bg-surface-muted)]" />
                      <div className="h-3 w-32 rounded bg-[var(--bg-surface-muted)]" />
                    </div>
                    <div className="h-5 w-20 rounded bg-[var(--bg-surface-muted)]" />
                  </div>
                ))}
              </div>
            ) : prayerData ? (
              <>
                <ul
                  data-testid="prayer-times-list"
                  className="divide-y divide-[var(--border-hairline)]"
                >
                  {PRAYER_ROWS.map((row) => {
                    const rawTime = prayerData.timings[row.id];
                    const formatted = formatPrayerTime(rawTime, settings.timeFormat);
                    const isNext =
                      viewingToday &&
                      progress !== null &&
                      !progress.isTomorrowFajr &&
                      progress.nextPrayerId === row.id;
                    const isCurrent =
                      viewingToday &&
                      progress !== null &&
                      progress.currentPeriodId === row.id &&
                      !isNext;
                    const isPassed =
                      viewingToday &&
                      progress !== null &&
                      progress.passedIds.has(row.id) &&
                      !isCurrent;

                    return (
                      <li
                        key={row.id}
                        data-testid={`prayer-row-${row.id.toLowerCase()}`}
                        className={`flex min-h-[64px] items-center justify-between gap-3 px-4 py-3.5 sm:px-5 transition-colors ${
                          isNext
                            ? 'bg-[var(--accent-emerald-soft)]'
                            : isPassed
                            ? 'opacity-65'
                            : ''
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-2.5">
                            <span
                              className={`text-base font-semibold ${
                                isNext
                                  ? 'text-[var(--accent-emerald-text)]'
                                  : row.isFard
                                  ? 'text-[var(--text-primary)]'
                                  : 'text-[var(--text-secondary)]'
                              }`}
                            >
                              {row.name}
                            </span>
                            <span
                              dir="rtl"
                              className={`font-arabic text-base ${
                                isNext
                                  ? 'text-[var(--accent-emerald-text)]'
                                  : 'text-[var(--text-muted)]'
                              }`}
                            >
                              {row.arabic}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                            {row.note}
                            {isNext
                              ? ' · Next Salah'
                              : isCurrent
                              ? ' · Current period'
                              : isPassed
                              ? ' · Passed'
                              : ''}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <span
                            data-testid={`prayer-time-${row.id.toLowerCase()}`}
                            className={`font-mono-num text-lg sm:text-xl font-bold ${
                              isNext
                                ? 'text-[var(--accent-emerald-text)]'
                                : row.isFard
                                ? 'text-[var(--text-primary)]'
                                : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            {formatted}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* Subtle Secondary Timings Footer (Imsak & Midnight) */}
                {(prayerData.timings.Imsak || prayerData.timings.Midnight) && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] px-4 py-3 sm:px-5 text-xs text-[var(--text-secondary)]">
                    {prayerData.timings.Imsak && (
                      <div className="flex items-center gap-2">
                        <span>Imsak</span>
                        <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                          {formatPrayerTime(prayerData.timings.Imsak, settings.timeFormat)}
                        </span>
                      </div>
                    )}
                    {prayerData.timings.Midnight && (
                      <div className="flex items-center gap-2">
                        <span>Islamic Midnight</span>
                        <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                          {formatPrayerTime(prayerData.timings.Midnight, settings.timeFormat)}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="px-5 py-10 text-center space-y-3">
                <Clock className="mx-auto h-7 w-7 text-[var(--text-muted)]" />
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  No prayer schedule loaded yet
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Allow GPS access or select a city to fetch daily Salah timings.
                </p>
                <button
                  type="button"
                  onClick={() => fetchTimings(true)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-emerald-btn)' }}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Load Prayer Times
                </button>
              </div>
            )}
          </section>

          {/* Right Column: Location & Calculation Preferences */}
          <div className="space-y-4">
            {/* Location Card */}
            <section
              aria-label="Location settings"
              className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="h-4 w-4 shrink-0 text-[var(--accent-emerald-text)]" />
                  <h2 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    Location
                  </h2>
                </div>
                <span className="text-xs text-[var(--text-muted)] shrink-0">
                  {location.source === 'gps' ? 'GPS' : 'Manual'}
                </span>
              </div>

              <div className="space-y-1 text-xs">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {location.label}
                </p>
                <p className="font-mono-num text-[var(--text-muted)]">
                  {location.lat.toFixed(4)}°, {location.lng.toFixed(4)}°
                  {prayerData?.timezone ? ` · ${prayerData.timezone}` : ''}
                </p>
              </div>

              <div className="space-y-2 pt-1">
                <label
                  htmlFor="prayer-city-select"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Or select a city manually
                </label>
                <select
                  id="prayer-city-select"
                  data-testid="prayer-city-select"
                  value={selectedCityName}
                  onChange={(e) => handleCitySelect(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] cursor-pointer"
                >
                  <option value="">Choose a city or Kerala district...</option>
                  <optgroup label="Kerala Districts (Samastha)">
                    {PRESET_CITIES.filter((c) => c.region === 'Kerala').map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}, Kerala
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Global Cities">
                    {PRESET_CITIES.filter((c) => c.region !== 'Kerala').map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}, {c.country}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              {onOpenQibla && (
                <button
                  type="button"
                  onClick={onOpenQibla}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] whitespace-nowrap cursor-pointer"
                >
                  <Compass className="h-4 w-4 text-[var(--accent-gold)]" />
                  Check Qibla Direction
                </button>
              )}
            </section>

            {/* Calculation Preferences Card */}
            <section
              aria-label="Calculation preferences"
              className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4"
            >
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[var(--accent-gold)]" />
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Calculation Settings
                </h2>
              </div>

              {/* Calculation Method */}
              <div className="space-y-1.5">
                <label
                  htmlFor="prayer-method-select"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Calculation authority
                </label>
                <select
                  id="prayer-method-select"
                  data-testid="prayer-method-select"
                  value={settings.methodId}
                  onChange={(e) => handleMethodChange(Number(e.target.value))}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs sm:text-sm text-[var(--text-primary)] cursor-pointer"
                >
                  {PRAYER_CALCULATION_METHODS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {activeMethodOption.region}
                </p>
              </div>

              {/* Asr Juristic Method */}
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[var(--text-secondary)]">
                  Asr juristic method
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-surface-muted)] p-1">
                  <button
                    type="button"
                    onClick={() => handleSchoolChange(0)}
                    aria-pressed={settings.school === 0}
                    className={`min-h-[40px] rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      settings.school === 0
                        ? 'bg-[var(--bg-surface)] text-[var(--accent-emerald-text)] shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Standard (Shafi&apos;i)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSchoolChange(1)}
                    aria-pressed={settings.school === 1}
                    className={`min-h-[40px] rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      settings.school === 1
                        ? 'bg-[var(--bg-surface)] text-[var(--accent-emerald-text)] shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Hanafi
                  </button>
                </div>
                {isSamasthaActive && (
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Samastha Kerala uses Shafi&apos;i Asr (18° Fajr/Isha with Kerala Ihtiyat precaution).
                  </p>
                )}
              </div>

              {/* Time Format Toggle */}
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[var(--text-secondary)]">
                  Time format
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-surface-muted)] p-1">
                  <button
                    type="button"
                    onClick={() => handleTimeFormatChange('12h')}
                    aria-pressed={settings.timeFormat === '12h'}
                    className={`min-h-[40px] rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      settings.timeFormat === '12h'
                        ? 'bg-[var(--bg-surface)] text-[var(--accent-emerald-text)] shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    12-hour
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTimeFormatChange('24h')}
                    aria-pressed={settings.timeFormat === '24h'}
                    className={`min-h-[40px] rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      settings.timeFormat === '24h'
                        ? 'bg-[var(--bg-surface)] text-[var(--accent-emerald-text)] shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    24-hour
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
