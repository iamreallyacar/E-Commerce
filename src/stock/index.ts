export { availableToCustomer, productNumbers, type ProductNumbers } from "./availability";
export { holdUnits, releaseHeldUnits, sellHeldUnits, type HoldOutcome, type UnitsToHold } from "./holds";
export {
  createProductStock,
  lowStockCounts,
  setProductStock,
  stockAndHeldForProducts,
  type SetStockOutcome,
} from "./manage";
export { replaceWithStartingStock, type StartingStock } from "./starting-stock";
