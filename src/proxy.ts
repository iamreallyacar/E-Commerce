import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest): NextResponse {
  const publicAddress = process.env.PUBLIC_ADDRESS ?? "";
  if (publicAddress.startsWith("https://")) {
    const proto = request.headers.get("x-forwarded-proto");
    if (proto === "http") {
      const target = new URL(request.nextUrl.pathname + request.nextUrl.search, publicAddress);
      return NextResponse.redirect(target, 308);
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
