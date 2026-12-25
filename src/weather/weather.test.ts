import { afterEach, describe, expect, it } from "vitest";
import {
  FORECAST_HOURS,
  WEATHER_MOODS,
  buildFallbackForecast,
  classifyMood,
  clearWeatherCache,
  getLakeKawaguchiForecast,
  moonIlluminationFor,
  parseOpenMeteoForecast,
  pickGearForHour,
  roundToUtcHour,
  solarPhaseFor,
} from "./index";

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

function makeOpenMeteoPayload(startMs: number, count: number) {
  const time: string[] = [];
  const temperature_2m: number[] = [];
  const precipitation: number[] = [];
  const cloud_cover: number[] = [];
  const wind_speed_10m: number[] = [];
  const weather_code: number[] = [];

  for (let i = 0; i < count; i += 1) {
    const jst = new Date(startMs + i * 3_600_000 + 9 * 3_600_000);
    const yyyy = String(jst.getUTCFullYear());
    const mm = String(jst.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(jst.getUTCDate()).padStart(2, "0");
    const hh = String(jst.getUTCHours()).padStart(2, "0");
    time.push(`${yyyy}-${mm}-${dd}T${hh}:00`);
    temperature_2m.push(6 + (i % 8));
    precipitation.push(i === 5 ? 1.4 : 0);
    cloud_cover.push(i === 5 ? 90 : 20);
    wind_speed_10m.push(2.5);
    weather_code.push(i === 5 ? 61 : 1);
  }

  return {
    hourly: {
      time,
      temperature_2m,
      precipitation,
      cloud_cover,
      wind_speed_10m,
      weather_code,
    },
  };
}

afterEach(() => {
  clearWeatherCache();
});

describe("Lake Kawaguchi astronomy", () => {
  it("classifies midday JST as day and midnight JST as night", () => {
    const middayJst = new Date("2026-06-21T03:00:00Z");
    const midnightJst = new Date("2026-06-21T15:00:00Z");
    expect(solarPhaseFor(middayJst)).toBe("day");
    expect(solarPhaseFor(midnightJst)).toBe("night");
  });

  it("produces expected moon illumination near new and full moons", () => {
    const newMoon = new Date("2000-01-06T18:14:00Z");
    const fullMoon = new Date(newMoon.getTime() + 14.765 * 86_400_000);
    expect(moonIlluminationFor(newMoon).pct).toBeLessThanOrEqual(2);
    expect(moonIlluminationFor(newMoon).label).toBe("New Moon");
    expect(moonIlluminationFor(fullMoon).pct).toBeGreaterThanOrEqual(98);
    expect(moonIlluminationFor(fullMoon).label).toBe("Full Moon");
  });
});

describe("Atmospheric mood engine", () => {
  it("prioritizes rain over dusk, night, and day", () => {
    expect(
      classifyMood({ precipitationMm: 0.5, weatherCode: 61, cloudCoverPct: 80, windSpeedMs: 3, solarPhase: "night" }),
    ).toBe("rain");
    expect(
      classifyMood({ precipitationMm: 0, weatherCode: 63, cloudCoverPct: 70, windSpeedMs: 3, solarPhase: "dusk" }),
    ).toBe("rain");
    expect(
      classifyMood({ precipitationMm: 0, weatherCode: 0, cloudCoverPct: 10, windSpeedMs: 2, solarPhase: "dusk" }),
    ).toBe("dusk");
    expect(
      classifyMood({ precipitationMm: 0, weatherCode: 0, cloudCoverPct: 10, windSpeedMs: 2, solarPhase: "night" }),
    ).toBe("starlit-night");
    expect(
      classifyMood({ precipitationMm: 0, weatherCode: 0, cloudCoverPct: 10, windSpeedMs: 2, solarPhase: "day" }),
    ).toBe("clear-day");
  });
});

describe("Lake Kawaguchi forecast service", () => {
  it("builds a deterministic 48-hour fallback forecast covering all four moods", () => {
    const anchor = new Date("2026-10-10T03:20:00Z");
    const first = buildFallbackForecast(anchor);
    const second = buildFallbackForecast(anchor);

    expect(first).toEqual(second);
    expect(first.source).toBe("fallback");
    expect(first.hours).toHaveLength(FORECAST_HOURS);

    const moods = new Set(first.hours.map((hour) => hour.mood));
    for (const mood of WEATHER_MOODS) {
      expect(moods.has(mood)).toBe(true);
    }

    for (let i = 1; i < first.hours.length; i += 1) {
      const prev = first.hours[i - 1];
      const curr = first.hours[i];
      if (prev === undefined || curr === undefined) {
        throw new Error(`Missing forecast hour at index ${String(i)}`);
      }
      const prevMs = Date.parse(prev.isoTime);
      const currMs = Date.parse(curr.isoTime);
      expect(currMs - prevMs).toBe(3_600_000);
      expect(curr.offsetHours).toBe(i);
    }
  });

  it("parses valid Open-Meteo payloads and rejects malformed ones", () => {
    const anchor = roundToUtcHour(new Date("2026-10-10T03:00:00Z"));
    const payload = makeOpenMeteoPayload(anchor.getTime(), 52);
    const parsed = parseOpenMeteoForecast(payload, anchor);

    expect(parsed).not.toBeNull();
    expect(parsed?.source).toBe("live");
    expect(parsed?.hours).toHaveLength(FORECAST_HOURS);
    expect(parsed?.hours[5]?.mood).toBe("rain");

    expect(parseOpenMeteoForecast({}, anchor)).toBeNull();
    expect(parseOpenMeteoForecast(makeOpenMeteoPayload(anchor.getTime(), 10), anchor)).toBeNull();
  });

  it("caches upstream responses within TTL and refreshes after TTL expires", async () => {
    const t0 = new Date("2026-10-10T03:05:00Z");
    const t1 = new Date("2026-10-10T03:15:00Z");
    const t2 = new Date("2026-10-10T03:25:00Z");
    let callCount = 0;

    const fakeFetch: typeof fetch = () => {
      callCount += 1;
      return Promise.resolve(
        new Response(JSON.stringify(makeOpenMeteoPayload(roundToUtcHour(t0).getTime(), 50)), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );
    };

    const first = await getLakeKawaguchiForecast({ fetchImpl: fakeFetch, forceOffline: false, clockNow: t0 });
    const cached = await getLakeKawaguchiForecast({ fetchImpl: fakeFetch, forceOffline: false, clockNow: t1 });
    const refreshed = await getLakeKawaguchiForecast({ fetchImpl: fakeFetch, forceOffline: false, clockNow: t2 });

    expect(first.source).toBe("live");
    expect(cached).toEqual(first);
    expect(refreshed.source).toBe("live");
    expect(callCount).toBe(2);
  });

  it("falls back deterministically when upstream fails", async () => {
    const anchor = new Date("2026-10-10T03:00:00Z");
    const failingFetch: typeof fetch = () => Promise.reject(new Error("network down"));

    const forecast = await getLakeKawaguchiForecast({
      fetchImpl: failingFetch,
      forceOffline: false,
      clockNow: anchor,
    });

    expect(forecast).toEqual(buildFallbackForecast(anchor));
  });

  it("fuzz-checks weather, astronomy, and mood invariants across 500 seeded cases", () => {
    const rng = createSeededRng(20261225);
    const validMoods = new Set<string>(WEATHER_MOODS);
    const baseMs = Date.UTC(2025, 0, 1, 0, 0, 0);

    for (let i = 0; i < 500; i += 1) {
      const randomMs = baseMs + Math.floor(rng() * 365 * 2 * 86_400_000);
      const date = new Date(randomMs);
      const solarPhase = solarPhaseFor(date);
      const moon = moonIlluminationFor(date);

      expect(["day", "dusk", "night"]).toContain(solarPhase);
      expect(moon.pct).toBeGreaterThanOrEqual(0);
      expect(moon.pct).toBeLessThanOrEqual(100);
      expect(moon.label.length).toBeGreaterThan(0);

      const precipitationMm = rng() < 0.25 ? rng() * 12 : 0;
      const weatherCode = rng() < 0.2 ? 61 : Math.floor(rng() * 4);
      const cloudCoverPct = rng() * 100;
      const windSpeedMs = rng() * 20;

      const mood = classifyMood({ precipitationMm, weatherCode, cloudCoverPct, windSpeedMs, solarPhase });
      expect(validMoods.has(mood)).toBe(true);
      if (precipitationMm >= 0.2 || weatherCode === 61) {
        expect(mood).toBe("rain");
      }
    }
  });

  it("does not return stale offline fallback cache when switching to online mode within TTL", async () => {
    clearWeatherCache();
    const anchor = new Date("2026-12-25T00:00:00Z");
    const offlineForecast = await getLakeKawaguchiForecast({ forceOffline: true, clockNow: anchor });
    expect(offlineForecast.source).toBe("fallback");

    let fetchCalls = 0;
    const fakeFetch: typeof fetch = () => {
      fetchCalls += 1;
      return Promise.resolve(new Response("{}", { status: 503 }));
    };
    await getLakeKawaguchiForecast({
      forceOffline: false,
      clockNow: new Date(anchor.getTime() + 60_000),
      fetchImpl: fakeFetch,
    });
    expect(fetchCalls).toBe(1);
  });

  it("picks rain gear in cold rain, clear-day gear in cool daylight, and avoids sub-zero gear on warm dusk", () => {
    const items = [
      { id: "p-rain-1", name: "Dome Tent", available: 5, weatherTags: ["rain", "wind"], tempRatingC: null },
      { id: "p-rain-2", name: "Hex Tarp", available: 5, weatherTags: ["rain"], tempRatingC: null },
      { id: "p-day-1", name: "Camp Chair", available: 5, weatherTags: ["clear-day"], tempRatingC: null },
      { id: "p-day-2", name: "Coffee Dripper", available: 5, weatherTags: ["clear-day"], tempRatingC: null },
      { id: "p-dusk-1", name: "Lantern", available: 5, weatherTags: ["stargazing"], tempRatingC: null },
      { id: "p-cold-1", name: "Insulated Pad", available: 5, weatherTags: ["cold-night"], tempRatingC: -5 },
      { id: "p-cold-2", name: "Sleeping Bag", available: 5, weatherTags: ["cold-night"], tempRatingC: -2 },
    ];

    const winter = buildFallbackForecast(new Date("2026-12-25T00:00:00Z"));
    const coldRain = winter.hours.find((h) => h.mood === "rain");
    expect(coldRain).toBeDefined();
    if (coldRain) {
      const picks = pickGearForHour(items, coldRain, 2);
      expect(picks.every((p) => p.product.weatherTags.includes("rain"))).toBe(true);
    }

    const coolDay = winter.hours.find((h) => h.mood === "clear-day" && h.temperatureC <= 10);
    expect(coolDay).toBeDefined();
    if (coolDay) {
      const picks = pickGearForHour(items, coolDay, 2);
      expect(picks.every((p) => p.product.weatherTags.includes("clear-day"))).toBe(true);
    }

    const summer = buildFallbackForecast(new Date("2026-07-15T00:00:00Z"));
    const warmDusk = summer.hours.find((h) => h.mood === "dusk");
    expect(warmDusk).toBeDefined();
    if (warmDusk) {
      const picks = pickGearForHour(items, warmDusk, 3);
      expect(picks.every((p) => !p.reason.includes("Rated to"))).toBe(true);
    }
  });
});
