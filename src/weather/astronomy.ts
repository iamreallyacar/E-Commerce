import { LAKE_KAWAGUCHI_LAT, LAKE_KAWAGUCHI_LON, type SolarPhase } from "./types";

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const SYNODIC_MONTH_DAYS = 29.53058867;
const KNOWN_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);
const MS_PER_DAY = 86_400_000;
const JST_OFFSET_MS = 9 * 3_600_000;

export function roundToUtcHour(date: Date): Date {
  return new Date(Math.floor(date.getTime() / 3_600_000) * 3_600_000);
}

export function solarElevationDeg(
  date: Date,
  latDeg: number = LAKE_KAWAGUCHI_LAT,
  lonDeg: number = LAKE_KAWAGUCHI_LON,
): number {
  const startOfYearUtc = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = (date.getTime() - startOfYearUtc) / MS_PER_DAY;
  const fractionalHourUtc =
    date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;

  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1 + (fractionalHourUtc - 12) / 24);
  const eqTimeMinutes =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  const declinationRad =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const trueSolarTimeMinutes =
    (fractionalHourUtc * 60 + eqTimeMinutes + 4 * lonDeg + 1440) % 1440;
  const hourAngleDeg = trueSolarTimeMinutes / 4 - 180;
  const latRad = latDeg * DEG_TO_RAD;
  const hourAngleRad = hourAngleDeg * DEG_TO_RAD;

  const cosZenith =
    Math.sin(latRad) * Math.sin(declinationRad) +
    Math.cos(latRad) * Math.cos(declinationRad) * Math.cos(hourAngleRad);
  const clamped = Math.max(-1, Math.min(1, cosZenith));
  return 90 - Math.acos(clamped) * RAD_TO_DEG;
}

export function solarPhaseFor(
  date: Date,
  latDeg: number = LAKE_KAWAGUCHI_LAT,
  lonDeg: number = LAKE_KAWAGUCHI_LON,
): SolarPhase {
  const elevation = solarElevationDeg(date, latDeg, lonDeg);
  if (elevation > 8) {
    return "day";
  }
  if (elevation >= -12) {
    return "dusk";
  }
  return "night";
}

export function moonIlluminationFor(date: Date): { pct: number; label: string } {
  const daysSinceNew = (date.getTime() - KNOWN_NEW_MOON_MS) / MS_PER_DAY;
  const cyclePos = ((daysSinceNew % SYNODIC_MONTH_DAYS) + SYNODIC_MONTH_DAYS) % SYNODIC_MONTH_DAYS;
  const phaseFraction = cyclePos / SYNODIC_MONTH_DAYS;
  const illumination = (1 - Math.cos(2 * Math.PI * phaseFraction)) / 2;
  const pct = Math.max(0, Math.min(100, Math.round(illumination * 100)));

  let label: string;
  if (phaseFraction < 0.0625 || phaseFraction >= 0.9375) {
    label = "New Moon";
  } else if (phaseFraction < 0.1875) {
    label = "Waxing Crescent";
  } else if (phaseFraction < 0.3125) {
    label = "First Quarter";
  } else if (phaseFraction < 0.4375) {
    label = "Waxing Gibbous";
  } else if (phaseFraction < 0.5625) {
    label = "Full Moon";
  } else if (phaseFraction < 0.6875) {
    label = "Waning Gibbous";
  } else if (phaseFraction < 0.8125) {
    label = "Last Quarter";
  } else {
    label = "Waning Crescent";
  }

  return { pct, label };
}

function jstDayNumber(date: Date): number {
  return Math.floor((date.getTime() + JST_OFFSET_MS) / MS_PER_DAY);
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export function formatJstHour(
  date: Date,
  anchorDate: Date,
): { jstTime: string; dayLabel: string; jstLabel: string; hourJst: number } {
  const shifted = new Date(date.getTime() + JST_OFFSET_MS);
  const hourJst = shifted.getUTCHours();
  const jstTime = `${String(hourJst).padStart(2, "0")}:00`;
  const dayDiff = jstDayNumber(date) - jstDayNumber(anchorDate);

  let dayLabel: string;
  if (dayDiff === 0) {
    dayLabel = "Today";
  } else if (dayDiff === 1) {
    dayLabel = "Tomorrow";
  } else {
    dayLabel = WEEKDAYS[shifted.getUTCDay()] ?? "Day";
  }

  return {
    jstTime,
    dayLabel,
    jstLabel: `${dayLabel} ${jstTime} JST`,
    hourJst,
  };
}
