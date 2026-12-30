import { useEffect, useLayoutEffect, useRef } from "react";
import { publishCart, watchClicks } from "./bridge";
import { cartQuantity } from "./cart/cart";
import { findProduct, selectVariant } from "./catalog/lookup";
import { catalog } from "./catalog/products";
import { search } from "./catalog/query";
import type { Variant } from "./catalog/types";
import { priceCart } from "./checkout/pricing";
import type { Shop, ShopSnapshot } from "./checkout/shop";
import { useShop } from "./checkout/useShop";
import { CartPage } from "./components/CartPage";
import { CheckoutPage } from "./components/CheckoutPage";
import { Header } from "./components/Header";
import { NotFound } from "./components/NotFound";
import { OrderPage } from "./components/OrderPage";
import { ProductPage } from "./components/ProductPage";
import { ResultsPage } from "./components/ResultsPage";
import type { Route } from "./routing/route";
import type { Navigate } from "./routing/useRoute";
import { useRoute } from "./routing/useRoute";

/**
 * Name: Page
 * Purpose: Resolve the current route against the catalog and shop state and render its page. Pages receive the
 *   data they show and callbacks for changes rather than reading the catalog or shop themselves.
 * Inputs:
 *   - route: The current Route. The bot fixture is rendered by main.tsx, never here.
 *   - navigate: Function that changes the route.
 *   - snapshot: The current cart and placed orders.
 *   - shop: The Shop that changes them.
 *
 * Output:
 *   - The page element for the route.
 */
function Page({ route, navigate, snapshot, shop }: { route: Route; navigate: Navigate; snapshot: ShopSnapshot; shop: Shop }) {
  /**
   * Name: addVariant
   * Purpose: Add one unit of the variant the shopper chose to the cart.
   * Inputs:
   *   - variant: The variant to add.
   *
   * Output:
   *   - None (void)
   */
  function addVariant(variant: Variant) {
    shop.add(variant.id);
  }

  /**
   * Name: changeQuantity
   * Purpose: Set how many units of a cart line to buy.
   * Inputs:
   *   - variantId: The line to change.
   *   - quantity: The quantity chosen from the menu.
   *
   * Output:
   *   - None (void)
   */
  function changeQuantity(variantId: string, quantity: number) {
    shop.setQuantity(variantId, quantity);
  }

  /**
   * Name: removeLine
   * Purpose: Delete a cart line.
   * Inputs:
   *   - variantId: The line to delete.
   *
   * Output:
   *   - None (void)
   */
  function removeLine(variantId: string) {
    shop.remove(variantId);
  }

  /**
   * Name: placeOrder
   * Purpose: Purchase the cart and show its confirmation in place of the checkout entry, so Back cannot return to
   *   a checkout that would purchase again. A repeated click finds the cart empty and does nothing.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function placeOrder() {
    const order = shop.placeOrder();
    if (order) navigate({ page: "order", orderId: order.id }, "replace");
  }

  switch (route.page) {
    case "results":
      return <ResultsPage query={route.query} matches={search(catalog, route.query)} navigate={navigate} />;
    case "product": {
      const product = findProduct(catalog, route.slug);
      if (!product) return <NotFound navigate={navigate} />;
      const variant = selectVariant(product, route.variantId);
      return <ProductPage key={product.slug} product={product} variant={variant} navigate={navigate} onAdd={addVariant} />;
    }
    case "cart": {
      const { lines, totals } = priceCart(snapshot.cart, catalog);
      return <CartPage lines={lines} totals={totals} navigate={navigate} onQuantity={changeQuantity} onRemove={removeLine} />;
    }
    case "checkout": {
      const { lines, totals } = priceCart(snapshot.cart, catalog);
      return <CheckoutPage lines={lines} totals={totals} navigate={navigate} onPlaceOrder={placeOrder} />;
    }
    case "order":
      return <OrderPage order={snapshot.orders.get(route.orderId)} orderId={route.orderId} navigate={navigate} />;
    case "fixture":
    case "not-found":
      return <NotFound navigate={navigate} />;
  }
}

/**
 * Name: App
 * Purpose: Run the Chairly storefront: route between pages, hold the cart and orders in memory and connect the
 *   embedded store to the shell's event bridge. A refresh starts with an empty cart and no orders.
 * Inputs:
 *   - None
 *
 * Output:
 *   - A React element containing the header and the current page.
 */
export function App() {
  const [route, navigate] = useRoute();
  const [snapshot, shop] = useShop(catalog);
  const quantity = cartQuantity(snapshot.cart);
  const reported = useRef(0);
  useLayoutEffect(watchClicks, []);

  /**
   * Name: reportQuantity
   * Purpose: Publish the cart quantity to the shell whenever it changes, including back to zero after a removal or
   *   a purchase. The empty cart on first load is not a change and is not published.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function reportQuantity() {
    if (quantity === reported.current) return;
    reported.current = quantity;
    publishCart(quantity);
  }
  useEffect(reportQuantity, [quantity]);

  return (
    <>
      <Header route={route} navigate={navigate} quantity={quantity} />
      <main className="store-main">
        <Page route={route} navigate={navigate} snapshot={snapshot} shop={shop} />
      </main>
    </>
  );
}
