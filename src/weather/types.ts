export const LAKE_KAWAGUCHI_LAT = 35.5;
export const LAKE_KAWAGUCHI_LON = 138.76;
export const LAKE_KAWAGUCHI_TIMEZONE = "Asia/Tokyo";
export const FORECAST_HOURS = 48;

export const WEATHER_MOODS = ["clear-day", "rain", "dusk", "starlit-night"] as const;
export type WeatherMood = (typeof WEATHER_MOODS)[number];

export type SolarPhase = "day" | "dusk" | "night";

export interface WeatherHour {
  offsetHours: number;
  isoTime: string;
  jstTime: string;
  dayLabel: string;
  jstLabel: string;
  hourJst: number;
  temperatureC: number;
  precipitationMm: number;
  cloudCoverPct: number;
  windSpeedMs: number;
  weatherCode: number;
  conditionLabel: string;
  solarPhase: SolarPhase;
  moonIlluminationPct: number;
  moonPhaseLabel: string;
  mood: WeatherMood;
}

export interface WeatherForecast {
  location: string;
  latitude: number;
  longitude: number;
  timezone: string;
  source: "live" | "fallback";
  fetchedAt: string;
  hours: WeatherHour[];
}
