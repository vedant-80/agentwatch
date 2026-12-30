/** One cart line: a product variant and how many units of it are in the cart. */
export type CartLine = { variantId: string; quantity: number };

/** The cart is an ordered list of lines, at most one per variant. */
export type Cart = readonly CartLine[];

export const emptyCart: Cart = [];

/**
 * Name: addToCart
 * Purpose: Add units of a variant, increasing its existing line or appending a new one.
 * Inputs:
 *   - cart: The current cart.
 *   - variantId: The variant to add.
 *   - quantity: Positive integer number of units to add. Defaults to 1.
 *
 * Output:
 *   - A new Cart. The input cart is not modified.
 */
export function addToCart(cart: Cart, variantId: string, quantity = 1): Cart {
  if (!Number.isInteger(quantity) || quantity < 1) throw new RangeError(`Cannot add ${quantity} units`);
  const existing = cart.some(
    /**
     * Name: isSameVariant
     * Purpose: Find a line for the variant being added.
     * Inputs:
     *   - line: One cart line.
     *
     * Output:
     *   - A boolean that is true when the line holds the variant.
     */
    function isSameVariant(line) {
      return line.variantId === variantId;
    },
  );
  if (!existing) return [...cart, { variantId, quantity }];
  return cart.map(
    /**
     * Name: increaseLine
     * Purpose: Raise the quantity of the matching line and keep the others unchanged.
     * Inputs:
     *   - line: One cart line.
     *
     * Output:
     *   - The same line, or a copy with the added quantity.
     */
    function increaseLine(line) {
      return line.variantId === variantId ? { ...line, quantity: line.quantity + quantity } : line;
    },
  );
}

/**
 * Name: cartQuantity
 * Purpose: Count every unit in the cart across all lines.
 * Inputs:
 *   - cart: The cart to count.
 *
 * Output:
 *   - A non-negative integer number of units.
 */
export function cartQuantity(cart: Cart): number {
  return cart.reduce(
    /**
     * Name: addLine
     * Purpose: Accumulate one line's quantity.
     * Inputs:
     *   - total: Units counted so far.
     *   - line: The next cart line.
     *
     * Output:
     *   - The running total including this line.
     */
    function addLine(total, line) {
      return total + line.quantity;
    },
    0,
  );
}
