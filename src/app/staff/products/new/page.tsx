import { connection } from "next/server";
import { Suspense } from "react";
import { listCategories } from "@/catalogue";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { StaffNav } from "../../staff-nav";
import { ProductForm } from "../product-form";

export default function NewStaffProductPage() {
  return (
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <NewStaffProductContent />
      </Suspense>
    </main>
  );
}

async function NewStaffProductContent() {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>;
  }

  const categories = await listCategories();

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold">Add product</h1>
      <StaffNav />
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
          onSale: true,
        }}
        submitLabel="Add product"
      />
    </div>
  );
}
