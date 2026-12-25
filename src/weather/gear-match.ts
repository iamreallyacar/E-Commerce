import type { WeatherHour } from "./types";

export const WEATHER_TAGS = [
  "rain",
  "stargazing",
  "cold-night",
  "clear-day",
  "wind",
] as const;

export type WeatherTag = (typeof WEATHER_TAGS)[number];

export const MIN_TEMP_RATING_C = -40;
export const MAX_TEMP_RATING_C = 40;

const WEATHER_TAG_SET = new Set<string>(WEATHER_TAGS);

export function isWeatherTag(value: string): value is WeatherTag {
  return WEATHER_TAG_SET.has(value);
}

export function weatherTagLabel(tag: string): string {
  switch (tag) {
    case "rain":
      return "Rain";
    case "stargazing":
      return "Stargazing";
    case "cold-night":
      return "Cold night";
    case "clear-day":
      return "Clear day";
    case "wind":
      return "Wind";
    default:
      return tag;
  }
}

export function normalizeWeatherTags(raw: readonly string[]): {
  tags: WeatherTag[];
  invalid: string[];
} {
  const tags: WeatherTag[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const trimmed = item.trim().toLowerCase();
    if (trimmed.length === 0) {
      continue;
    }
    if (!isWeatherTag(trimmed)) {
      if (!invalid.includes(trimmed)) {
        invalid.push(trimmed);
      }
      continue;
    }
    if (!seen.has(trimmed)) {
      seen.add(trimmed);
      tags.push(trimmed);
    }
  }
  return { tags, invalid };
}

export interface WeatherMatchableProduct {
  id: string;
  weatherTags: readonly string[];
  tempRatingC: number | null;
  available: number;
}

export interface WeatherGearPick<T extends WeatherMatchableProduct> {
  product: T;
  score: number;
  reason: string;
}

export function pickGearForHour<T extends WeatherMatchableProduct>(
  products: readonly T[],
  hour: WeatherHour,
  limit = 4,
): WeatherGearPick<T>[] {
  if (limit <= 0) {
    return [];
  }

  const isRainy = hour.mood === "rain" || hour.precipitationMm >= 0.2;
  const isStarlit = hour.mood === "starlit-night";
  const isClearSky = hour.cloudCoverPct <= 55;
  const isCold = hour.temperatureC <= 10;
  const isChilly = hour.temperatureC <= 14;
  const isWindy = hour.windSpeedMs >= 5;
  const isClearDay = hour.mood === "clear-day";
  const isDusk = hour.mood === "dusk";
  const tempDisplay = Math.round(hour.temperatureC);

  const scored: WeatherGearPick<T>[] = [];

  for (const product of products) {
    if (product.available <= 0) {
      continue;
    }

    const tags = new Set(product.weatherTags);
    const hasTemp = product.tempRatingC !== null;
    if (tags.size === 0 && !hasTemp) {
      continue;
    }

    let score = 0;
    let bestReasonWeight = 0;
    let reason = "";

    const considerReason = (weight: number, text: string) => {
      if (weight > bestReasonWeight) {
        bestReasonWeight = weight;
        reason = text;
      }
    };

    if (isRainy && tags.has("rain")) {
      score += 80;
      considerReason(80, "Built for rain and wet camp");
    }

    if (isStarlit && tags.has("stargazing")) {
      const bonus = isClearSky ? 64 : 48;
      score += bonus;
      considerReason(
        bonus,
        isClearSky ? "Ideal for clear stargazing skies" : "Ready for dark-sky camp nights",
      );
    }

    if (isClearDay && tags.has("clear-day")) {
      score += 72;
      considerReason(72, "Suited for clear Fuji daylight");
    }

    if (isDusk && (tags.has("stargazing") || tags.has("clear-day"))) {
      score += 56;
      considerReason(
        56,
        tags.has("stargazing") ? "Great transition into dusk" : "Handy for lakeside dusk",
      );
    }

    if (isWindy && tags.has("wind")) {
      score += 36;
      considerReason(36, `Wind-ready for ${hour.windSpeedMs.toFixed(1)} m/s breeze`);
    }

    const coldRelevant = (isCold && !isClearDay) || (isStarlit && isChilly);
    if (coldRelevant && tags.has("cold-night")) {
      score += 32;
      considerReason(32, `Warm layer for ${String(tempDisplay)}°C air`);
    }

    const tempRelevant = !isClearDay && (isCold || ((isStarlit || isDusk) && hour.temperatureC <= 12));
    if (hasTemp && product.tempRatingC !== null && tempRelevant) {
      if (product.tempRatingC <= hour.temperatureC) {
        const margin = hour.temperatureC - product.tempRatingC;
        const tempScore = margin <= 12 ? 38 : 20;
        const reasonWeight = margin <= 12 && isStarlit ? 66 : tempScore;
        score += tempScore;
        considerReason(
          reasonWeight,
          `Rated to ${String(product.tempRatingC)}°C for ${String(tempDisplay)}°C air`,
        );
      }
    }

    if (score > 0 && reason.length > 0) {
      scored.push({ product, score, reason });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.product.id.localeCompare(b.product.id));
  return scored.slice(0, limit);
}

export function weatherPicksHeading(mood: WeatherHour["mood"], isLive: boolean): string {
  const when = isLive ? "right now" : "at this forecast hour";
  switch (mood) {
    case "rain":
      return `Rain-ready gear ${when}`;
    case "starlit-night":
      return `Stargazing & cold-night picks ${when}`;
    case "dusk":
      return `Dusk camp picks ${when}`;
    case "clear-day":
      return `Clear-day picks ${when}`;
  }
}
