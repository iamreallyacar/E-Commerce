import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { shownAddress } from "@/pages-support/showing";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import type { ProfileFormState } from "./actions";
import { ProfileForm } from "./profile-form";

export default function ProfilePage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-8 sm:py-8">
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
        <ProfileContent />
      </Suspense>
    </main>
  );
}

async function ProfileContent() {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer === null) {
    redirect("/login?next=%2Fprofile");
  }
  if (viewer.role !== "customer") {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">This page is for customer accounts.</h1>
      </div>
    );
  }

  const initialState: ProfileFormState = {
    name: viewer.name,
    address: {
      postcode: viewer.savedAddress?.postcode ?? "",
      prefecture: viewer.savedAddress?.prefecture ?? "",
      city: viewer.savedAddress?.city ?? "",
      street: viewer.savedAddress?.street ?? "",
      building: viewer.savedAddress?.building ?? "",
    },
    savedAddressText: viewer.savedAddress === null ? null : shownAddress(viewer.savedAddress),
    nameError: null,
    addressErrors: {},
    saved: false,
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold sm:text-3xl">Profile</h1>
      <div className="brand-card p-5 sm:p-6">
        <ProfileForm email={viewer.email} initialState={initialState} />
      </div>
    </div>
  );
}
