import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  Signal,
  SignalZero,
} from 'lucide-react';
import {
  bearingToCardinal,
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
  computeShortestTurnAngle,
  findNearestCityLabel,
  GeoCoords,
  isAlignedWithQibla,
  isAtKaaba,
  PRESET_CITIES,
  unwrapAngle,
} from '../utils/qibla';

interface DeviceOrientationEventiOS extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
}

const LOCATION_STORAGE_KEY = 'sakinah_qibla_location_v1';
const LOCATION_SERVICE_KEY = 'tasbeehly_location_service_v1';

interface SavedLocation extends GeoCoords {
  label: string;
  source?: 'gps' | 'manual';
  accuracyMeters?: number;
}

type GpsStatus = 'off' | 'locating' | 'live' | 'denied' | 'unavailable' | 'error';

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
        label: String(parsed.label || 'Saved Location'),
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
    if (raw === null) return true; // Default ON as requested
    return raw === 'true';
  } catch {
    return true;
  }
}

export const QiblaView: React.FC = () => {
  const [location, setLocation] = useState<SavedLocation>(() => loadSavedLocation());
  const [locationServiceOn, setLocationServiceOn] = useState<boolean>(() =>
    loadLocationServiceEnabled()
  );
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>(() =>
    loadLocationServiceEnabled() ? 'locating' : 'off'
  );
  const [locError, setLocError] = useState<string | null>(null);
  const [lastGpsUpdatedAt, setLastGpsUpdatedAt] = useState<number | null>(null);

  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);
  const [manualHeading, setManualHeading] = useState<number>(0);
  const [compassActive, setCompassActive] = useState(false);
  const [compassNote, setCompassNote] = useState<string | null>(null);

  const watchIdRef = useRef<number | null>(null);
  const hasAbsoluteOrientationRef = useRef<boolean>(false);
  const prevAlignedRef = useRef<boolean>(false);

  // Continuous unwrapped SVG angles so the dial never whips 358° backwards across 0°/360°
  const continuousDialRef = useRef<number>(0);
  const continuousNeedleRef = useRef<number>(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(location));
    } catch {
      // Ignore storage errors
    }
  }, [location]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCATION_SERVICE_KEY, String(locationServiceOn));
    } catch {
      // Ignore storage errors
    }
  }, [locationServiceOn]);

  const applyGpsPosition = useCallback((pos: GeolocationPosition) => {
    const lat = Number(pos.coords.latitude.toFixed(4));
    const lng = Number(pos.coords.longitude.toFixed(4));
    const accuracyMeters =
      typeof pos.coords.accuracy === 'number' && Number.isFinite(pos.coords.accuracy)
        ? Math.round(pos.coords.accuracy)
        : undefined;

    setGpsStatus('live');
    setLocError(null);
    setLastGpsUpdatedAt(Date.now());

    setLocation({
      lat,
      lng,
      label: findNearestCityLabel(lat, lng),
      source: 'gps',
      accuracyMeters,
    });
  }, []);

  const handleGpsError = useCallback((err: GeolocationPositionError) => {
    if (err.code === err.PERMISSION_DENIED) {
      setGpsStatus('denied');
      setLocError(
        'Location permission was denied in your browser. Allow location access to enable Live GPS, or choose a city below.'
      );
    } else if (err.code === err.POSITION_UNAVAILABLE) {
      setGpsStatus('error');
      setLocError('GPS signal is currently unavailable. Move near a window or select a city below.');
    } else {
      setGpsStatus('error');
      setLocError('GPS request timed out. Tap Refresh GPS or choose a city below.');
    }
  }, []);

  const stopGpsWatch = useCallback(() => {
    if (
      watchIdRef.current !== null &&
      typeof navigator !== 'undefined' &&
      navigator.geolocation
    ) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  const startLiveGps = useCallback(() => {
    stopGpsWatch();
    setLocError(null);

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('unavailable');
      setLocError('Location Service is not supported by this browser. Select your city below.');
      return;
    }

    setGpsStatus('locating');

    navigator.geolocation.getCurrentPosition(applyGpsPosition, handleGpsError, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 30000,
    });

    watchIdRef.current = navigator.geolocation.watchPosition(applyGpsPosition, handleGpsError, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 15000,
    });
  }, [applyGpsPosition, handleGpsError, stopGpsWatch]);

  // Automatically start/stop live GPS when Location Service is toggled ON/OFF
  useEffect(() => {
    if (!locationServiceOn) {
      stopGpsWatch();
      setGpsStatus('off');
      setLocError(null);
      return;
    }

    startLiveGps();
    return () => {
      stopGpsWatch();
    };
  }, [locationServiceOn, startLiveGps, stopGpsWatch]);

  const handleToggleLocationService = () => {
    setLocationServiceOn((prev) => !prev);
  };

  const qiblaBearing = useMemo(
    () => calculateQiblaBearing(location.lat, location.lng),
    [location.lat, location.lng]
  );

  const distanceKm = useMemo(
    () => calculateDistanceToKaabaKm(location.lat, location.lng),
    [location.lat, location.lng]
  );

  const atKaaba = useMemo(
    () => isAtKaaba(location.lat, location.lng),
    [location.lat, location.lng]
  );

  const cardinal = useMemo(() => bearingToCardinal(qiblaBearing), [qiblaBearing]);

  const activeHeading = deviceHeading !== null ? deviceHeading : manualHeading;
  const turnAngle = useMemo(
    () => computeShortestTurnAngle(qiblaBearing, activeHeading),
    [qiblaBearing, activeHeading]
  );
  const aligned = atKaaba || isAlignedWithQibla(turnAngle, 5);

  // Subtle haptic tick when transitioning into Qibla alignment
  useEffect(() => {
    if (aligned && !prevAlignedRef.current && compassActive) {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(25);
        } catch {
          // ignore unsupported vibration
        }
      }
    }
    prevAlignedRef.current = aligned;
  }, [aligned, compassActive]);

  // Attach hardware compass sensor on demand with Android absolute-heading guard
  useEffect(() => {
    if (!compassActive) {
      hasAbsoluteOrientationRef.current = false;
      return;
    }

    const extractHeading = (e: DeviceOrientationEventiOS, isAbsoluteEvent: boolean): number | null => {
      // iOS Safari provides direct magnetic north heading
      if (typeof e.webkitCompassHeading === 'number' && !Number.isNaN(e.webkitCompassHeading)) {
        return e.webkitCompassHeading;
      }

      // Guard Android browsers: once deviceorientationabsolute fires, ignore relative deviceorientation events
      if (!isAbsoluteEvent && hasAbsoluteOrientationRef.current) {
        return null;
      }
      if (isAbsoluteEvent || e.absolute === true) {
        hasAbsoluteOrientationRef.current = true;
      }

      if (typeof e.alpha === 'number' && !Number.isNaN(e.alpha)) {
        return (360 - e.alpha) % 360;
      }
      return null;
    };

    const handleAbsolute = (ev: Event) => {
      const heading = extractHeading(ev as DeviceOrientationEventiOS, true);
      if (heading !== null) {
        setDeviceHeading(Math.round(heading));
        setCompassNote(null);
      }
    };

    const handleRelative = (ev: Event) => {
      const heading = extractHeading(ev as DeviceOrientationEventiOS, false);
      if (heading !== null) {
        setDeviceHeading(Math.round(heading));
        setCompassNote(null);
      }
    };

    window.addEventListener('deviceorientationabsolute', handleAbsolute, true);
    window.addEventListener('deviceorientation', handleRelative, true);

    const fallbackTimer = window.setTimeout(() => {
      setDeviceHeading((curr) => {
        if (curr === null) {
          setCompassNote(
            'No magnetometer detected on this device. Use the compass heading slider below or align using True North.'
          );
        }
        return curr;
      });
    }, 1800);

    return () => {
      window.clearTimeout(fallbackTimer);
      window.removeEventListener('deviceorientationabsolute', handleAbsolute, true);
      window.removeEventListener('deviceorientation', handleRelative, true);
    };
  }, [compassActive]);

  const handleToggleCompass = async () => {
    if (compassActive) {
      setCompassActive(false);
      setDeviceHeading(null);
      setCompassNote(null);
      return;
    }

    const OrientationCtor = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (OrientationCtor && typeof OrientationCtor.requestPermission === 'function') {
      try {
        const res = await OrientationCtor.requestPermission();
        if (res !== 'granted') {
          setCompassNote(
            'Compass permission was declined. You can still align using the bearing degrees.'
          );
          return;
        }
      } catch {
        setCompassNote('Could not activate mobile compass sensor.');
        return;
      }
    }

    setCompassActive(true);
  };

  // Unwrapped smooth rotations so 359° -> 0° never whips backwards
  const dialRotation = unwrapAngle(continuousDialRef.current, -activeHeading);
  continuousDialRef.current = dialRotation;

  const qiblaNeedleRotation = unwrapAngle(
    continuousNeedleRef.current,
    qiblaBearing - activeHeading
  );
  continuousNeedleRef.current = qiblaNeedleRotation;

  const gpsStatusLabel =
    gpsStatus === 'live'
      ? location.accuracyMeters
        ? `Live GPS · ±${location.accuracyMeters} m`
        : 'Live GPS Active'
      : gpsStatus === 'locating'
      ? 'Locating GPS...'
      : gpsStatus === 'denied'
      ? 'GPS Permission Denied'
      : gpsStatus === 'unavailable'
      ? 'GPS Unavailable'
      : gpsStatus === 'error'
      ? 'GPS Signal Weak'
      : 'Location Service Off';

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0 overflow-y-auto scroll-quiet px-4 pt-4 pb-6 lg:px-8 lg:py-6 space-y-4">
        {/* Heading */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              Qibla Finder
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              Live GPS Location Service &amp; Kaaba compass toward Makkah al-Mukarramah
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!locationServiceOn) {
                setLocationServiceOn(true);
              } else {
                startLiveGps();
              }
            }}
            disabled={gpsStatus === 'locating'}
            className="flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
            style={{ backgroundColor: 'var(--accent-emerald-btn)' }}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${gpsStatus === 'locating' ? 'animate-spin' : ''}`} />
            {gpsStatus === 'locating' ? 'Locating...' : 'Check Qibla GPS'}
          </button>
        </div>

        {/* Location Service Control Bar */}
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{
                  backgroundColor:
                    gpsStatus === 'live'
                      ? 'var(--accent-emerald-soft)'
                      : 'var(--bg-surface-muted)',
                  color:
                    gpsStatus === 'live'
                      ? 'var(--accent-emerald-text)'
                      : 'var(--text-muted)',
                }}
              >
                {locationServiceOn ? (
                  <Signal className="h-4 w-4" />
                ) : (
                  <SignalZero className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--text-primary)] leading-tight">
                  Location Service
                </p>
                <p
                  data-testid="gps-status-badge"
                  className="text-[11px] font-semibold leading-tight mt-0.5"
                  style={{
                    color:
                      gpsStatus === 'live'
                        ? 'var(--accent-emerald-text)'
                        : gpsStatus === 'denied' || gpsStatus === 'error'
                        ? 'var(--accent-gold)'
                        : 'var(--text-muted)',
                  }}
                >
                  {gpsStatusLabel}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={locationServiceOn}
              aria-label="Toggle Location Service"
              onClick={handleToggleLocationService}
              className={`min-h-[38px] shrink-0 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                locationServiceOn
                  ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald-text)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]'
              }`}
            >
              Location: {locationServiceOn ? 'ON' : 'OFF'}
            </button>
          </div>
          <p className="text-[11px] leading-snug text-[var(--text-muted)]">
            {locationServiceOn
              ? `Using live GPS (${location.label}) for exact Qibla direction.`
              : 'Turn ON for live GPS Qibla, or select a city manually below.'}
          </p>
        </div>

        {locError && (
          <p
            role="alert"
            className="rounded-2xl border border-[var(--border-strong)] bg-[var(--accent-gold-soft)] px-4 py-2.5 text-xs text-[var(--text-primary)]"
          >
            {locError}
          </p>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px] items-start">
          {/* Centerpiece Compass Dial */}
          <div className="flex flex-col items-center rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-6">
            {/* Alignment status banner */}
            <div className="mb-4 text-center">
              <p
                data-testid="qibla-status"
                className="text-sm font-semibold"
                style={{
                  color: aligned ? 'var(--accent-gold)' : 'var(--accent-emerald-text)',
                }}
              >
                {atKaaba
                  ? 'You are at Masjid al-Haram · Kaaba is here'
                  : aligned
                  ? 'Facing Qibla · Aligned with the Kaaba'
                  : turnAngle > 0
                  ? `Turn ${Math.round(Math.abs(turnAngle))}° right toward Qibla`
                  : `Turn ${Math.round(Math.abs(turnAngle))}° left toward Qibla`}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)] font-mono-num">
                Qibla {qiblaBearing.toFixed(1)}° {cardinal} · Heading {Math.round(activeHeading)}°
              </p>
            </div>

            {/* Interactive SVG Compass Rose */}
            <div className="relative flex h-[256px] w-[256px] items-center justify-center select-none">
              {/* Top fixed phone-front notch */}
              <div
                aria-hidden="true"
                className="absolute -top-2 z-20 h-3.5 w-1 rounded-full"
                style={{
                  backgroundColor: aligned ? 'var(--accent-gold)' : 'var(--accent-emerald)',
                }}
              />

              <svg
                width={256}
                height={256}
                viewBox="0 0 256 256"
                role="img"
                aria-label={`Qibla compass showing bearing ${qiblaBearing.toFixed(1)} degrees ${cardinal}`}
                className="overflow-visible"
              >
                {/* Outer serene compass frame */}
                <circle
                  cx={128}
                  cy={128}
                  r={116}
                  fill="var(--counter-face)"
                  stroke={aligned ? 'var(--accent-gold)' : 'var(--border-strong)'}
                  strokeWidth={aligned ? 3 : 1.5}
                />

                {/* Rotating Cardinal Dial (rotates opposite to device heading) */}
                <g
                  transform={`rotate(${dialRotation} 128 128)`}
                  style={{ transition: 'transform 160ms ease-out' }}
                >
                  {Array.from({ length: 36 }).map((_, i) => {
                    const deg = i * 10;
                    const rad = ((deg - 90) * Math.PI) / 180;
                    const isMajor = deg % 90 === 0;
                    const r1 = isMajor ? 96 : 104;
                    const r2 = 112;
                    return (
                      <line
                        key={deg}
                        x1={128 + Math.cos(rad) * r1}
                        y1={128 + Math.sin(rad) * r1}
                        x2={128 + Math.cos(rad) * r2}
                        y2={128 + Math.sin(rad) * r2}
                        stroke={deg === 0 ? 'var(--accent-gold)' : 'var(--border-strong)'}
                        strokeWidth={isMajor ? 2.2 : 1}
                        strokeLinecap="round"
                      />
                    );
                  })}

                  <text
                    x={128}
                    y={44}
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight="700"
                    fill="var(--accent-gold)"
                  >
                    N
                  </text>
                  <text
                    x={212}
                    y={132}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="600"
                    fill="var(--text-muted)"
                  >
                    E
                  </text>
                  <text
                    x={128}
                    y={220}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="600"
                    fill="var(--text-muted)"
                  >
                    S
                  </text>
                  <text
                    x={44}
                    y={132}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="600"
                    fill="var(--text-muted)"
                  >
                    W
                  </text>
                </g>

                {/* Rotating Qibla Pointer & Kaaba Icon */}
                <g
                  transform={`rotate(${qiblaNeedleRotation} 128 128)`}
                  style={{ transition: 'transform 160ms ease-out' }}
                >
                  {/* Golden Qibla spear */}
                  <path
                    d="M128 42 L139 124 L128 114 L117 124 Z"
                    fill={aligned ? 'var(--accent-gold)' : 'var(--accent-emerald)'}
                  />
                  {/* Subtle counter-tail */}
                  <path
                    d="M128 142 L133 176 L128 168 L123 176 Z"
                    fill="var(--border-strong)"
                    opacity="0.55"
                  />
                  {/* Stylized Kaaba cube at tip */}
                  <rect
                    x={119}
                    y={20}
                    width={18}
                    height={18}
                    rx={3}
                    fill="#14221E"
                    stroke="var(--accent-gold)"
                    strokeWidth={1.8}
                  />
                  <line
                    x1={119}
                    y1={26}
                    x2={137}
                    y2={26}
                    stroke="var(--accent-gold)"
                    strokeWidth={1.6}
                  />
                </g>

                {/* Center jewel */}
                <circle
                  cx={128}
                  cy={128}
                  r={7}
                  fill={aligned ? 'var(--accent-gold)' : 'var(--accent-emerald)'}
                />
                <circle cx={128} cy={128} r={3} fill="var(--bg-surface)" />
              </svg>
            </div>

            {/* Live Compass Button + Desktop Heading Calibration Slider */}
            <div className="mt-5 w-full max-w-xs space-y-3">
              <button
                type="button"
                onClick={handleToggleCompass}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              >
                <Compass className="h-4 w-4 text-[var(--accent-emerald-text)]" />
                {compassActive ? 'Stop Live Device Compass' : 'Enable Live Mobile Compass'}
              </button>

              {compassNote && (
                <p className="text-center text-[11px] text-[var(--text-muted)]">{compassNote}</p>
              )}

              {deviceHeading === null && (
                <div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <label htmlFor="compass-preview-heading">Simulate phone heading</label>
                    <span className="font-mono-num">{manualHeading}°</span>
                  </div>
                  <input
                    id="compass-preview-heading"
                    type="range"
                    min={0}
                    max={359}
                    value={manualHeading}
                    onChange={(e) => setManualHeading(Number(e.target.value))}
                    className="tasbih-slider mt-1.5 w-full"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Location Metrics & City Selector */}
          <div className="space-y-4">
            <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] min-w-0">
                  <MapPin className="h-4 w-4 shrink-0 text-[var(--accent-emerald-text)]" />
                  <span data-testid="qibla-location-label" className="truncate">
                    {location.label}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[var(--text-muted)] shrink-0">
                  {location.source === 'gps' ? 'GPS' : 'Manual'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-[var(--border-hairline)] pt-3">
                <div>
                  <p className="text-[11px] text-[var(--text-muted)]">Qibla Bearing</p>
                  <p
                    data-testid="qibla-bearing"
                    className="mt-0.5 font-mono-num text-xl font-semibold text-[var(--text-primary)]"
                  >
                    {qiblaBearing.toFixed(1)}° {cardinal}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--text-muted)]">Distance to Kaaba</p>
                  <p
                    data-testid="qibla-distance"
                    className="mt-0.5 font-mono-num text-xl font-semibold text-[var(--text-primary)]"
                  >
                    {distanceKm.toLocaleString()} km
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5 text-[11px] text-[var(--text-muted)] font-mono-num">
                <span data-testid="qibla-coords">
                  {location.lat.toFixed(4)}°, {location.lng.toFixed(4)}°
                </span>
                {lastGpsUpdatedAt && location.source === 'gps' && (
                  <span>
                    Updated{' '}
                    {new Date(lastGpsUpdatedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Navigation className="h-4 w-4 text-[var(--accent-gold)]" />
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Select City Manually
                  </h2>
                </div>
                {location.source !== 'gps' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!locationServiceOn) {
                        setLocationServiceOn(true);
                      } else {
                        startLiveGps();
                      }
                    }}
                    className="flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-emerald-text)] hover:underline cursor-pointer"
                  >
                    <LocateFixed className="h-3 w-3" />
                    Use GPS
                  </button>
                )}
              </div>

              <label htmlFor="qibla-city-select" className="sr-only">
                Choose a preset city
              </label>
              <select
                id="qibla-city-select"
                value={
                  location.source === 'manual'
                    ? PRESET_CITIES.find(
                        (c) =>
                          Math.abs(c.lat - location.lat) < 0.01 &&
                          Math.abs(c.lng - location.lng) < 0.01
                      )?.name ?? ''
                    : ''
                }
                onChange={(e) => {
                  const found = PRESET_CITIES.find((c) => c.name === e.target.value);
                  if (found) {
                    // Turn off live GPS watch when user intentionally picks a manual city
                    setLocationServiceOn(false);
                    setLocError(null);
                    setLocation({
                      lat: found.lat,
                      lng: found.lng,
                      label: `${found.name}, ${found.country}`,
                      source: 'manual',
                    });
                  }
                }}
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] cursor-pointer"
              >
                <option value="">Choose a city...</option>
                {PRESET_CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}, {c.country}
                  </option>
                ))}
              </select>

              <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                Hold your phone flat and away from magnets or metal cases for accurate magnetic
                compass alignment, or align the bearing angle with True North.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
