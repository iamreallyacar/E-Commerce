import { NextResponse } from "next/server";
import { getLakeKawaguchiForecast } from "@/weather";

export async function GET() {
  const forecast = await getLakeKawaguchiForecast();
  return NextResponse.json(forecast, {
    headers: {
      "Cache-Control": "public, max-age=300",
    },
  });
}
