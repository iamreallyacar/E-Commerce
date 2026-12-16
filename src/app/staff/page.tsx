import { connection } from "next/server";
import { Suspense } from "react";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export default function StaffOverviewPage() {
  return (
    <main className="mx-auto w-full max-w-3xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <StaffOverviewContent />
      </Suspense>
    </main>
  );
}

async function StaffOverviewContent() {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>;
  }
  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold">Staff overview</h1>
    </div>
  );
}
