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
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <EditStaffProductContent params={params} />
      </Suspense>
    </main>
  );
}

async function EditStaffProductContent({ params }: EditStaffProductPageProps) {
  await connection();
  const [{ id }, viewer] = await Promise.all([params, whoIsAsking()]);
  if (viewer === null || viewer.role !== "staff") {
    return <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>;
  }

  const [product, categories] = await Promise.all([productForStaffEdit(id), listCategories()]);
  if (product === null) {
    return <h1 className="text-2xl font-semibold">Product not found.</h1>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="mb-4 text-2xl font-semibold">Edit product</h1>
        <StaffNav />
        <ProductForm
          productId={product.id}
          categories={categories}
          initialValues={{
            name: product.name,
            description: product.description,
            categoryId: product.categoryId,
            pictures: product.pictures.join("\n"),
            onSale: product.onSale,
          }}
          submitLabel="Save product details"
        />
      </div>

      <VariantsManager productId={product.id} variants={product.variants} />
    </div>
  );
}
