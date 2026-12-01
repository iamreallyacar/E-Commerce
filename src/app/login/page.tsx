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
    <main className="mx-auto w-full max-w-3xl p-4 sm:p-8">
      <h1 className="mb-6 text-2xl font-semibold">Log in</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <LoginFormForVisitors searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginFormForVisitors({ searchParams }: LoginPageProps) {
  // SYS-42: a logged-in customer goes to the product list. Staff go to the staff overview from milestone 2.
  if ((await whoIsAsking())?.role === "customer") {
    redirect("/");
  }
  const { next } = await searchParams;
  return <LoginForm nextPath={safeReturnPath(next)} />;
}
