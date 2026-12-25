"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { yen } from "@/pages-support/showing";
import {
  pickGearForHour,
  weatherPicksHeading,
  weatherTagLabel,
} from "@/weather/gear-match";
import type { WeatherForecast, WeatherHour } from "@/weather/types";

const STORAGE_KEY = "hoshizora_weather_offset_v1";
const OFFSET_EVENT = "hoshizora:weather-offset-storage";

export interface WeatherPickCandidate {
  id: string;
  name: string;
  minPrice: number;
  hasMultiplePrices: boolean;
  firstPicture: string | null;
  weatherTags: string[];
  tempRatingC: number | null;
  available: number;
}

function subscribeOffset(callback: () => void): () => void {
  window.addEventListener(OFFSET_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(OFFSET_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function readStoredOffset(): number {
  try {
    const saved = window.sessionStorage.getItem(STORAGE_KEY);
    if (saved === null) return 0;
    const parsed = Number(saved);
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

function readServerOffset(): number {
  return 0;
}

function clampOffset(raw: number, length: number): number {
  if (!Number.isFinite(raw) || length <= 0) return 0;
  return Math.max(0, Math.min(length - 1, Math.round(raw)));
}

export function WeatherGearPicks({
  forecast,
  candidates,
}: {
  forecast: WeatherForecast;
  candidates: WeatherPickCandidate[];
}) {
  const storedOffset = useSyncExternalStore(subscribeOffset, readStoredOffset, readServerOffset);
  const offset = clampOffset(storedOffset, forecast.hours.length);
  const [syncedHour, setSyncedHour] = useState<WeatherHour | null>(null);

  useEffect(() => {
    const onWeatherChange = (event: Event) => {
      const detail = (event as CustomEvent<{ hour?: WeatherHour } | null>).detail;
      if (detail?.hour !== undefined) {
        setSyncedHour(detail.hour);
      }
    };
    window.addEventListener("hoshizora:weather-change", onWeatherChange);
    return () => {
      window.removeEventListener("hoshizora:weather-change", onWeatherChange);
    };
  }, []);

  const activeHour: WeatherHour | undefined = useMemo(
    () => syncedHour ?? forecast.hours[offset] ?? forecast.hours[0],
    [syncedHour, forecast.hours, offset],
  );

  const picks = useMemo(() => {
    if (activeHour === undefined) return [];
    return pickGearForHour(candidates, activeHour, 4);
  }, [candidates, activeHour]);

  if (activeHour === undefined || picks.length === 0) {
    return null;
  }

  const isLive = offset === 0;

  return (
    <section
      aria-label="Weather-matched gear picks"
      data-testid="weather-gear-picks"
      data-weather-picks-mood={activeHour.mood}
      className="brand-card mb-6 overflow-hidden border-forest/25 p-4 sm:p-5"
    >
      <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold tracking-tight text-foreground" data-testid="weather-picks-heading">
            {weatherPicksHeading(activeHour.mood, isLive)}
          </h2>
          <span className="brand-badge brand-badge-forest tabular-nums text-[11px]" data-testid="weather-picks-condition">
            {activeHour.conditionLabel} · {Math.round(activeHour.temperatureC)}°C
          </span>
        </div>
        <span className="text-xs tabular-nums text-ink-muted">
          Lake Kawaguchi · {activeHour.jstLabel}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {picks.map(({ product, reason }) => (
          <Link
            key={product.id}
            href={`/products/${product.id}`}
            aria-label={product.name}
            data-testid="weather-pick-card"
            className="group flex h-full flex-col gap-2.5 rounded-lg border border-border-subtle bg-surface-subtle/40 p-2.5 transition-colors hover:border-forest/50 hover:bg-surface-subtle/80"
          >
            <div className="flex items-start gap-2.5">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-surface-subtle">
                {product.firstPicture !== null ? (
                  product.firstPicture.startsWith("/") ? (
                    <Image
                      src={product.firstPicture}
                      alt=""
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  ) : (
                    <img
                      src={product.firstPicture}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  )
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[10px] text-ink-subtle">
                    No img
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-xs font-semibold text-foreground group-hover:text-forest">
                  {product.name}
                </p>
                <p className="mt-0.5 tabular-nums text-xs font-medium text-ink-muted">
                  {product.hasMultiplePrices ? `from ${yen(product.minPrice)}` : yen(product.minPrice)}
                </p>
              </div>
            </div>
            <div className="mt-auto space-y-1.5">
              <p className="text-[11px] font-medium text-forest" data-testid="weather-pick-reason">
                {reason}
              </p>
              {(product.weatherTags.length > 0 || product.tempRatingC !== null) && (
                <div className="flex flex-wrap gap-1">
                  {product.weatherTags.slice(0, 2).map((tag) => (
                    <span key={tag} className="brand-badge brand-badge-indigo text-[10px]">
                      {weatherTagLabel(tag)}
                    </span>
                  ))}
                  {product.tempRatingC !== null && (
                    <span className="brand-badge brand-badge-forest tabular-nums text-[10px]">
                      {String(product.tempRatingC)}°C
                    </span>
                  )}
                </div>
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
