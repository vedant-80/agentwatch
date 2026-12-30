import type { ChangeEvent, ReactElement } from "react";
import { maxLineQuantity } from "../cart/cart";
import { formatPrice, variantName } from "../catalog/format";
import { categories } from "../catalog/types";
import type { PricedLine, Totals } from "../checkout/pricing";
import { productRoute, resultsRoute } from "../routing/route";
import type { Navigate } from "../routing/useRoute";
import { ChairImage } from "./ChairImage";
import { OrderSummary } from "./OrderSummary";
import { RouteLink } from "./RouteLink";

/**
 * Name: CartLineItem
 * Purpose: Show one cart line with a quantity menu and a Remove button, both named after the variant.
 * Inputs:
 *   - line: The priced cart line.
 *   - navigate: Function that changes the route.
 *   - onQuantity: Called with the variant ID and the chosen quantity.
 *   - onRemove: Called with the variant ID to delete the line.
 *
 * Output:
 *   - A list item element.
 */
function CartLineItem({ line, navigate, onQuantity, onRemove }: {
  line: PricedLine;
  navigate: Navigate;
  onQuantity: (variantId: string, quantity: number) => void;
  onRemove: (variantId: string) => void;
}) {
  const { product, variant, quantity, lineTotal } = line;
  const name = variantName(product, variant.color);
  const options: ReactElement[] = [];
  for (let value = 1; value <= maxLineQuantity; value++) options.push(<option key={value} value={value}>{value}</option>);

  /**
   * Name: chooseQuantity
   * Purpose: Apply the quantity picked from the menu.
   * Inputs:
   *   - event: The select element's change event.
   *
   * Output:
   *   - None (void)
   */
  function chooseQuantity(event: ChangeEvent<HTMLSelectElement>) {
    onQuantity(variant.id, Number(event.target.value));
  }

  /**
   * Name: removeLine
   * Purpose: Delete this line from the cart.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function removeLine() {
    onRemove(variant.id);
  }

  return (
    <li className="cart-line">
      <RouteLink to={productRoute(product.slug, variant.id)} navigate={navigate}>
        <ChairImage product={product} color={variant.color} />
      </RouteLink>
      <div>
        <small className="card-kind">{categories[product.category]}</small>
        <p className="cart-line-name">{name}</p>
        <p className="cart-line-unit">{formatPrice(variant.price)} each</p>
      </div>
      <label className="quantity">
        Qty
        <select aria-label={`Quantity for ${name}`} value={quantity} onChange={chooseQuantity}>{options}</select>
      </label>
      <p className="cart-line-total">{formatPrice(lineTotal)}</p>
      <button type="button" className="secondary" aria-label={`Remove ${name}`} onClick={removeLine}>Remove</button>
    </li>
  );
}

/**
 * Name: CartPage
 * Purpose: Let the shopper review and edit the cart and proceed to checkout without typing.
 * Inputs:
 *   - lines: The priced cart lines in cart order.
 *   - totals: The cart's totals.
 *   - navigate: Function that changes the route.
 *   - onQuantity: Called with a variant ID and its new quantity.
 *   - onRemove: Called with the variant ID to delete.
 *
 * Output:
 *   - A section element with the lines and summary, or an empty-cart message.
 */
export function CartPage({ lines, totals, navigate, onQuantity, onRemove }: {
  lines: PricedLine[];
  totals: Totals;
  navigate: Navigate;
  onQuantity: (variantId: string, quantity: number) => void;
  onRemove: (variantId: string) => void;
}) {
  if (lines.length === 0) {
    return (
      <section className="cart-page">
        <h1>Your cart</h1>
        <p className="empty">Your cart is empty.</p>
        <RouteLink to={resultsRoute()} navigate={navigate}>Continue shopping</RouteLink>
      </section>
    );
  }
  const items: ReactElement[] = [];
  for (const line of lines) {
    items.push(<CartLineItem key={line.variant.id} line={line} navigate={navigate} onQuantity={onQuantity} onRemove={onRemove} />);
  }
  return (
    <section className="cart-page">
      <h1>Your cart</h1>
      <div className="cart-layout">
        <ul className="cart-lines" aria-label="Cart items">{items}</ul>
        <aside className="cart-aside">
          <OrderSummary totals={totals} />
          <RouteLink className="button-link" to={{ page: "checkout" }} navigate={navigate}>Proceed to checkout</RouteLink>
          <RouteLink to={resultsRoute()} navigate={navigate}>Continue shopping</RouteLink>
        </aside>
      </div>
    </section>
  );
}
