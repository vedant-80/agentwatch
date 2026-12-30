import { useState, useSyncExternalStore } from "react";
import type { Product } from "../catalog/types";
import { Shop, type ShopSnapshot } from "./shop";

/**
 * Name: useShop
 * Purpose: Create one in-memory Shop for the lifetime of the component and re-render whenever it changes.
 *   A refresh creates a new Shop, so the cart and orders start empty.
 * Inputs:
 *   - catalog: The products whose variants can be bought.
 *
 * Output:
 *   - A [snapshot, shop] pair: the current cart and orders, and the Shop to change them.
 */
export function useShop(catalog: readonly Product[]): [ShopSnapshot, Shop] {
  const [shop] = useState(
    /**
     * Name: createShop
     * Purpose: Build the Shop once, on first render.
     * Inputs:
     *   - None
     *
     * Output:
     *   - A new Shop over the catalog.
     */
    function createShop() {
      return new Shop(catalog);
    },
  );
  const snapshot = useSyncExternalStore(shop.subscribe, shop.getSnapshot);
  return [snapshot, shop];
}
