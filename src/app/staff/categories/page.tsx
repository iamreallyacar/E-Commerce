import { connection } from "next/server";
import { Suspense } from "react";
import { listCategoriesForStaff } from "@/catalogue";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { StaffNav } from "../staff-nav";
import { AddCategoryForm, CategoryRowControls } from "./categories-manager";

export default function StaffCategoriesPage() {
  return (
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <StaffCategoriesContent />
      </Suspense>
    </main>
  );
}

async function StaffCategoriesContent() {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>;
  }

  const categories = await listCategoriesForStaff();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="mb-4 text-2xl font-semibold">Manage categories</h1>
        <StaffNav />
      </div>
      <AddCategoryForm />
      <ul className="divide-y divide-stone-300 border-y border-stone-300">
        {categories.map((category) => (
          <CategoryRowControls key={category.id} category={category} />
        ))}
      </ul>
    </div>
  );
}
