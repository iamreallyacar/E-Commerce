import { weatherTagLabel } from "@/weather/gear-match";

interface WeatherBadgesProps {
  weatherTags: readonly string[];
  tempRatingC: number | null;
  maxTags?: number;
}

export function WeatherBadges({ weatherTags, tempRatingC, maxTags }: WeatherBadgesProps) {
  if (weatherTags.length === 0 && tempRatingC === null) {
    return null;
  }

  const visibleTags = maxTags === undefined ? weatherTags : weatherTags.slice(0, maxTags);
  const hiddenCount = weatherTags.length - visibleTags.length;

  return (
    <div className="flex flex-wrap items-center gap-1.5" data-testid="weather-badges">
      {visibleTags.map((tag) => (
        <span key={tag} className="brand-badge brand-badge-indigo text-[11px]">
          {weatherTagLabel(tag)}
        </span>
      ))}
      {hiddenCount > 0 && (
        <span className="text-[11px] font-medium text-ink-subtle">+{String(hiddenCount)}</span>
      )}
      {tempRatingC !== null && (
        <span className="brand-badge brand-badge-forest tabular-nums text-[11px]">
          Comfort {String(tempRatingC)}°C
        </span>
      )}
    </div>
  );
}
