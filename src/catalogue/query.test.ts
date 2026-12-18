import { describe, expect, it } from "vitest";
import { buildCatalogueHref, parseProductListQuery } from "./query";

describe("catalogue query parsing and URL building", () => {
  it("defaults empty params to newest sort, page 1, and no filters", () => {
    expect(parseProductListQuery({})).toEqual({
      search: "",
      categoryId: "",
      minPrice: null,
      maxPrice: null,
      sort: "newest",
      page: 1,
    });
  });

  it("parses valid search, category, price bounds, sort, and page", () => {
    expect(
      parseProductListQuery({
        q: "  Titanium ",
        category: "cat-cooking",
        minPrice: "1000",
        maxPrice: "5000",
        sort: "price-asc",
        page: "2",
      }),
    ).toEqual({
      search: "Titanium",
      categoryId: "cat-cooking",
      minPrice: 1000,
      maxPrice: 5000,
      sort: "price-asc",
      page: 2,
    });
  });

  it("falls back safely on invalid page, sort, and price values", () => {
    expect(
      parseProductListQuery({
        minPrice: "-50",
        maxPrice: "abc",
        sort: "unknown",
        page: "0",
      }),
    ).toEqual({
      search: "",
      categoryId: "",
      minPrice: null,
      maxPrice: null,
      sort: "newest",
      page: 1,
    });
  });

  it("preserves filters and sort when building page links and omits defaults", () => {
    expect(
      buildCatalogueHref("/", {
        search: "mug",
        categoryId: "cat-cooking",
        minPrice: 1000,
        maxPrice: 5000,
        sort: "price-desc",
        page: 2,
      }),
    ).toBe("/?q=mug&category=cat-cooking&minPrice=1000&maxPrice=5000&sort=price-desc&page=2");

    expect(
      buildCatalogueHref("/categories/cat-cooking", {
        categoryId: "cat-cooking",
        sort: "newest",
        page: 1,
      }, { includeCategory: false }),
    ).toBe("/categories/cat-cooking");
  });
});
