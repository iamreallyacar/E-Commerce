export { checkVariantForCart } from "./availability";
export type { CheckedCart, CheckedLine, LineProblem } from "./checking";
export {
  addToCart,
  cartForPaying,
  customerCart,
  emptyCart,
  mergeVisitorCart,
  removeFromCart,
  updateCartQuantity,
  type AddOutcome,
  type CartLineInput,
  type UpdateQuantityOutcome,
} from "./customer-cart";
export { replaceWithStartingCarts, type StartingCart, type StartingCartLine } from "./starting-carts";
export {
  addToVisitorCart,
  normalizeVisitorLines,
  removeFromVisitorCart,
  updateVisitorCartQuantity,
  visitorCart,
  type VisitorAddOutcome,
  type VisitorUpdateOutcome,
} from "./visitor-cart";
