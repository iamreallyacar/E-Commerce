import Link from "next/link";
import { Suspense } from "react";
import { logOutFromHeader } from "@/app/login/actions";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2.5 px-4 py-3.5 sm:px-8">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <Link
            href="/"
            className="flex items-center gap-2 text-base font-semibold tracking-tight text-foreground transition-colors hover:text-forest"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-forest text-xs font-bold text-surface"
            >
              星
            </span>
            <span>Hoshizora Camp Supply</span>
          </Link>
          <nav aria-label="Main navigation" className="flex items-center gap-4 text-sm">
            <Link href="/categories" className="font-medium text-ink-muted transition-colors hover:text-forest">
              Categories
            </Link>
            <Link href="/campsite" className="font-medium text-ink-muted transition-colors hover:text-forest">
              Campsite 3D
            </Link>
            <Link href="/demo/inbox" className="font-medium text-ink-muted transition-colors hover:text-forest">
              Demo inbox
            </Link>
          </nav>
        </div>
        <Suspense fallback={null}>
          <WhoIsLoggedIn />
        </Suspense>
      </div>
    </header>
  );
}

async function WhoIsLoggedIn() {
  const viewer = await whoIsAsking();
  if (viewer === null) {
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
        <Link href="/cart" className="font-medium text-foreground transition-colors hover:text-forest">
          Cart
        </Link>
        <Link href="/login" className="font-medium text-ink-muted transition-colors hover:text-forest">
          Log in
        </Link>
        <Link
          href="/register"
          className="rounded-md bg-forest px-3 py-1.5 text-sm font-medium text-surface transition-colors hover:bg-forest-hover"
        >
          Register
        </Link>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
      {viewer.role === "customer" && (
        <>
          <Link href="/cart" className="font-medium text-foreground transition-colors hover:text-forest">
            Cart
          </Link>
          <Link href="/orders" className="font-medium text-ink-muted transition-colors hover:text-forest">
            Orders
          </Link>
          <Link href="/profile" className="font-medium text-ink-muted transition-colors hover:text-forest">
            Profile
          </Link>
        </>
      )}
      {viewer.role === "staff" && (
        <Link
          href="/staff"
          className="rounded-md bg-indigo-soft px-2.5 py-1 font-medium text-indigo transition-colors hover:bg-indigo hover:text-surface"
        >
          Manage store
        </Link>
      )}
      <span className="text-ink-muted">Logged in as {viewer.name}</span>
      <form action={logOutFromHeader}>
        <button
          type="submit"
          className="cursor-pointer font-medium text-ink-muted underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground"
        >
          Log out
        </button>
      </form>
    </div>
  );
}
