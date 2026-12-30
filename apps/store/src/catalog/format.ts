import { colors, type Cents, type Color, type Product } from "./types";

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/**
 * Name: formatPrice
 * Purpose: Render an integer cent amount as US dollars with two decimals.
 * Inputs:
 *   - cents: A price in integer US cents.
 *
 * Output:
 *   - A string such as "$149.99" or "$150.00".
 */
export function formatPrice(cents: Cents): string {
  return dollars.format(cents / 100);
}

/**
 * Name: formatLimit
 * Purpose: Label a price-filter upper bound in whole dollars.
 * Inputs:
 *   - cents: A filter limit in integer US cents.
 *
 * Output:
 *   - A string such as "Under $150".
 */
export function formatLimit(cents: Cents): string {
  return `Under $${Math.round(cents / 100)}`;
}

/**
 * Name: formatDelivery
 * Purpose: Describe a delivery window in business days.
 * Inputs:
 *   - delivery: The minimum and maximum number of business days.
 *
 * Output:
 *   - A string such as "Delivers in 3–5 business days".
 */
export function formatDelivery(delivery: { minDays: number; maxDays: number }): string {
  return `Delivers in ${delivery.minDays}–${delivery.maxDays} business days`;
}

/**
 * Name: variantName
 * Purpose: Name one color of a product the way shoppers and image labels see it.
 * Inputs:
 *   - product: Anything carrying the product's display name: a catalog Product or a placed order line.
 *   - color: The variant's upholstery color.
 *
 * Output:
 *   - A string such as "Black Alder Task Chair".
 */
export function variantName(product: Pick<Product, "name">, color: Color): string {
  return `${colors[color]} ${product.name}`;
}
