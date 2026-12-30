import type { ReactNode } from "react";
import { formatPrice } from "../catalog/format";
import type { Cents } from "../catalog/types";
import type { ShippingDetails } from "../checkout/order";

/**
 * Name: ShippingAddress
 * Purpose: Show the delivery details of a purchase.
 * Inputs:
 *   - address: The fictional delivery details to show: the checkout's demo details, or an order's snapshot.
 *
 * Output:
 *   - An address element.
 */
export function ShippingAddress({ address }: { address: ShippingDetails }) {
  return (
    <address>
      {address.name}<br />
      {address.street}<br />
      {address.city}, {address.region} {address.postalCode}
    </address>
  );
}

/**
 * Name: PurchaseItems
 * Purpose: List the lines of a purchase as read-only rows, on checkout and on the confirmation.
 * Inputs:
 *   - label: The list's accessible name, such as "Items" or "Purchased items".
 *   - children: PurchaseItem elements, one per line.
 *
 * Output:
 *   - A labeled list element.
 */
export function PurchaseItems({ label, children }: { label: string; children: ReactNode }) {
  return <ul className="checkout-items" aria-label={label}>{children}</ul>;
}

/**
 * Name: PurchaseItem
 * Purpose: Show one purchased line as its quantity, variant name and line total.
 * Inputs:
 *   - quantity: The number of units.
 *   - name: The variant's name, such as "Black Alder Task Chair".
 *   - total: The line total in cents.
 *
 * Output:
 *   - A list item such as "3 × Black Alder Task Chair $387.00".
 */
export function PurchaseItem({ quantity, name, total }: { quantity: number; name: string; total: Cents }) {
  return <li>{quantity} × {name} <span>{formatPrice(total)}</span></li>;
}
