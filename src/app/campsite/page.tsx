import { connection } from "next/server";
import { Suspense } from "react";
import { listCampsiteGear } from "@/catalogue";
import { viewerCustomerId, whoIsAsking } from "@/pages-support/who-is-asking";
import { CampsiteBuilder } from "./campsite-builder";

interface CampsitePageProps {
  searchParams: Promise<{ add?: string | string[] }>;
}

export default function CampsitePage({ searchParams }: CampsitePageProps) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading campsite…</p>}>
        <CampsiteContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function CampsiteContent({ searchParams }: CampsitePageProps) {
  await connection();
  const [params, viewer] = await Promise.all([searchParams, whoIsAsking()]);
  const gear = await listCampsiteGear(viewerCustomerId(viewer));
  const addParam = Array.isArray(params.add) ? params.add[0] : params.add;
  return (
    <CampsiteBuilder
      gear={gear}
      initialAddProductId={addParam ?? null}
      isStaff={viewer?.role === "staff"}
    />
  );
}
