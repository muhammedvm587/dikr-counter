/**
 * Pure spherical trigonometry utilities for Qibla direction & distance to the Kaaba in Makkah.
 */

export const KAABA_COORDS = {
  lat: 21.422487,
  lng: 39.826206,
} as const;

export interface GeoCoords {
  lat: number;
  lng: number;
}

export interface PresetCity {
  name: string;
  country: string;
  region?: 'Kerala';
  lat: number;
  lng: number;
}

export const PRESET_CITIES: PresetCity[] = [
  { name: 'Makkah', country: 'Saudi Arabia', lat: 21.4225, lng: 39.8262 },
  { name: 'Madinah', country: 'Saudi Arabia', lat: 24.4672, lng: 39.6111 },
  // All 14 Kerala districts (for Samastha Kerala Prayer Times & Qibla)
  { name: 'Kozhikode', country: 'India', region: 'Kerala', lat: 11.2588, lng: 75.7804 },
  { name: 'Malappuram', country: 'India', region: 'Kerala', lat: 11.051, lng: 76.0711 },
  { name: 'Kochi', country: 'India', region: 'Kerala', lat: 9.9312, lng: 76.2673 },
  { name: 'Kannur', country: 'India', region: 'Kerala', lat: 11.8745, lng: 75.3704 },
  { name: 'Kasaragod', country: 'India', region: 'Kerala', lat: 12.4996, lng: 74.9869 },
  { name: 'Wayanad', country: 'India', region: 'Kerala', lat: 11.6854, lng: 76.132 },
  { name: 'Palakkad', country: 'India', region: 'Kerala', lat: 10.7867, lng: 76.6548 },
  { name: 'Thrissur', country: 'India', region: 'Kerala', lat: 10.5276, lng: 76.2144 },
  { name: 'Idukki', country: 'India', region: 'Kerala', lat: 9.8494, lng: 76.9809 },
  { name: 'Kottayam', country: 'India', region: 'Kerala', lat: 9.5916, lng: 76.5222 },
  { name: 'Alappuzha', country: 'India', region: 'Kerala', lat: 9.4981, lng: 76.3388 },
  { name: 'Pathanamthitta', country: 'India', region: 'Kerala', lat: 9.2648, lng: 76.787 },
  { name: 'Kollam', country: 'India', region: 'Kerala', lat: 8.8932, lng: 76.6141 },
  { name: 'Thiruvananthapuram', country: 'India', region: 'Kerala', lat: 8.5241, lng: 76.9366 },
  { name: 'Bengaluru', country: 'India', lat: 12.9716, lng: 77.5946 },
  { name: 'Mumbai', country: 'India', lat: 19.076, lng: 72.8777 },
  { name: 'New Delhi', country: 'India', lat: 28.6139, lng: 77.209 },
  { name: 'Hyderabad', country: 'India', lat: 17.385, lng: 78.4867 },
  { name: 'Dubai', country: 'UAE', lat: 25.2048, lng: 55.2708 },
  { name: 'Doha', country: 'Qatar', lat: 25.2854, lng: 51.531 },
  { name: 'Riyadh', country: 'Saudi Arabia', lat: 24.7136, lng: 46.6753 },
  { name: 'London', country: 'UK', lat: 51.5074, lng: -0.1278 },
  { name: 'New York', country: 'USA', lat: 40.7128, lng: -74.006 },
  { name: 'Istanbul', country: 'Turkey', lat: 41.0082, lng: 28.9784 },
  { name: 'Kuala Lumpur', country: 'Malaysia', lat: 3.139, lng: 101.6869 },
  { name: 'Jakarta', country: 'Indonesia', lat: -6.2088, lng: 106.8456 },
  { name: 'Cairo', country: 'Egypt', lat: 30.0444, lng: 31.2357 },
  { name: 'Karachi', country: 'Pakistan', lat: 24.8607, lng: 67.0011 },
  { name: 'Toronto', country: 'Canada', lat: 43.6532, lng: -79.3832 },
  { name: 'Sydney', country: 'Australia', lat: -33.8688, lng: 151.2093 },
];

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const EARTH_RADIUS_KM = 6371;

/**
 * Calculates the initial great-circle Qibla bearing in degrees clockwise from True North [0, 360).
 */
export function calculateQiblaBearing(lat: number, lng: number): number {
  const phi1 = lat * DEG_TO_RAD;
  const phi2 = KAABA_COORDS.lat * DEG_TO_RAD;
  const deltaLambda = (KAABA_COORDS.lng - lng) * DEG_TO_RAD;

  const y = Math.sin(deltaLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);

  const theta = Math.atan2(y, x) * RAD_TO_DEG;
  return (theta + 360) % 360;
}

/**
 * Calculates the Haversine distance in kilometers from (lat, lng) to the Kaaba.
 */
export function calculateDistanceToKaabaKm(lat: number, lng: number): number {
  const phi1 = lat * DEG_TO_RAD;
  const phi2 = KAABA_COORDS.lat * DEG_TO_RAD;
  const dPhi = (KAABA_COORDS.lat - lat) * DEG_TO_RAD;
  const dLambda = (KAABA_COORDS.lng - lng) * DEG_TO_RAD;

  const a =
    Math.sin(dPhi / 2) * Math.sin(dPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) * Math.sin(dLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c);
}

/**
 * Returns true if the coordinates are within ~0.5 km of the Kaaba (Masjid al-Haram).
 */
export function isAtKaaba(lat: number, lng: number): boolean {
  const phi1 = lat * DEG_TO_RAD;
  const phi2 = KAABA_COORDS.lat * DEG_TO_RAD;
  const dPhi = (KAABA_COORDS.lat - lat) * DEG_TO_RAD;
  const dLambda = (KAABA_COORDS.lng - lng) * DEG_TO_RAD;

  const a =
    Math.sin(dPhi / 2) * Math.sin(dPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) * Math.sin(dLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c < 0.5;
}

const CARDINALS_16 = [
  'N',
  'NNE',
  'NE',
  'ENE',
  'E',
  'ESE',
  'SE',
  'SSE',
  'S',
  'SSW',
  'SW',
  'WSW',
  'W',
  'WNW',
  'NW',
  'NNW',
] as const;

export function bearingToCardinal(deg: number): string {
  const normalized = ((deg % 360) + 360) % 360;
  const idx = Math.round(normalized / 22.5) % 16;
  return CARDINALS_16[idx];
}

/**
 * Computes the shortest signed angle in degrees (-180, 180] from current heading to Qibla.
 * Positive = turn right (clockwise); Negative = turn left (counter-clockwise).
 */
export function computeShortestTurnAngle(qiblaDeg: number, headingDeg: number): number {
  let diff = ((qiblaDeg - headingDeg) % 360 + 540) % 360 - 180;
  if (diff === -180) diff = 180;
  return diff;
}

/**
 * Unwraps a target angle relative to a previous continuous angle so CSS/SVG rotations
 * always take the shortest path across 0°/360° instead of spinning backwards 358°.
 */
export function unwrapAngle(prevContinuousDeg: number, targetDeg: number): number {
  const delta = ((targetDeg - prevContinuousDeg) % 360 + 540) % 360 - 180;
  return prevContinuousDeg + delta;
}

export function isAlignedWithQibla(turnAngle: number, toleranceDeg = 5): boolean {
  return Math.abs(turnAngle) <= toleranceDeg;
}

/**
 * Pure offline nearest-city label resolver for GPS coordinates.
 * Returns "City, Country" if within maxDistanceKm of a known city, else formatted GPS coordinates.
 */
export function findNearestCityLabel(
  lat: number,
  lng: number,
  maxDistanceKm = 60
): string {
  let closest: PresetCity | null = null;
  let minKm = Infinity;

  const phi1 = lat * DEG_TO_RAD;
  for (const city of PRESET_CITIES) {
    const phi2 = city.lat * DEG_TO_RAD;
    const dPhi = (city.lat - lat) * DEG_TO_RAD;
    const dLambda = (city.lng - lng) * DEG_TO_RAD;
    const a =
      Math.sin(dPhi / 2) * Math.sin(dPhi / 2) +
      Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) * Math.sin(dLambda / 2);
    const km = EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    if (km < minKm) {
      minKm = km;
      closest = city;
    }
  }

  if (closest && minKm <= maxDistanceKm) {
    return `${closest.name}, ${closest.country}`;
  }
  return `GPS (${lat.toFixed(2)}°, ${lng.toFixed(2)}°)`;
}

