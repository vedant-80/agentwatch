import type { ReactElement } from "react";
import { formatPrice } from "../catalog/format";
import { colors } from "../catalog/types";
import type { Order } from "../checkout/order";
import { resultsRoute } from "../routing/route";
import type { Navigate } from "../routing/useRoute";
import { ShippingAddress } from "./CheckoutPage";
import { OrderSummary } from "./OrderSummary";
import { RouteLink } from "./RouteLink";

/**
 * Name: OrderPage
 * Purpose: Confirm a placed order with its number, purchased variants, totals and delivery details. Orders live in
 *   memory, so after a refresh the number is unknown and the page says so instead of placing anything again.
 * Inputs:
 *   - order: The placed order, or undefined when the number is unknown.
 *   - orderId: The order number from the URL.
 *   - navigate: Function that changes the route.
 *
 * Output:
 *   - A section element with the confirmation or an unknown-order message.
 */
export function OrderPage({ order, orderId, navigate }: { order: Order | undefined; orderId: string; navigate: Navigate }) {
  if (!order) {
    return (
      <section className="order-page">
        <h1>We couldn't find order {orderId}</h1>
        <p>Orders are kept only until the page is refreshed.</p>
        <RouteLink to={resultsRoute()} navigate={navigate}>Continue shopping</RouteLink>
      </section>
    );
  }
  const items: ReactElement[] = [];
  for (const line of order.lines) {
    items.push(
      <li key={line.variantId}>
        {line.quantity} × {colors[line.color]} {line.name} <span>{formatPrice(line.unitPrice * line.quantity)}</span>
      </li>,
    );
  }
  return (
    <section className="order-page">
      <h1>Thank you for your order</h1>
      <p className="order-number">Order {order.id} is confirmed.</p>
      <div className="cart-layout">
        <div>
          <h2>Items</h2>
          <ul className="checkout-items" aria-label="Purchased items">{items}</ul>
          <h2>Deliver to</h2>
          <ShippingAddress />
          <p>{order.payment}</p>
        </div>
        <aside className="cart-aside">
          <OrderSummary totals={order.totals} />
          <RouteLink to={resultsRoute()} navigate={navigate}>Continue shopping</RouteLink>
        </aside>
      </div>
    </section>
  );
}
