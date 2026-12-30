import { formatPrice } from "../catalog/format";
import type { Totals } from "../checkout/pricing";

/**
 * Name: OrderSummary
 * Purpose: Show subtotal, shipping, tax and total as a labeled description list.
 * Inputs:
 *   - totals: The amounts to show, in cents.
 *
 * Output:
 *   - A dl element labeled "Order summary". Free shipping reads "Free".
 */
export function OrderSummary({ totals }: { totals: Totals }) {
  return (
    <dl className="summary" aria-label="Order summary">
      <dt>Subtotal</dt><dd>{formatPrice(totals.subtotal)}</dd>
      <dt>Shipping</dt><dd>{totals.shipping === 0 ? "Free" : formatPrice(totals.shipping)}</dd>
      <dt>Tax</dt><dd>{formatPrice(totals.tax)}</dd>
      <dt className="summary-total">Total</dt><dd className="summary-total">{formatPrice(totals.total)}</dd>
    </dl>
  );
}
