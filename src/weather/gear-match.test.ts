import { describe, expect, it } from "vitest";
import {
  normalizeWeatherTags,
  pickGearForHour,
  type WeatherHour,
  type WeatherMatchableProduct,
} from "./index";

function makeHour(overrides: Partial<WeatherHour> = {}): WeatherHour {
  return {
    offsetHours: 0,
    isoTime: "2026-10-15T12:00:00.000Z",
    jstTime: "2026-10-15T21:00",
    dayLabel: "Thu",
    jstLabel: "Thu 21:00 JST",
    hourJst: 21,
    temperatureC: 8,
    precipitationMm: 0,
    cloudCoverPct: 10,
    windSpeedMs: 2,
    weatherCode: 0,
    conditionLabel: "Clear",
    solarPhase: "night",
    moonIlluminationPct: 25,
    moonPhaseLabel: "Waxing crescent",
    mood: "starlit-night",
    ...overrides,
  };
}

const SAMPLE_GEAR: WeatherMatchableProduct[] = [
  { id: "rain-shell", weatherTags: ["rain", "wind"], tempRatingC: null, available: 5 },
  { id: "down-bag", weatherTags: ["cold-night", "stargazing"], tempRatingC: -2, available: 4 },
  { id: "headlamp", weatherTags: ["stargazing", "rain"], tempRatingC: null, available: 10 },
  { id: "daypack", weatherTags: ["clear-day"], tempRatingC: null, available: 6 },
  { id: "no-tags", weatherTags: [], tempRatingC: null, available: 12 },
  { id: "sold-out-rain", weatherTags: ["rain"], tempRatingC: null, available: 0 },
];

describe("normalizeWeatherTags", () => {
  it("deduplicates and normalizes valid tags while reporting invalid ones", () => {
    const result = normalizeWeatherTags(["Rain", " rain ", "cold-night", "blizzard"]);
    expect(result.tags).toEqual(["rain", "cold-night"]);
    expect(result.invalid).toEqual(["blizzard"]);
  });
});

describe("pickGearForHour", () => {
  it("prioritizes rain-ready available gear during rain and excludes sold-out or untagged items", () => {
    const picks = pickGearForHour(
      SAMPLE_GEAR,
      makeHour({ mood: "rain", precipitationMm: 2.5, weatherCode: 63, solarPhase: "day", temperatureC: 16 }),
      4,
    );
    const ids = picks.map((p) => p.product.id);
    expect(ids[0]).toBe("headlamp");
    expect(ids[1]).toBe("rain-shell");
    expect(ids).not.toContain("sold-out-rain");
    expect(ids).not.toContain("no-tags");
    expect(picks[0]?.reason.toLowerCase()).toContain("rain");
  });

  it("prioritizes stargazing and temperature-matched cold-night gear on clear cold nights", () => {
    const picks = pickGearForHour(
      SAMPLE_GEAR,
      makeHour({ mood: "starlit-night", cloudCoverPct: 12, temperatureC: 4, solarPhase: "night" }),
      4,
    );
    expect(picks[0]?.product.id).toBe("down-bag");
    expect(picks[0]?.reason).toContain("-2°C");
    expect(picks.map((p) => p.product.id)).toContain("headlamp");
  });

  it("prioritizes clear-day gear during sunny afternoons", () => {
    const picks = pickGearForHour(
      SAMPLE_GEAR,
      makeHour({ mood: "clear-day", solarPhase: "day", temperatureC: 19, cloudCoverPct: 15 }),
      4,
    );
    expect(picks.map((p) => p.product.id)).toContain("daypack");
  });
});
