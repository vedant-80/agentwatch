import type { ReactNode } from "react";
import { resultsRoute } from "../routing/route";
import type { Navigate } from "../routing/useRoute";
import { RouteLink } from "./RouteLink";

/**
 * Name: ShopNotice
 * Purpose: Show a cart, checkout or order page that has nothing to list, with a way back to the chairs.
 * Inputs:
 *   - className: The page's section class, such as "cart-page".
 *   - heading: The page heading.
 *   - navigate: Function that changes the route.
 *   - children: The explanation shown under the heading.
 *
 * Output:
 *   - A section element ending in a "Continue shopping" link to the unfiltered results.
 */
export function ShopNotice({ className, heading, navigate, children }: {
  className: string;
  heading: string;
  navigate: Navigate;
  children: ReactNode;
}) {
  return (
    <section className={className}>
      <h1>{heading}</h1>
      {children}
      <RouteLink to={resultsRoute()} navigate={navigate}>Continue shopping</RouteLink>
    </section>
  );
}

/**
 * Name: EmptyCartNotice
 * Purpose: Tell the shopper the cart is empty, on the cart page or at checkout.
 * Inputs:
 *   - className: The page's section class.
 *   - heading: The page heading.
 *   - navigate: Function that changes the route.
 *
 * Output:
 *   - A ShopNotice saying "Your cart is empty."
 */
export function EmptyCartNotice({ className, heading, navigate }: { className: string; heading: string; navigate: Navigate }) {
  return (
    <ShopNotice className={className} heading={heading} navigate={navigate}>
      <p className="empty">Your cart is empty.</p>
    </ShopNotice>
  );
}
