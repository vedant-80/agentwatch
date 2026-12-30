import { useCallback, useState } from "react";
import { addToCart, emptyCart, type Cart } from "./cart";

/** The in-memory cart and the operations a page may perform on it. */
export type CartState = {
  cart: Cart;
  add: (variantId: string) => void;
};

/**
 * Name: useCart
 * Purpose: Hold the shopper's cart in React state, starting empty on every page load. The cart rules live in
 *   cart.ts; this hook only stores their results.
 * Inputs:
 *   - None
 *
 * Output:
 *   - A CartState with the current cart and a stable add function.
 */
export function useCart(): CartState {
  const [cart, setCart] = useState<Cart>(emptyCart);

  const add = useCallback(
    /**
     * Name: add
     * Purpose: Add one unit of a variant, deriving the next cart from the latest one so rapid clicks all count.
     * Inputs:
     *   - variantId: The variant to add.
     *
     * Output:
     *   - None (void)
     */
    function add(variantId: string) {
      setCart(
        /**
         * Name: withVariant
         * Purpose: Derive the next cart from the current one.
         * Inputs:
         *   - current: The cart before this addition.
         *
         * Output:
         *   - The cart with one more unit of the variant.
         */
        function withVariant(current) {
          return addToCart(current, variantId);
        },
      );
    },
    [],
  );

  return { cart, add };
}
