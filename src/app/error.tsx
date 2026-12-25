"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled route error:", error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold text-foreground">Something went wrong</h1>
      <p className="text-sm text-ink-muted">
        We hit an unexpected problem loading this page. Try again or return to the storefront.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={reset} className="brand-btn-primary text-sm">
          Try again
        </button>
        <Link href="/" className="brand-btn-secondary text-sm">
          Back to catalogue
        </Link>
      </div>
    </main>
  );
}
