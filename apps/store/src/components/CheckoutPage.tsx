import type { ReactElement } from "react";
import { variantName } from "../catalog/format";
import { demoPayment, demoShipping } from "../checkout/order";
import type { PricedLine, Totals } from "../checkout/pricing";
import type { Navigate } from "../routing/useRoute";
import { SummaryLayout } from "./OrderSummary";
import { PurchaseItem, PurchaseItems, ShippingAddress } from "./PurchaseDetails";
import { EmptyCartNotice } from "./ShopNotice";

/**
 * Name: CheckoutPage
 * Purpose: Confirm a fictional purchase with prefilled delivery details and demo payment, so the whole
 *   checkout works without typing, real information or payment details.
 * Inputs:
 *   - lines: The priced cart lines being purchased.
 *   - totals: The cart's totals.
 *   - navigate: Function that changes the route.
 *   - onPlaceOrder: Called when the shopper places the order.
 *
 * Output:
 *   - A section element with delivery, payment, items and the Place order button, or an empty-cart message.
 */
export function CheckoutPage({ lines, totals, navigate, onPlaceOrder }: {
  lines: PricedLine[];
  totals: Totals;
  navigate: Navigate;
  onPlaceOrder: () => void;
}) {
  if (lines.length === 0) return <EmptyCartNotice className="checkout-page" heading="Checkout" navigate={navigate} />;
  const items: ReactElement[] = [];
  for (const { product, variant, quantity, lineTotal } of lines) {
    items.push(<PurchaseItem key={variant.id} quantity={quantity} name={variantName(product, variant.color)} total={lineTotal} />);
  }
  return (
    <section className="checkout-page">
      <h1>Checkout</h1>
      <p className="demo-note">Chairly is a demonstration store. Nothing is charged or shipped, and no details are needed.</p>
      <SummaryLayout totals={totals} actions={<button type="button" onClick={onPlaceOrder}>Place order</button>}>
        <div>
          <h2>Deliver to</h2>
          <ShippingAddress address={demoShipping} />
          <h2>Payment</h2>
          <label className="payment"><input type="radio" name="payment" checked readOnly /> {demoPayment}</label>
          <h2>Items</h2>
          <PurchaseItems label="Items">{items}</PurchaseItems>
        </div>
      </SummaryLayout>
    </section>
  );
}
