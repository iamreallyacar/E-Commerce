import { redirect } from "next/navigation";
import { Suspense } from "react";
import { safeReturnPath } from "@/pages-support/return-to";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { RegisterForm } from "./register-form";

interface RegisterPageProps {
  searchParams: Promise<{ next?: string | string[] }>;
}

export default function RegisterPage({ searchParams }: RegisterPageProps) {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-8 sm:px-8 sm:py-12">
      <div className="brand-card p-6 sm:p-8">
        <h1 className="mb-6 text-2xl font-semibold">Register</h1>
        <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
          <RegisterFormForVisitors searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function RegisterFormForVisitors({ searchParams }: RegisterPageProps) {
  const viewer = await whoIsAsking();
  if (viewer?.role === "customer") {
    redirect("/");
  }
  if (viewer?.role === "staff") {
    redirect("/staff");
  }
  const { next } = await searchParams;
  return <RegisterForm nextPath={safeReturnPath(next)} />;
}
