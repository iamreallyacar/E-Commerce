import { redirect } from "next/navigation";
import { Suspense } from "react";
import { safeReturnPath } from "@/pages-support/return-to";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { LoginForm } from "./login-form";

interface LoginPageProps {
  searchParams: Promise<{ next?: string | string[] }>;
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-8 sm:px-8 sm:py-12">
      <div className="brand-card p-6 sm:p-8">
        <h1 className="mb-6 text-2xl font-semibold">Log in</h1>
        <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
          <LoginFormForVisitors searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginFormForVisitors({ searchParams }: LoginPageProps) {
  const viewer = await whoIsAsking();
  if (viewer?.role === "customer") {
    redirect("/");
  }
  if (viewer?.role === "staff") {
    redirect("/staff");
  }
  const { next } = await searchParams;
  return <LoginForm nextPath={safeReturnPath(next)} />;
}
