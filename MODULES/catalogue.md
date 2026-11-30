# Catalogue

Module design for the Catalogue component in [ARCHITECTURE.md](../ARCHITECTURE.md#catalogue): what the shop sells. Written in milestone 1 for the product list and product page without search, filters or paging, and the products in a cart; the rest comes in milestone 3. The From column says which slice of milestone 1 builds each part.

## MODULES

| Module | File | Job | From |
| --- | --- | --- | --- |
| product list | src/catalogue/product-list.ts | The products on sale, with their available counts | Slice 2 |
| product page | src/catalogue/product-page.ts | One product, with its available count | Slice 2 |
| product numbers | src/catalogue/product-numbers.ts | Picks one product's numbers from Stock's answer, and fails if Stock left the product out, which CON-7 says it never does | Slice 2 |
| cart products | src/catalogue/cart-products.ts | Current name, price and on-sale state for Cart | Slice 4 |
| starting catalogue | src/catalogue/starting-catalogue.ts | Replacing every category and product with Demo's | Slice 2 |
| schema | prisma/schema/catalogue.prisma | Catalogue's tables | Slice 2 |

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

The Prisma models are Category and Product, mapped to these table and column names with @@map and @map. Stock is Stock's, so a product row holds no stock. No table refers to another component's table.

## BEHAVIOR

- Every price is a whole number of yen (Money in Design rules).
- listProducts and productForPage read through Environment's database(), outside any transaction, since a page only reads.
- listProducts returns every product on sale, newest first by added_at and then by id, so products added at the same moment keep one order, each with its available count for the viewer from Stock's productNumbers over CON-7, asked once for all the listed products. The products and their numbers are two reads, not one snapshot, which is harmless for a list: a count can only be a moment newer than the list. firstPicture is the first of its pictures, or null when it has none. No products on sale gives an empty list.
- productForPage refuses a product that doesn't exist with "product-not-found" and one off sale with "product-off-sale", and otherwise returns it with its pictures in order and its available count from Stock.
- productsForCart returns an empty map without a query when asked for no ids; otherwise it answers for every id asked for, with { exists: true, name, price, onSale } when found and { exists: false } when not found, reading in the caller's DatabaseClient so it can run inside a transaction.
- replaceWithStartingCatalogue deletes every product and category, then creates the starting ones, on sale.

## UNIT TESTS

Milestone 1's Catalogue does only database reads and writes with no decisions of its own beyond what the CON-4, CON-7, CON-8 and CON-18 integration tests check, so it has no unit tests yet. Search, filters, sort and paging in milestone 3 bring them. The CON-4 cases start with Demo's resetToStartingData, and the off-sale case then takes the starting product off sale through Environment's database client, since milestone 1 has no other way (WRITING INTEGRATION TESTS in [TESTING.md](../TESTING.md)). The CON-8 cases also start with resetToStartingData, and the off-sale case takes the starting product off sale through Environment's database client. The CON-18 case first adds a category and a product that aren't in the starting data through the database client, outside any transaction so they are committed before the reset starts, then runs resetToStartingData, which makes Demo's real call over CON-18, and checks that listProducts returns exactly the starting product, so code that only added would fail it.
