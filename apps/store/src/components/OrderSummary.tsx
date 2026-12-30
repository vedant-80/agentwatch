import type { ReactNode } from "react";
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

/**
 * Name: SummaryLayout
 * Purpose: Lay out the cart, checkout and confirmation pages: their content beside an aside holding the order
 *   summary and the page's next steps.
 * Inputs:
 *   - totals: The amounts the order summary shows, in cents.
 *   - actions: The links or button shown under the summary.
 *   - children: The page's main content.
 *
 * Output:
 *   - A two-column layout element.
 */
export function SummaryLayout({ totals, actions, children }: { totals: Totals; actions: ReactNode; children: ReactNode }) {
  return (
    <div className="cart-layout">
      {children}
      <aside className="cart-aside">
        <OrderSummary totals={totals} />
        {actions}
      </aside>
    </div>
  );
}
