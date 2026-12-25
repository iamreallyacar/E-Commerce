export { listCampsiteGear, type CampsiteGearItem } from "./campsite";
export { variantsForCart, type CartVariant } from "./cart-products";
export { categoryById, listCategories, type ListedCategory } from "./categories";
export {
  addVariant,
  adjustVariantStockForStaff,
  createCategory,
  createProduct,
  deleteCategory,
  listAllProductsForStaff,
  listCategoriesForStaff,
  lowStockVariantsForStaff,
  MIN_PRODUCT_PRICE,
  productForStaffEdit,
  renameCategory,
  setProductOnSale,
  setVariantOnSale,
  updateProduct,
  updateVariant,
  variantLedgerForStaff,
  type AddVariantInput,
  type AdjustStockOutcome,
  type CategoryMutationOutcome,
  type CreateProductInput,
  type LowStockVariant,
  type ProductFieldError,
  type SaveProductOutcome,
  type SaveVariantOutcome,
  type StaffCategoryRow,
  type StaffProductDetail,
  type StaffProductRow,
  type StaffVariantLedger,
  type StaffVariantRow,
  type UpdateProductInput,
  type UpdateVariantInput,
  type VariantFieldError,
} from "./manage";
export { browseProducts, listProducts, type ListedProduct, type ProductListPage } from "./product-list";
export { productForPage, type ProductPageOutcome, type ShownProduct, type ShownVariant } from "./product-page";
export {
  buildCatalogueHref,
  PAGE_SIZE,
  parseProductListQuery,
  type ProductListQuery,
  type ProductSort,
  type RawSearchParams,
} from "./query";
export {
  replaceWithStartingCatalogue,
  type StartingCategory,
  type StartingProduct,
  type StartingVariant,
} from "./starting-catalogue";
