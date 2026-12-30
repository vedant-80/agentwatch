import { useEffect, useLayoutEffect } from "react";
import { publishCart, watchClicks } from "./bridge";
import { cartQuantity } from "./cart/cart";
import { useCart } from "./cart/useCart";
import { findProduct, selectVariant } from "./catalog/lookup";
import { catalog } from "./catalog/products";
import { search } from "./catalog/query";
import type { Variant } from "./catalog/types";
import { Header } from "./components/Header";
import { NotFound } from "./components/NotFound";
import { ProductPage } from "./components/ProductPage";
import { ResultsPage } from "./components/ResultsPage";
import type { Route } from "./routing/route";
import type { Navigate } from "./routing/useRoute";
import { useRoute } from "./routing/useRoute";

/**
 * Name: Page
 * Purpose: Resolve the current route against the catalog and render its page. Pages receive the products they
 *   show rather than reading the catalog themselves.
 * Inputs:
 *   - route: The current Route. The bot fixture is rendered by main.tsx, never here.
 *   - navigate: Function that changes the route.
 *   - onAdd: Called with a variant the shopper adds to the cart.
 *
 * Output:
 *   - The results, product or not-found page element.
 */
function Page({ route, navigate, onAdd }: { route: Route; navigate: Navigate; onAdd: (variant: Variant) => void }) {
  switch (route.page) {
    case "results":
      return <ResultsPage query={route.query} matches={search(catalog, route.query)} navigate={navigate} />;
    case "product": {
      const product = findProduct(catalog, route.slug);
      if (!product) return <NotFound navigate={navigate} />;
      const variant = selectVariant(product, route.variantId);
      return <ProductPage key={product.slug} product={product} variant={variant} navigate={navigate} onAdd={onAdd} />;
    }
    case "fixture":
    case "not-found":
      return <NotFound navigate={navigate} />;
  }
}

/**
 * Name: App
 * Purpose: Run the Chairly storefront: route between pages, hold the cart in memory and connect the embedded
 *   store to the shell's event bridge. A refresh starts with an empty cart.
 * Inputs:
 *   - None
 *
 * Output:
 *   - A React element containing the header and the current page.
 */
export function App() {
  const [route, navigate] = useRoute();
  const { cart, add } = useCart();
  const quantity = cartQuantity(cart);
  useLayoutEffect(watchClicks, []);

  /**
   * Name: reportQuantity
   * Purpose: Publish positive cart quantities to the shell after render, skipping the initial empty cart.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function reportQuantity() {
    if (quantity > 0) publishCart(quantity);
  }
  useEffect(reportQuantity, [quantity]);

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
    add(variant.id);
  }

  return (
    <>
      <Header route={route} navigate={navigate} quantity={quantity} />
      <main className="store-main">
        <Page route={route} navigate={navigate} onAdd={addVariant} />
      </main>
    </>
  );
}
