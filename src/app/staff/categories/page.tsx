import { connection } from "next/server";
import { Suspense } from "react";
import { listCategoriesForStaff } from "@/catalogue";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { StaffNav } from "../staff-nav";
import { AddCategoryForm, CategoryRowControls } from "./categories-manager";

export default function StaffCategoriesPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-8">
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
        <StaffCategoriesContent />
      </Suspense>
    </main>
  );
}

async function StaffCategoriesContent() {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>
      </div>
    );
  }

  const categories = await listCategoriesForStaff();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="mb-4 text-2xl font-semibold sm:text-3xl">Manage categories</h1>
        <StaffNav />
      </div>
      <div className="brand-card p-5">
        <AddCategoryForm />
      </div>
      <ul className="brand-card divide-y divide-border-subtle">
        {categories.map((category) => (
          <CategoryRowControls key={category.id} category={category} />
        ))}
      </ul>
    </div>
  );
}
