import { connection } from "next/server";
import { Suspense } from "react";
import { listCategories, productForStaffEdit } from "@/catalogue";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { StaffNav } from "../../staff-nav";
import { ProductForm } from "../product-form";
import { VariantsManager } from "./variants-manager";

interface EditStaffProductPageProps {
  params: Promise<{ id: string }>;
}

export default function EditStaffProductPage({ params }: EditStaffProductPageProps) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-8">
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
        <EditStaffProductContent params={params} />
      </Suspense>
    </main>
  );
}

async function EditStaffProductContent({ params }: EditStaffProductPageProps) {
  await connection();
  const [{ id }, viewer] = await Promise.all([params, whoIsAsking()]);
  if (viewer === null || viewer.role !== "staff") {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>
      </div>
    );
  }

  const [product, categories] = await Promise.all([productForStaffEdit(id), listCategories()]);
  if (product === null) {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">Product not found.</h1>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="mb-4 text-2xl font-semibold sm:text-3xl">Edit product</h1>
        <StaffNav />
        <div className="brand-card p-5 sm:p-6">
          <ProductForm
            productId={product.id}
            categories={categories}
            initialValues={{
              name: product.name,
              description: product.description,
              categoryId: product.categoryId,
              pictures: product.pictures.join("\n"),
              spinFrames: product.spinFrames.join("\n"),
              weatherTags: product.weatherTags,
              tempRatingC: product.tempRatingC === null ? "" : String(product.tempRatingC),
              modelUrl: product.modelUrl ?? "",
              weightGrams: product.weightGrams === null ? "" : String(product.weightGrams),
              packedVolumeMl: product.packedVolumeMl === null ? "" : String(product.packedVolumeMl),
              onSale: product.onSale,
            }}
            submitLabel="Save product details"
          />
        </div>
      </div>

      <VariantsManager productId={product.id} variants={product.variants} />
    </div>
  );
}
