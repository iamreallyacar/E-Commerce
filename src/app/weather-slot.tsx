import { connection } from "next/server";
import { getLakeKawaguchiForecast } from "@/weather";
import { WeatherBar } from "./weather-bar";

export async function WeatherSlot() {
  await connection();
  const forecast = await getLakeKawaguchiForecast();
  return <WeatherBar forecast={forecast} />;
}
