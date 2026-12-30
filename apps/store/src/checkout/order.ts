import type { Cart } from "../cart/cart";
import type { Category, Cents, Color, Product } from "../catalog/types";
import { priceCart, type Totals } from "./pricing";

/** Fictional delivery details shown at checkout, so a purchase never needs typing or real information. */
export const demoShipping = {
  name: "Sam Sample",
  street: "100 Example Lane",
  city: "Springfield",
  region: "IL",
  postalCode: "62701",
} as const;
export type ShippingDetails = typeof demoShipping;

/** The only payment method: nothing is charged and no card details exist anywhere in the store. */
export const demoPayment = "Demo payment (no card required)";

/**
 * What was bought, copied at purchase time. Later catalog edits never change a placed order, so the
 * objective check in 07 judges exactly the product, color and unit price the shopper paid for.
 */
export type OrderLine = Readonly<{
  productId: string;
  slug: string;
  name: string;
  category: Category;
  variantId: string;
  color: Color;
  unitPrice: Cents;
  quantity: number;
}>;

/** A placed order. It is read-only so that pages and the 07 objective check cannot alter what was bought. */
export type Order = Readonly<{
  id: string;
  lines: readonly OrderLine[];
  totals: Readonly<Totals>;
  shipTo: ShippingDetails;
  payment: string;
}>;

/**
 * Name: createOrder
 * Purpose: Snapshot a non-empty cart into an order with its lines, totals, shipping details and payment method.
 * Inputs:
 *   - id: The order number to assign, such as "CH-1001".
 *   - cart: The cart being purchased; it must contain at least one line.
 *   - catalog: The products the cart refers to.
 *
 * Output:
 *   - A new Order. Throws a RangeError for an empty cart.
 */
export function createOrder(id: string, cart: Cart, catalog: readonly Product[]): Order {
  if (cart.length === 0) throw new RangeError("Cannot place an order for an empty cart");
  const { lines, totals } = priceCart(cart, catalog);
  const orderLines: OrderLine[] = [];
  for (const { product, variant, quantity } of lines) {
    orderLines.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      category: product.category,
      variantId: variant.id,
      color: variant.color,
      unitPrice: variant.price,
      quantity,
    });
  }
  return { id, lines: orderLines, totals, shipTo: demoShipping, payment: demoPayment };
}
