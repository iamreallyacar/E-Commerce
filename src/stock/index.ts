export { availableToCustomer, variantNumbers, type VariantNumbers } from "./availability";
export {
  holdUnits,
  refundRestockUnits,
  releaseHeldUnits,
  sellHeldUnits,
  type HoldOutcome,
  type UnitsToHold,
} from "./holds";
export {
  createVariantStock,
  ledgerForVariant,
  lowStockCounts,
  setVariantStock,
  stockAndHeldForVariants,
  type LedgerEntry,
  type LedgerEntryKind,
  type SetStockOutcome,
} from "./manage";
export { replaceWithStartingStock, type StartingStock } from "./starting-stock";
