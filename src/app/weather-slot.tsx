import { connection } from "next/server";
import { getLakeKawaguchiForecast } from "@/weather";
import { WeatherBar } from "./weather-bar";

export async function WeatherSlot() {
  await connection();
  const forecast = await getLakeKawaguchiForecast();
  const initialMood = forecast.hours[0]?.mood ?? "clear-day";
  const moodInitScript = `if(!location.pathname.startsWith('/staff')){document.documentElement.dataset.weatherMood=${JSON.stringify(initialMood)};}`;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: moodInitScript }} />
      <WeatherBar forecast={forecast} />
    </>
  );
}
