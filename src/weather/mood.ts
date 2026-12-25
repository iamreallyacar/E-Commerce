import type { SolarPhase, WeatherMood } from "./types";

export interface MoodInput {
  precipitationMm: number;
  weatherCode: number;
  cloudCoverPct: number;
  windSpeedMs: number;
  solarPhase: SolarPhase;
}

export function isPrecipitationCode(code: number): boolean {
  return (
    (code >= 51 && code <= 67) ||
    (code >= 71 && code <= 77) ||
    (code >= 80 && code <= 86) ||
    (code >= 95 && code <= 99)
  );
}

export function classifyMood(input: MoodInput): WeatherMood {
  if (input.precipitationMm >= 0.2 || isPrecipitationCode(input.weatherCode)) {
    return "rain";
  }
  if (input.solarPhase === "dusk") {
    return "dusk";
  }
  if (input.solarPhase === "night") {
    return "starlit-night";
  }
  return "clear-day";
}

export function describeWeatherCode(code: number): string {
  if (code === 0) return "Clear";
  if (code === 1) return "Mainly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Mist";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 62) return "Light rain";
  if (code >= 63 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Rain showers";
  if (code >= 85 && code <= 86) return "Snow showers";
  if (code >= 95) return "Thunderstorm";
  return "Partly cloudy";
}

export function moodLabel(mood: WeatherMood): string {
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
