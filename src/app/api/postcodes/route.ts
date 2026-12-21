import { NextResponse } from "next/server";
import { lookupJapanesePostcode } from "@/pages-support/postcodes";

export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("postcode") ?? "";
  const result = lookupJapanesePostcode(raw);

  if (result.status === "invalid") {
    return NextResponse.json(
      { error: "A postcode has 7 digits, like 401-0301." },
      { status: 400 },
    );
  }

  if (result.status === "not_found") {
    return NextResponse.json({
      found: false,
      postcode: result.postcode,
      message: "Postcode not found in local directory. You can still enter your address manually.",
    });
  }

  return NextResponse.json({
    found: true,
    postcode: result.postcode,
    prefecture: result.prefecture,
    city: result.city,
    streetPrefix: result.streetPrefix,
  });
}
