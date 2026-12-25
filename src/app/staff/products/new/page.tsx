import { connection } from "next/server";
import { Suspense } from "react";
import { listCategories } from "@/catalogue";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { StaffNav } from "../../staff-nav";
import { ProductForm } from "../product-form";

export default function NewStaffProductPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-8">
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
        <NewStaffProductContent />
      </Suspense>
    </main>
  );
}

async function NewStaffProductContent() {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>
      </div>
    );
  }

  const categories = await listCategories();

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold sm:text-3xl">Add product</h1>
      <StaffNav />
      <div className="brand-card p-5 sm:p-6">
        <ProductForm
          categories={categories}
          initialValues={{
            name: "",
            description: "",
            categoryId: categories[0]?.id ?? "",
            sku: "",
            variantLabel: "Standard",
            price: "",
            stock: "0",
            pictures: "",
            spinFrames: "",
            weatherTags: [],
            tempRatingC: "",
            modelUrl: "",
            weightGrams: "",
            packedVolumeMl: "",
            onSale: true,
          }}
          submitLabel="Add product"
        />
      </div>
    </div>
  );
}
