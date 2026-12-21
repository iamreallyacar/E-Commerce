import Link from "next/link";
import { Suspense } from "react";
import { logOutFromHeader } from "@/app/login/actions";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export function SiteHeader() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-300 px-4 py-3 sm:px-8">
      <div className="flex items-center gap-4">
        <Link href="/" className="font-semibold">
          Hoshizora Camp Supply
        </Link>
        <Link href="/categories" className="underline">
          Categories
        </Link>
        <Link href="/demo/inbox" className="underline">
          Demo inbox
        </Link>
      </div>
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
      <div className="flex flex-wrap items-center gap-4">
        <Link href="/cart" className="underline">
          Cart
        </Link>
        <Link href="/login" className="underline">
          Log in
        </Link>
        <Link href="/register" className="underline">
          Register
        </Link>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-4">
      {viewer.role === "customer" && (
        <>
          <Link href="/cart" className="underline">
            Cart
          </Link>
          <Link href="/orders" className="underline">
            Orders
          </Link>
          <Link href="/profile" className="underline">
            Profile
          </Link>
        </>
      )}
      {viewer.role === "staff" && (
        <Link href="/staff" className="underline">
          Manage store
        </Link>
      )}
      <span>Logged in as {viewer.name}</span>
      <form action={logOutFromHeader}>
        <button type="submit" className="underline">
          Log out
        </button>
      </form>
    </div>
  );
}
