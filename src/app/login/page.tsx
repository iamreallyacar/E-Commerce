import { redirect } from "next/navigation";
import { Suspense } from "react";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto w-full max-w-3xl p-4 sm:p-8">
      <h1 className="mb-6 text-2xl font-semibold">Log in</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <LoginFormForVisitors />
      </Suspense>
    </main>
  );
}

async function LoginFormForVisitors() {
  // SYS-42: a logged-in customer goes to the product list. Staff go to the staff overview from milestone 2.
  if ((await whoIsAsking())?.role === "customer") {
    redirect("/");
  }
  return <LoginForm />;
}
