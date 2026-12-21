import Link from "next/link";
import {
  buildCatalogueHref,
  type ListedCategory,
  type ProductListPage,
  type ProductListQuery,
} from "@/catalogue";
import { yen } from "@/pages-support/showing";

interface CatalogueViewProps {
  basePath: string;
  query: ProductListQuery;
  result: ProductListPage;
  categories?: ListedCategory[];
  showCategoryFilter: boolean;
}

export function CatalogueView({
  basePath,
  query,
  result,
  categories = [],
  showCategoryFilter,
}: CatalogueViewProps) {
  const hasActiveFilters =
    query.search.length > 0 ||
    (showCategoryFilter && query.categoryId.length > 0) ||
    query.minPrice !== null ||
    query.maxPrice !== null ||
    query.sort !== "newest";

  const prevHref =
    result.page > 1
      ? buildCatalogueHref(
          basePath,
          { ...query, page: result.page - 1 },
          { includeCategory: showCategoryFilter },
        )
      : null;

  const nextHref =
    result.page < result.totalPages
      ? buildCatalogueHref(
          basePath,
          { ...query, page: result.page + 1 },
          { includeCategory: showCategoryFilter },
        )
      : null;

  const formKey = buildCatalogueHref(basePath, query, { includeCategory: showCategoryFilter });

  return (
    <div className="space-y-6">
      <form
        key={formKey}
        method="GET"
        action={basePath}
        className="grid grid-cols-1 gap-3 rounded-lg border border-stone-300 p-4 sm:grid-cols-2 lg:grid-cols-6"
      >
        <div className="flex flex-col gap-1 lg:col-span-2">
          <label htmlFor="catalogue-search" className="text-sm font-medium">
            Search
          </label>
          <input
            id="catalogue-search"
            name="q"
            type="search"
            defaultValue={query.search}
            placeholder="Search products, descriptions, categories, or SKUs"
            className="rounded border border-stone-300 px-3 py-1.5"
          />
        </div>

        {showCategoryFilter && (
          <div className="flex flex-col gap-1">
            <label htmlFor="catalogue-category" className="text-sm font-medium">
              Category
            </label>
            <select
              id="catalogue-category"
              name="category"
              defaultValue={query.categoryId}
              className="rounded border border-stone-300 px-3 py-1.5"
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-col gap-1">
          <label htmlFor="catalogue-min-price" className="text-sm font-medium">
            Min price (¥)
          </label>
          <input
            id="catalogue-min-price"
            name="minPrice"
            type="number"
            min={0}
            step={1}
            defaultValue={query.minPrice ?? ""}
            className="rounded border border-stone-300 px-3 py-1.5"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="catalogue-max-price" className="text-sm font-medium">
            Max price (¥)
          </label>
          <input
            id="catalogue-max-price"
            name="maxPrice"
            type="number"
            min={0}
            step={1}
            defaultValue={query.maxPrice ?? ""}
            className="rounded border border-stone-300 px-3 py-1.5"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="catalogue-sort" className="text-sm font-medium">
            Sort by
          </label>
          <select
            id="catalogue-sort"
            name="sort"
            defaultValue={query.sort}
            className="rounded border border-stone-300 px-3 py-1.5"
          >
            <option value="newest">Newest</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
        </div>

        <div className="flex items-end gap-3 sm:col-span-2 lg:col-span-6">
          <button
            type="submit"
            className="rounded bg-stone-800 px-4 py-1.5 text-white hover:bg-stone-700"
          >
            Apply
          </button>
          {hasActiveFilters && (
            <Link href={basePath} className="py-1.5 text-sm underline">
              Clear
            </Link>
          )}
        </div>
      </form>

      {result.products.length === 0 ? (
        <p className="rounded-lg border border-stone-200 p-6 text-center text-stone-600">
          {hasActiveFilters ? "No products match your search." : "No products available."}
        </p>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {result.products.map((product) => (
              <li key={product.id}>
                <Link
                  href={`/products/${product.id}`}
                  className="block rounded-lg border border-stone-300 p-3 hover:border-stone-500"
                >
                  {product.firstPicture !== null ? (
                    <img
                      src={product.firstPicture}
                      alt=""
                      className="aspect-square w-full rounded object-cover"
                    />
                  ) : (
                    <div className="flex aspect-square w-full items-center justify-center rounded bg-stone-100 text-sm text-stone-500">
                      No picture available
                    </div>
                  )}
                  <span className="mt-2 block font-medium">{product.name}</span>
                  <span className="block">
                    {product.hasMultiplePrices ? `from ${yen(product.minPrice)}` : yen(product.minPrice)}
                  </span>
                  <span className="block text-sm text-stone-600">
                    {product.available === 0 ? "Out of stock" : `${String(product.available)} available`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <nav aria-label="Pagination" className="flex items-center justify-between border-t border-stone-200 pt-4">
            <div>
              {prevHref !== null ? (
                <Link href={prevHref} className="rounded border border-stone-300 px-3 py-1.5 hover:border-stone-500">
                  Previous
                </Link>
              ) : (
                <span className="rounded border border-stone-200 px-3 py-1.5 text-stone-400">Previous</span>
              )}
            </div>
            <p className="text-sm text-stone-600">
              Page {result.page} of {result.totalPages}
            </p>
            <div>
              {nextHref !== null ? (
                <Link href={nextHref} className="rounded border border-stone-300 px-3 py-1.5 hover:border-stone-500">
                  Next
                </Link>
              ) : (
                <span className="rounded border border-stone-200 px-3 py-1.5 text-stone-400">Next</span>
              )}
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
