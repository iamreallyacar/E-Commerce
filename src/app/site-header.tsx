import Link from "next/link";
import { Suspense } from "react";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export function SiteHeader() {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-stone-300 px-4 py-3 sm:px-8">
      <Link href="/" className="font-semibold">
        Hoshizora Camp Supply
      </Link>
      {/* Empty while loading, so a logged-in person never sees "Log in" flash first. */}
      <Suspense fallback={null}>
        <WhoIsLoggedIn />
      </Suspense>
    </header>
  );
}

async function WhoIsLoggedIn() {
  const viewer = await whoIsAsking();
  if (viewer === null) {
    return (
      <Link href="/login" className="underline">
        Log in
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-4">
      {viewer.role === "customer" && (
        <Link href="/cart" className="underline">
          Cart
        </Link>
      )}
      <span>Logged in as {viewer.name}</span>
    </div>
  );
}
