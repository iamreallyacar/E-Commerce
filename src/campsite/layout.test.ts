import { describe, expect, it } from "vitest";
import {
  GROUND_BOUNDS,
  STARTER_LAYOUTS,
  TABLE_BOUNDS,
  clampToZone,
  defaultZoneForProduct,
  gearLightSpecFor,
  moveItemBy,
  normalizeRotationDeg,
  resolveLightingPreset,
  suggestPlacementPosition,
  switchItemZone,
} from "./layout";

describe("campsite layout helpers", () => {
  it("routes small tabletop gear to table and large gear to ground", () => {
    expect(defaultZoneForProduct("prod-titanium-mug")).toBe("table");
    expect(defaultZoneForProduct("prod-led-lantern")).toBe("table");
    expect(defaultZoneForProduct("prod-fuji-dome-tent")).toBe("ground");
    expect(defaultZoneForProduct("prod-motoko-tarp")).toBe("ground");
  });

  it("clamps movement within zone bounds", () => {
    const ground = clampToZone("ground", 99, -99);
    expect(ground.x).toBe(GROUND_BOUNDS.maxX);
    expect(ground.z).toBe(GROUND_BOUNDS.minZ);

    const table = clampToZone("table", -99, 99);
    expect(table.x).toBe(TABLE_BOUNDS.minX);
    expect(table.z).toBe(TABLE_BOUNDS.maxZ);

    const moved = moveItemBy(
      { instanceId: "1", productId: "prod-titanium-mug", zone: "table", x: TABLE_BOUNDS.maxX, z: TABLE_BOUNDS.minZ, rotationYDeg: 0 },
      2,
      -2,
    );
    expect(moved.x).toBe(TABLE_BOUNDS.maxX);
    expect(moved.z).toBe(TABLE_BOUNDS.minZ);
  });

  it("normalizes rotation to [0, 359]", () => {
    expect(normalizeRotationDeg(-45)).toBe(315);
    expect(normalizeRotationDeg(405)).toBe(45);
    expect(normalizeRotationDeg(360)).toBe(0);
    expect(normalizeRotationDeg(Number.NaN)).toBe(0);
  });

  it("switches zone and keeps coordinates inside target bounds", () => {
    const switched = switchItemZone(
      { instanceId: "1", productId: "prod-led-lantern", zone: "ground", x: 3.2, z: 2.4, rotationYDeg: 90 },
      "table",
    );
    expect(switched.zone).toBe("table");
    expect(switched.x).toBeGreaterThanOrEqual(TABLE_BOUNDS.minX);
    expect(switched.x).toBeLessThanOrEqual(TABLE_BOUNDS.maxX);
    expect(switched.z).toBeGreaterThanOrEqual(TABLE_BOUNDS.minZ);
    expect(switched.z).toBeLessThanOrEqual(TABLE_BOUNDS.maxZ);
  });

  it("suggests non-overlapping placement slots", () => {
    const first = suggestPlacementPosition("ground", []);
    const second = suggestPlacementPosition("ground", [
      { instanceId: "1", productId: "prod-fuji-dome-tent", zone: "ground", x: first.x, z: first.z, rotationYDeg: 0 },
    ]);
    expect(Math.hypot(second.x - first.x, second.z - first.z)).toBeGreaterThan(0.5);
  });

  it("maps weather mood and Day/Night override to campsite lighting", () => {
    const day = resolveLightingPreset("starlit-night", "day");
    expect(day.effectiveMood).toBe("clear-day");
    expect(day.isNightLike).toBe(false);
    expect(day.gearLightScale).toBe(0);

    const night = resolveLightingPreset("clear-day", "night");
    expect(night.effectiveMood).toBe("starlit-night");
    expect(night.isNightLike).toBe(true);
    expect(night.gearLightScale).toBeGreaterThan(1);
    expect(night.showStars).toBe(true);

    const rain = resolveLightingPreset("rain", "weather");
    expect(rain.effectiveMood).toBe("rain");
    expect(rain.showRain).toBe(true);
  });

  it("provides light specs for emissive lighting gear", () => {
    expect(gearLightSpecFor("prod-led-lantern")).not.toBeNull();
    expect(gearLightSpecFor("prod-candle-lantern")).not.toBeNull();
    expect(gearLightSpecFor("prod-trail-headlamp")).not.toBeNull();
    expect(gearLightSpecFor("prod-mini-beacon")).not.toBeNull();
    expect(gearLightSpecFor("prod-string-lights")).not.toBeNull();
    expect(gearLightSpecFor("prod-titanium-mug")).toBeNull();
  });

  it("starter layouts only place items within their declared zone bounds", () => {
    for (const starter of STARTER_LAYOUTS) {
      expect(starter.items.length).toBeGreaterThan(0);
      for (const item of starter.items) {
        const clamped = clampToZone(item.zone, item.x, item.z);
        expect(item.x).toBeCloseTo(clamped.x, 5);
        expect(item.z).toBeCloseTo(clamped.z, 5);
      }
    }
  });
});
