"use client";

import { usePathname } from "next/navigation";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { WeatherForecast, WeatherHour, WeatherMood } from "@/weather/types";

const STORAGE_KEY = "hoshizora_weather_offset_v1";
const OFFSET_EVENT = "hoshizora:weather-offset-storage";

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

function subscribeNoop(): () => void {
  return () => {
    void 0;
  };
}

function moodDisplayLabel(mood: WeatherMood): string {
  switch (mood) {
    case "clear-day":
      return "Clear day";
    case "rain":
      return "Rain";
    case "dusk":
      return "Dusk";
    case "starlit-night":
      return "Starlit night";
  }
}

function moodIcon(mood: WeatherMood): string {
  switch (mood) {
    case "clear-day":
      return "☀";
    case "rain":
      return "☂";
    case "dusk":
      return "◐";
    case "starlit-night":
      return "✦";
  }
}

function clampOffset(raw: number, length: number): number {
  if (!Number.isFinite(raw) || length <= 0) return 0;
  return Math.max(0, Math.min(length - 1, Math.round(raw)));
}

function shouldHideBar(pathname: string | null): boolean {
  if (pathname === null) return false;
  return pathname.startsWith("/staff");
}

function WeatherAmbient({ mood }: { mood: WeatherMood }) {
  if (mood === "rain") {
    return (
      <div
        aria-hidden="true"
        data-testid="weather-ambient"
        data-ambient-mood="rain"
        className="weather-ambient-rain pointer-events-none fixed inset-0 z-0"
      />
    );
  }
  if (mood === "starlit-night") {
    return (
      <div
        aria-hidden="true"
        data-testid="weather-ambient"
        data-ambient-mood="starlit-night"
        className="weather-ambient-stars pointer-events-none fixed inset-0 z-0"
      />
    );
  }
  if (mood === "dusk") {
    return (
      <div
        aria-hidden="true"
        data-testid="weather-ambient"
        data-ambient-mood="dusk"
        className="weather-ambient-dusk pointer-events-none fixed inset-0 z-0"
      />
    );
  }
  return null;
}

export function WeatherBar({ forecast }: { forecast: WeatherForecast }) {
  const pathname = usePathname();
  const isStaff = shouldHideBar(pathname);
  const maxOffset = Math.max(0, forecast.hours.length - 1);
  const storedOffset = useSyncExternalStore(subscribeOffset, readStoredOffset, readServerOffset);
  const hydrated = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const offset = clampOffset(storedOffset, forecast.hours.length);

  const activeHour: WeatherHour | undefined = useMemo(
    () => forecast.hours[offset] ?? forecast.hours[0],
    [forecast.hours, offset],
  );

  const activeMood: WeatherMood = isStaff ? "clear-day" : (activeHour?.mood ?? "clear-day");

  useEffect(() => {
    document.documentElement.dataset.weatherMood = activeMood;
    if (activeHour !== undefined) {
      window.dispatchEvent(
        new CustomEvent("hoshizora:weather-change", {
          detail: { hour: activeHour, isLive: offset === 0, mood: activeMood },
        }),
      );
    }
  }, [activeHour, activeMood, offset]);

  function handleOffsetChange(nextRaw: number) {
    const clamped = clampOffset(nextRaw, forecast.hours.length);
    try {
      if (clamped === 0) {
        window.sessionStorage.removeItem(STORAGE_KEY);
      } else {
        window.sessionStorage.setItem(STORAGE_KEY, String(clamped));
      }
    } catch {
      void 0;
    }
    window.dispatchEvent(new Event(OFFSET_EVENT));
  }

  if (isStaff || activeHour === undefined) {
    return null;
  }

  const isLive = offset === 0;

  return (
    <>
      <WeatherAmbient mood={activeMood} />
      <section
        aria-label="Lake Kawaguchi weather and 48-hour time machine"
        data-testid="weather-bar"
        data-weather-mood={activeMood}
        data-hydrated={hydrated ? "true" : "false"}
        className="weather-bar relative z-10 border-b border-border bg-surface/90 backdrop-blur-sm"
      >
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-8">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              <span aria-hidden="true">{moodIcon(activeMood)}</span>
              <span>Lake Kawaguchi</span>
            </span>
            <span className="tabular-nums font-semibold text-foreground" data-testid="weather-temp">
              {Math.round(activeHour.temperatureC)}°C
            </span>
            <span className="text-ink-muted" data-testid="weather-summary">
              {activeHour.conditionLabel}
              {activeHour.precipitationMm >= 0.2 ? ` · ${activeHour.precipitationMm.toFixed(1)}mm` : ""}
            </span>
            <span className="text-ink-muted" data-testid="weather-moon">
              {activeHour.moonPhaseLabel} ({activeHour.moonIlluminationPct}%)
            </span>
            <span className="tabular-nums text-ink-muted" data-testid="weather-jst-hour">
              {activeHour.jstLabel}
            </span>
            <span className="brand-badge brand-badge-indigo" data-testid="weather-mood-badge">
              {moodDisplayLabel(activeMood)}
            </span>
            {forecast.source === "fallback" && (
              <span className="text-ink-subtle" title="Showing deterministic Fuji forecast">
                Offline forecast
              </span>
            )}
          </div>

          <div className="flex min-w-0 items-center gap-2.5 sm:shrink-0">
            <label htmlFor="weather-time-slider" className="sr-only">
              Forecast hour offset (0 to {maxOffset} hours from now)
            </label>
            <input
              id="weather-time-slider"
              data-testid="weather-time-slider"
              type="range"
              min={0}
              max={maxOffset}
              step={1}
              value={offset}
              onChange={(event) => {
                handleOffsetChange(Number(event.target.value));
              }}
              className="weather-slider w-full min-w-[120px] sm:w-36"
            />
            <span className="w-10 shrink-0 text-right tabular-nums text-xs font-medium text-ink-muted" data-testid="weather-offset-label">
              {isLive ? "Live" : `+${String(offset)}h`}
            </span>
            <button
              type="button"
              data-testid="weather-reset-live"
              disabled={isLive}
              onClick={() => {
                handleOffsetChange(0);
              }}
              className="shrink-0 cursor-pointer rounded-md border border-border bg-surface px-2 py-0.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-45"
            >
              Live
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
