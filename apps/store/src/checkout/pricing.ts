import type { Cart } from "../cart/cart";
import { findVariant } from "../catalog/lookup";
import type { Cents, Product, Variant } from "../catalog/types";

/** Orders with a subtotal at or above this ship free. */
export const freeShippingFrom: Cents = 10000;
/** Flat shipping charged below the free-shipping threshold. */
export const flatShipping: Cents = 999;
/** Fictional sales tax in basis points (8.25%), charged on the subtotal only. */
export const taxBasisPoints = 825;

/** A cart line resolved against the catalog. */
export type PricedLine = { product: Product; variant: Variant; quantity: number; lineTotal: Cents };

/** Every amount the cart and checkout show. Tax and shipping are separate so 07 can judge pre-tax prices. */
export type Totals = { subtotal: Cents; shipping: Cents; tax: Cents; total: Cents };

/**
 * Name: shippingFor
 * Purpose: Charge flat shipping below the free-shipping threshold and nothing for an empty cart.
 * Inputs:
 *   - subtotal: The sum of line totals in cents.
 *
 * Output:
 *   - The shipping charge in cents.
 */
export function shippingFor(subtotal: Cents): Cents {
  return subtotal === 0 || subtotal >= freeShippingFrom ? 0 : flatShipping;
}

/**
 * Name: taxFor
 * Purpose: Compute sales tax on a subtotal, rounding half a cent up.
 * Inputs:
 *   - subtotal: The sum of line totals in cents.
 *
 * Output:
 *   - The tax in whole cents.
 */
export function taxFor(subtotal: Cents): Cents {
  return Math.floor((subtotal * taxBasisPoints + 5000) / 10000);
}

/**
 * Name: totalsFor
 * Purpose: Derive shipping, tax and the grand total from a subtotal.
 * Inputs:
 *   - subtotal: The sum of line totals in cents.
 *
 * Output:
 *   - The Totals for that subtotal.
 */
export function totalsFor(subtotal: Cents): Totals {
  const shipping = shippingFor(subtotal);
  const tax = taxFor(subtotal);
  return { subtotal, shipping, tax, total: subtotal + shipping + tax };
}

/**
 * Name: lineTotal
 * Purpose: Price several units of one variant. Carts and placed orders both use it, so a confirmation shows
 *   the same line amounts the checkout did.
 * Inputs:
 *   - unitPrice: The price of one unit in cents.
 *   - quantity: The number of units.
 *
 * Output:
 *   - The line's total in cents.
 */
export function lineTotal(unitPrice: Cents, quantity: number): Cents {
  return unitPrice * quantity;
}

/**
 * Name: priceCart
 * Purpose: Resolve each cart line against the catalog and total the cart.
 * Inputs:
 *   - cart: The cart to price.
 *   - catalog: The products the cart's variant IDs refer to.
 *
 * Output:
 *   - An object with the priced lines in cart order and the cart's Totals.
 *   Throws an Error if a line names a variant that is not in the catalog.
 */
export function priceCart(cart: Cart, catalog: readonly Product[]): { lines: PricedLine[]; totals: Totals } {
  const lines: PricedLine[] = [];
  let subtotal = 0;
  for (const { variantId, quantity } of cart) {
    const found = findVariant(catalog, variantId);
    if (!found) throw new Error(`Cart holds unknown variant ${variantId}`);
    const total = lineTotal(found.variant.price, quantity);
    lines.push({ ...found, quantity, lineTotal: total });
    subtotal += total;
  }
  return { lines, totals: totalsFor(subtotal) };
}
