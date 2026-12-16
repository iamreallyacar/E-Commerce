import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { whoIsAsking } from "@/pages-support/who-is-asking";

export default function OrdersPage() {
  return (
    <main className="mx-auto w-full max-w-3xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <OrdersContent />
      </Suspense>
    </main>
  );
}

async function OrdersContent() {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer === null) {
    redirect("/login?next=%2Forders");
  }
  if (viewer.role !== "customer") {
    return <h1 className="text-2xl font-semibold">This page is for customer accounts.</h1>;
  }
  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold">Orders</h1>
    </div>
  );
}
