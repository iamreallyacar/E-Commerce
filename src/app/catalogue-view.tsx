import Image from "next/image";
import Link from "next/link";
import {
  buildCatalogueHref,
  type ListedCategory,
  type ProductListPage,
  type ProductListQuery,
} from "@/catalogue";
import { yen } from "@/pages-support/showing";
import { WeatherBadges } from "./weather-badges";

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
        className="brand-card grid grid-cols-1 gap-3.5 p-4 sm:grid-cols-2 lg:grid-cols-6"
      >
        <div className="flex flex-col gap-1 lg:col-span-2">
          <label htmlFor="catalogue-search" className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Search
          </label>
          <input
            id="catalogue-search"
            name="q"
            type="search"
            defaultValue={query.search}
            placeholder="Search products, descriptions, categories, or SKUs"
            className="brand-input"
          />
        </div>

        {showCategoryFilter && (
          <div className="flex flex-col gap-1">
            <label htmlFor="catalogue-category" className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Category
            </label>
            <select
              id="catalogue-category"
              name="category"
              defaultValue={query.categoryId}
              className="brand-input"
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
          <label htmlFor="catalogue-min-price" className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Min price (¥)
          </label>
          <input
            id="catalogue-min-price"
            name="minPrice"
            type="number"
            min={0}
            step={1}
            defaultValue={query.minPrice ?? ""}
            className="brand-input tabular-nums"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="catalogue-max-price" className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Max price (¥)
          </label>
          <input
            id="catalogue-max-price"
            name="maxPrice"
            type="number"
            min={0}
            step={1}
            defaultValue={query.maxPrice ?? ""}
            className="brand-input tabular-nums"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="catalogue-sort" className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Sort by
          </label>
          <select
            id="catalogue-sort"
            name="sort"
            defaultValue={query.sort}
            className="brand-input"
          >
            <option value="newest">Newest</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
        </div>

        <div className="flex items-center gap-3 pt-1 sm:col-span-2 lg:col-span-6">
          <button type="submit" className="brand-btn-primary">
            Apply
          </button>
          {hasActiveFilters && (
            <Link href={basePath} className="brand-link text-sm font-medium">
              Clear
            </Link>
          )}
        </div>
      </form>

      {result.products.length === 0 ? (
        <div className="brand-card p-10 text-center">
          <p className="text-base text-ink-muted">
            {hasActiveFilters ? "No products match your search." : "No products available."}
          </p>
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {result.products.map((product) => (
              <li key={product.id}>
                <Link
                  href={`/products/${product.id}`}
                  aria-label={product.name}
                  className="brand-card group flex h-full flex-col overflow-hidden transition-all duration-150 hover:-translate-y-0.5 hover:border-forest/50 hover:shadow-md"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-surface-subtle">
                    {product.firstPicture !== null ? (
                      product.firstPicture.startsWith("/") ? (
                        <Image
                          src={product.firstPicture}
                          alt=""
                          fill
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <img
                          src={product.firstPicture}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      )
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-sm text-ink-subtle">
                        No picture available
                      </div>
                    )}
                    {product.available === 0 && (
                      <span className="brand-badge brand-badge-danger absolute top-2.5 left-2.5">
                        Out of stock
                      </span>
                    )}
                    {product.available > 0 && product.available <= 5 && (
                      <span className="brand-badge brand-badge-amber absolute top-2.5 left-2.5">
                        Low stock
                      </span>
                    )}
                    {product.hasSpin && (
                      <span
                        className="brand-badge absolute right-2.5 bottom-2.5 bg-[#141a24]/85 text-white backdrop-blur-xs"
                        aria-label="360° view available"
                      >
                        360°
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
                    <div className="space-y-2">
                      <span className="line-clamp-2 text-sm font-semibold text-foreground group-hover:text-forest">
                        {product.name}
                      </span>
                      <WeatherBadges
                        weatherTags={product.weatherTags}
                        tempRatingC={product.tempRatingC}
                        maxTags={2}
                      />
                    </div>
                    <div className="flex items-baseline justify-between gap-2 pt-1">
                      <span className="tabular-nums text-base font-semibold text-foreground">
                        {product.hasMultiplePrices ? `from ${yen(product.minPrice)}` : yen(product.minPrice)}
                      </span>
                      <span className="tabular-nums text-xs text-ink-muted">
                        {product.available === 0 ? "Out of stock" : `${String(product.available)} available`}
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          <nav
            aria-label="Pagination"
            className="flex items-center justify-between border-t border-border pt-5"
          >
            <div>
              {prevHref !== null ? (
                <Link href={prevHref} className="brand-btn-secondary text-sm">
                  Previous
                </Link>
              ) : (
                <span className="inline-flex rounded-lg border border-border-subtle bg-surface-subtle/60 px-4 py-2 text-sm text-ink-subtle">
                  Previous
                </span>
              )}
            </div>
            <p className="tabular-nums text-sm text-ink-muted">
              Page {result.page} of {result.totalPages}
            </p>
            <div>
              {nextHref !== null ? (
                <Link href={nextHref} className="brand-btn-secondary text-sm">
                  Next
                </Link>
              ) : (
                <span className="inline-flex rounded-lg border border-border-subtle bg-surface-subtle/60 px-4 py-2 text-sm text-ink-subtle">
                  Next
                </span>
              )}
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
