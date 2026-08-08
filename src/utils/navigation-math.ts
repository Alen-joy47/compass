/**
 * NavigationMath — Geographic calculations for bearing and distance.
 * Uses the Haversine formula for distance and forward azimuth for bearing.
 * All inputs/outputs in degrees unless noted.
 */

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const EARTH_RADIUS_KM = 6371.0;

export interface Coordinates {
  latitude: number;
  longitude: number;
}

/**
 * Calculate the Haversine distance between two coordinates.
 * Returns distance in meters.
 */
export function calculateDistance(
  from: Coordinates,
  to: Coordinates
): number {
  const dLat = (to.latitude - from.latitude) * DEG_TO_RAD;
  const dLon = (to.longitude - from.longitude) * DEG_TO_RAD;

  const lat1 = from.latitude * DEG_TO_RAD;
  const lat2 = to.latitude * DEG_TO_RAD;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_KM * c * 1000; // convert to meters
}

/**
 * Calculate the initial bearing (forward azimuth) from one coordinate to another.
 * Returns bearing in degrees [0, 360).
 */
export function calculateBearing(
  from: Coordinates,
  to: Coordinates
): number {
  const lat1 = from.latitude * DEG_TO_RAD;
  const lat2 = to.latitude * DEG_TO_RAD;
  const dLon = (to.longitude - from.longitude) * DEG_TO_RAD;

  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);

  const bearing = Math.atan2(y, x) * RAD_TO_DEG;
  return normalizeDegrees(bearing);
}

/**
 * Calculate relative bearing from current heading to destination bearing.
 * Returns value in range [-180, 180].
 * Positive = destination is to the right.
 * Negative = destination is to the left.
 */
export function calculateRelativeBearing(
  currentHeading: number,
  destinationBearing: number
): number {
  let diff = destinationBearing - currentHeading;
  // Normalize to [-180, 180]
  while (diff > 180) diff -= 360;
  while (diff < -180) diff += 360;
  return diff;
}

/**
 * Normalize an angle to [0, 360).
 */
export function normalizeDegrees(degrees: number): number {
  let result = degrees % 360;
  if (result < 0) result += 360;
  return result;
}

/**
 * Get cardinal/intercardinal direction string from bearing.
 */
export function getCardinalDirection(degrees: number): string {
  const normalized = normalizeDegrees(degrees);
  const directions = [
    'N', 'NNE', 'NE', 'ENE',
    'E', 'ESE', 'SE', 'SSE',
    'S', 'SSW', 'SW', 'WSW',
    'W', 'WNW', 'NW', 'NNW',
  ];
  const index = Math.round(normalized / 22.5) % 16;
  return directions[index];
}

/**
 * Format distance for display.
 * < 1000m → "248 m"
 * >= 1000m → "3.42 km"
 */
export function formatDistance(meters: number): { value: string; unit: string } {
  if (meters < 1000) {
    return { value: Math.round(meters).toString(), unit: 'm' };
  }
  const km = meters / 1000;
  if (km < 10) {
    return { value: km.toFixed(2), unit: 'km' };
  }
  if (km < 100) {
    return { value: km.toFixed(1), unit: 'km' };
  }
  return { value: Math.round(km).toString(), unit: 'km' };
}

/**
 * Validate latitude value.
 */
export function isValidLatitude(lat: number): boolean {
  return !isNaN(lat) && lat >= -90 && lat <= 90;
}

/**
 * Validate longitude value.
 */
export function isValidLongitude(lon: number): boolean {
  return !isNaN(lon) && lon >= -180 && lon <= 180;
}

/**
 * Shortest-path angular interpolation.
 * Smoothly interpolates from current to target angle,
 * always taking the shortest path across the 0/360 boundary.
 */
export function lerpAngle(current: number, target: number, factor: number): number {
  let diff = target - current;
  // Normalize diff to [-180, 180]
  while (diff > 180) diff -= 360;
  while (diff < -180) diff += 360;
  return normalizeDegrees(current + diff * factor);
}

/**
 * Check if destination is "arrived" (within threshold).
 */
export function isArrived(distanceMeters: number, thresholdMeters: number = 15): boolean {
  return distanceMeters <= thresholdMeters;
}
