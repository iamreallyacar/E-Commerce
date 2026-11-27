# Catalogue

Module design for the Catalogue component in [ARCHITECTURE.md](../ARCHITECTURE.md#catalogue): what the shop sells. Written in milestone 1 for the product list and product page without search, filters or paging, and the products in a cart; the rest comes in milestone 3.

## MODULES

| Module | File | Job |
| --- | --- | --- |
| product list | src/catalogue/product-list.ts | The products on sale, with their available counts |
| product page | src/catalogue/product-page.ts | One product, with its available count |
| cart products | src/catalogue/cart-products.ts | Current name, price and on-sale state for Cart |
| starting catalogue | src/catalogue/starting-catalogue.ts | Replacing every category and product with Demo's |

The public functions are exported from src/catalogue/index.ts.

## PUBLIC FUNCTIONS AND TYPES

```ts
interface ListedProduct { id: string; name: string; price: number; firstPicture: string | null; available: number }
interface ShownProduct { id: string; name: string; description: string; price: number; pictures: string[]; available: number }

function listProducts(viewerCustomerId: string | null): Promise<ListedProduct[]>; // CON-4

type ProductPageOutcome =
  | { ok: true; product: ShownProduct }
  | { ok: false; refusal: "product-not-found" | "product-off-sale" };
function productForPage(productId: string, viewerCustomerId: string | null): Promise<ProductPageOutcome>; // CON-4

type CartProduct = { exists: true; name: string; price: number; onSale: boolean } | { exists: false };
function productsForCart(db: DatabaseClient, productIds: string[]): Promise<Map<string, CartProduct>>; // CON-8

interface StartingCategory { id: string; name: string }
interface StartingProduct { id: string; categoryId: string; name: string; description: string; price: number; pictures: string[]; addedAt: Date }
function replaceWithStartingCatalogue(transaction: DatabaseClient, categories: StartingCategory[], products: StartingProduct[]): Promise<void>; // CON-18
```

## DATA

| Table | Columns | Notes |
| --- | --- | --- |
| category | id text primary key; name text | Unique names come in milestone 3 |
| product | id text primary key; category_id text references category; name text; description text; price integer; pictures text[] in order; on_sale boolean; added_at timestamptz | Starting products keep the fixed ids Demo gives them; products added later get random UUIDs |

Stock is Stock's, so a product row holds no stock. No table refers to another component's table.

## BEHAVIOR

- Every price is a whole number of yen (Money in Design rules).
- listProducts returns every product on sale, newest first, each with its available count for the viewer from Stock's productNumbers over CON-7.
- productForPage refuses a product that doesn't exist with "product-not-found" and one off sale with "product-off-sale", and otherwise returns it with its available count from Stock.
- productsForCart answers for every id asked for, with exists false for an id with no product, in the caller's database client so it can run inside a transaction.
- replaceWithStartingCatalogue deletes every product and category, then creates the starting ones, on sale.

## UNIT TESTS

Milestone 1's Catalogue does only database reads and writes with no decisions of its own beyond what the CON-4, CON-7, CON-8 and CON-18 integration tests check, so it has no unit tests yet. Search, filters, sort and paging in milestone 3 bring them.
