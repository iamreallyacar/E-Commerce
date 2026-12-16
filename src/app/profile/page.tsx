import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { shownAddress } from "@/pages-support/showing";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import type { ProfileFormState } from "./actions";
import { ProfileForm } from "./profile-form";

export default function ProfilePage() {
  return (
    <main className="mx-auto w-full max-w-3xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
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
    return <h1 className="text-2xl font-semibold">This page is for customer accounts.</h1>;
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
      <h1 className="mb-6 text-2xl font-semibold">Profile</h1>
      <ProfileForm email={viewer.email} initialState={initialState} />
    </div>
  );
}
