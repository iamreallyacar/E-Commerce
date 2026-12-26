import { now } from "@/environment/clock";
import { formatJstHour, moonIlluminationFor, roundToUtcHour, solarPhaseFor } from "./astronomy";
import { classifyMood, describeWeatherCode } from "./mood";
import {
  FORECAST_HOURS,
  LAKE_KAWAGUCHI_LAT,
  LAKE_KAWAGUCHI_LON,
  LAKE_KAWAGUCHI_TIMEZONE,
  type WeatherForecast,
  type WeatherHour,
} from "./types";

const CACHE_TTL_MS = 15 * 60 * 1000;
const FETCH_TIMEOUT_MS = 2500;
const MS_PER_HOUR = 3_600_000;

const OPEN_METEO_URL =
  `https://api.open-meteo.com/v1/forecast` +
  `?latitude=${String(LAKE_KAWAGUCHI_LAT)}` +
  `&longitude=${String(LAKE_KAWAGUCHI_LON)}` +
  `&hourly=temperature_2m,precipitation,cloud_cover,wind_speed_10m,weather_code` +
  `&wind_speed_unit=ms&timezone=${encodeURIComponent(LAKE_KAWAGUCHI_TIMEZONE)}&forecast_days=3`;

interface CacheEntry {
  anchorMs: number;
  expiresAtMs: number;
  forecast: WeatherForecast;
}

let cachedEntry: CacheEntry | null = null;

export function clearWeatherCache(): void {
  cachedEntry = null;
}

function buildHour(
  date: Date,
  anchorDate: Date,
  offsetHours: number,
  temperatureC: number,
  precipitationMm: number,
  cloudCoverPct: number,
  windSpeedMs: number,
  weatherCode: number,
): WeatherHour {
  const safeTemp = Math.round(temperatureC * 10) / 10;
  const safePrecip = Math.max(0, Math.round(precipitationMm * 10) / 10);
  const safeCloud = Math.max(0, Math.min(100, Math.round(cloudCoverPct)));
  const safeWind = Math.max(0, Math.round(windSpeedMs * 10) / 10);
  const solarPhase = solarPhaseFor(date);
  const moon = moonIlluminationFor(date);
  const { jstTime, dayLabel, jstLabel, hourJst } = formatJstHour(date, anchorDate);
  const mood = classifyMood({
    precipitationMm: safePrecip,
    weatherCode,
    cloudCoverPct: safeCloud,
    windSpeedMs: safeWind,
    solarPhase,
  });

  return {
    offsetHours,
    isoTime: date.toISOString(),
    jstTime,
    dayLabel,
    jstLabel,
    hourJst,
    temperatureC: safeTemp,
    precipitationMm: safePrecip,
    cloudCoverPct: safeCloud,
    windSpeedMs: safeWind,
    weatherCode,
    conditionLabel: describeWeatherCode(weatherCode),
    solarPhase,
    moonIlluminationPct: moon.pct,
    moonPhaseLabel: moon.label,
    mood,
  };
}

export function buildFallbackForecast(anchorTime: Date): WeatherForecast {
  const anchor = roundToUtcHour(anchorTime);
  const hours: WeatherHour[] = [];
  const monthJst = new Date(anchor.getTime() + 9 * MS_PER_HOUR).getUTCMonth();
  const baseTemp = monthJst >= 5 && monthJst <= 8 ? 19 : monthJst >= 10 || monthJst <= 2 ? 4 : 11;

  for (let offset = 0; offset < FORECAST_HOURS; offset += 1) {
    const date = new Date(anchor.getTime() + offset * MS_PER_HOUR);
    const jstHour = new Date(date.getTime() + 9 * MS_PER_HOUR).getUTCHours();
    const diurnal = Math.sin(((jstHour - 8) / 24) * 2 * Math.PI) * 5.5;
    const isRainBand = offset >= 14 && offset <= 19;
    const precipitationMm = isRainBand ? 1.2 + ((offset - 14) % 3) * 0.8 : 0;
    const cloudCoverPct = isRainBand ? 88 : Math.max(8, Math.min(48, 22 + Math.round(Math.sin(offset * 0.4) * 14)));
    const windSpeedMs = isRainBand ? 4.8 + (offset % 2) * 1.1 : 2.1 + (offset % 4) * 0.5;
    const weatherCode = isRainBand ? (precipitationMm >= 2 ? 63 : 61) : cloudCoverPct > 35 ? 2 : cloudCoverPct > 20 ? 1 : 0;
    const temperatureC = baseTemp + diurnal - (isRainBand ? 1.5 : 0);

    hours.push(
      buildHour(
        date,
        anchor,
        offset,
        temperatureC,
        precipitationMm,
        cloudCoverPct,
        windSpeedMs,
        weatherCode,
      ),
    );
  }

  return {
    location: "Lake Kawaguchi",
    latitude: LAKE_KAWAGUCHI_LAT,
    longitude: LAKE_KAWAGUCHI_LON,
    timezone: LAKE_KAWAGUCHI_TIMEZONE,
    source: "fallback",
    fetchedAt: anchor.toISOString(),
    hours,
  };
}

interface OpenMeteoHourly {
  time?: unknown;
  temperature_2m?: unknown;
  precipitation?: unknown;
  cloud_cover?: unknown;
  wind_speed_10m?: unknown;
  weather_code?: unknown;
}

function asNumberArray(value: unknown): number[] | null {
  if (!Array.isArray(value)) return null;
  const nums: number[] = [];
  for (const item of value) {
    if (typeof item !== "number" || !Number.isFinite(item)) return null;
    nums.push(item);
  }
  return nums;
}

function parseJstIso(value: unknown): Date | null {
  if (typeof value !== "string") return null;
  const normalized = value.length === 16 ? `${value}:00+09:00` : `${value}+09:00`;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function parseOpenMeteoForecast(
  payload: unknown,
  anchorTime: Date,
): WeatherForecast | null {
  if (typeof payload !== "object" || payload === null) return null;
  const rawHourly = (payload as { hourly?: unknown }).hourly;
  if (typeof rawHourly !== "object" || rawHourly === null) return null;
  const hourly = rawHourly as OpenMeteoHourly;

  const times = Array.isArray(hourly.time) ? hourly.time : null;
  const temps = asNumberArray(hourly.temperature_2m);
  const precips = asNumberArray(hourly.precipitation);
  const clouds = asNumberArray(hourly.cloud_cover);
  const winds = asNumberArray(hourly.wind_speed_10m);
  const codes = asNumberArray(hourly.weather_code);

  if (
    times === null ||
    temps === null ||
    precips === null ||
    clouds === null ||
    winds === null ||
    codes === null
  ) {
    return null;
  }

  const len = Math.min(times.length, temps.length, precips.length, clouds.length, winds.length, codes.length);
  const anchor = roundToUtcHour(anchorTime);
  const anchorMs = anchor.getTime();
  const hours: WeatherHour[] = [];

  for (let i = 0; i < len && hours.length < FORECAST_HOURS; i += 1) {
    const parsedTime = parseJstIso(times[i]);
    if (parsedTime === null || parsedTime.getTime() < anchorMs) {
      continue;
    }
    const temp = temps[i];
    const precip = precips[i];
    const cloud = clouds[i];
    const wind = winds[i];
    const code = codes[i];
    if (
      temp === undefined ||
      precip === undefined ||
      cloud === undefined ||
      wind === undefined ||
      code === undefined
    ) {
      return null;
    }
    hours.push(
      buildHour(
        parsedTime,
        anchor,
        hours.length,
        temp,
        precip,
        cloud,
        wind,
        Math.round(code),
      ),
    );
  }

  if (hours.length < FORECAST_HOURS) {
    return null;
  }

  return {
    location: "Lake Kawaguchi",
    latitude: LAKE_KAWAGUCHI_LAT,
    longitude: LAKE_KAWAGUCHI_LON,
    timezone: LAKE_KAWAGUCHI_TIMEZONE,
    source: "live",
    fetchedAt: anchor.toISOString(),
    hours,
  };
}

const FAILURE_CACHE_TTL_MS = 60 * 1000;

let inFlightLiveFetch: { anchorMs: number; promise: Promise<WeatherForecast> } | null = null;

export interface GetForecastOptions {
  fetchImpl?: typeof fetch;
  forceOffline?: boolean;
  clockNow?: Date;
}

export async function getLakeKawaguchiForecast(
  options: GetForecastOptions = {},
): Promise<WeatherForecast> {
  const current = options.clockNow ?? now();
  const currentMs = current.getTime();
  const anchorMs = roundToUtcHour(current).getTime();
  const offline = options.forceOffline ?? process.env.WEATHER_MODE === "offline";

  if (
    cachedEntry !== null &&
    cachedEntry.anchorMs === anchorMs &&
    currentMs < cachedEntry.expiresAtMs &&
    (offline ? cachedEntry.forecast.source === "fallback" : cachedEntry.forecast.source === "live")
  ) {
    return cachedEntry.forecast;
  }

  if (offline) {
    const fallback = buildFallbackForecast(current);
    cachedEntry = {
      anchorMs,
      expiresAtMs: currentMs + CACHE_TTL_MS,
      forecast: fallback,
    };
    return fallback;
  }

  if (options.fetchImpl === undefined && inFlightLiveFetch !== null && inFlightLiveFetch.anchorMs === anchorMs) {
    return inFlightLiveFetch.promise;
  }

  const runLiveFetch = async (): Promise<WeatherForecast> => {
    const fetchFn = options.fetchImpl ?? fetch;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
    }, FETCH_TIMEOUT_MS);

    try {
      const response = await fetchFn(OPEN_METEO_URL, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      if (response.ok) {
        const json: unknown = await response.json();
        const parsed = parseOpenMeteoForecast(json, current);
        if (parsed !== null) {
          cachedEntry = {
            anchorMs,
            expiresAtMs: currentMs + CACHE_TTL_MS,
            forecast: parsed,
          };
          return parsed;
        }
        console.warn("Lake Kawaguchi weather upstream returned unparseable payload; using fallback.");
      } else {
        console.warn(`Lake Kawaguchi weather upstream returned HTTP ${String(response.status)}; using fallback.`);
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`Lake Kawaguchi weather upstream fetch failed (${reason}); using fallback.`);
    } finally {
      clearTimeout(timer);
    }

    const fallback = buildFallbackForecast(current);
    cachedEntry = {
      anchorMs,
      expiresAtMs: currentMs + FAILURE_CACHE_TTL_MS,
      forecast: fallback,
    };
    return fallback;
  };

  if (options.fetchImpl === undefined) {
    const promise = runLiveFetch().finally(() => {
      if (inFlightLiveFetch?.promise === promise) {
        inFlightLiveFetch = null;
      }
    });
    inFlightLiveFetch = { anchorMs, promise };
    return promise;
  }

  return runLiveFetch();
}
