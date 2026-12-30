import type { ReactElement } from "react";
import { formatPrice, variantName } from "../catalog/format";
import { demoPayment, demoShipping } from "../checkout/order";
import type { PricedLine, Totals } from "../checkout/pricing";
import { resultsRoute } from "../routing/route";
import type { Navigate } from "../routing/useRoute";
import { OrderSummary } from "./OrderSummary";
import { RouteLink } from "./RouteLink";

/**
 * Name: ShippingAddress
 * Purpose: Show the fictional delivery details every order uses.
 * Inputs:
 *   - None
 *
 * Output:
 *   - An address element.
 */
export function ShippingAddress() {
  return (
    <address>
      {demoShipping.name}<br />
      {demoShipping.street}<br />
      {demoShipping.city}, {demoShipping.region} {demoShipping.postalCode}
    </address>
  );
}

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
  if (lines.length === 0) {
    return (
      <section className="checkout-page">
        <h1>Checkout</h1>
        <p className="empty">Your cart is empty.</p>
        <RouteLink to={resultsRoute()} navigate={navigate}>Continue shopping</RouteLink>
      </section>
    );
  }
  const items: ReactElement[] = [];
  for (const { product, variant, quantity, lineTotal } of lines) {
    items.push(<li key={variant.id}>{quantity} × {variantName(product, variant.color)} <span>{formatPrice(lineTotal)}</span></li>);
  }
  return (
    <section className="checkout-page">
      <h1>Checkout</h1>
      <p className="demo-note">Chairly is a demonstration store. Nothing is charged or shipped, and no details are needed.</p>
      <div className="cart-layout">
        <div>
          <h2>Deliver to</h2>
          <ShippingAddress />
          <h2>Payment</h2>
          <label className="payment"><input type="radio" name="payment" checked readOnly /> {demoPayment}</label>
          <h2>Items</h2>
          <ul className="checkout-items" aria-label="Items">{items}</ul>
        </div>
        <aside className="cart-aside">
          <OrderSummary totals={totals} />
          <button type="button" onClick={onPlaceOrder}>Place order</button>
        </aside>
      </div>
    </section>
  );
}
