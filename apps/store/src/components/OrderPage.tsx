import type { ReactElement } from "react";
import { variantName } from "../catalog/format";
import type { Order } from "../checkout/order";
import { lineTotal } from "../checkout/pricing";
import { resultsRoute } from "../routing/route";
import type { Navigate } from "../routing/useRoute";
import { SummaryLayout } from "./OrderSummary";
import { PurchaseItem, PurchaseItems, ShippingAddress } from "./PurchaseDetails";
import { RouteLink } from "./RouteLink";
import { ShopNotice } from "./ShopNotice";

/**
 * Name: OrderPage
 * Purpose: Confirm a placed order with its number, purchased variants, totals and delivery details, all read from
 *   the order's own snapshot. Orders live in memory, so after a refresh the number is unknown and the page says so
 *   instead of placing anything again.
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
      <ShopNotice className="order-page" heading={`We couldn't find order ${orderId}`} navigate={navigate}>
        <p>Orders are kept only until the page is refreshed.</p>
      </ShopNotice>
    );
  }
  const items: ReactElement[] = [];
  for (const line of order.lines) {
    items.push(
      <PurchaseItem key={line.variantId} quantity={line.quantity} name={variantName(line, line.color)} total={lineTotal(line.unitPrice, line.quantity)} />,
    );
  }
  return (
    <section className="order-page">
      <h1>Thank you for your order</h1>
      <p className="order-number">Order {order.id} is confirmed.</p>
      <SummaryLayout totals={order.totals} actions={<RouteLink to={resultsRoute()} navigate={navigate}>Continue shopping</RouteLink>}>
        <div>
          <h2>Items</h2>
          <PurchaseItems label="Purchased items">{items}</PurchaseItems>
          <h2>Deliver to</h2>
          <ShippingAddress address={order.shipTo} />
          <p>{order.payment}</p>
        </div>
      </SummaryLayout>
    </section>
  );
}
