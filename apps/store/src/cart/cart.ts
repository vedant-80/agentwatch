/** One cart line: a product variant and how many units of it are in the cart. */
export type CartLine = { variantId: string; quantity: number };

/** The cart is an ordered list of lines, at most one per variant. */
export type Cart = readonly CartLine[];

export const emptyCart: Cart = [];

/**
 * Name: addToCart
 * Purpose: Add units of a variant, increasing its existing line or appending a new one. An existing line is
 *   capped at maxLineQuantity, so repeated Add to cart clicks never exceed what the quantity menu can show.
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
  if (!existing) {
    if (quantity > maxLineQuantity) throw new RangeError(`Cannot hold more than ${maxLineQuantity} units of one variant`);
    return [...cart, { variantId, quantity }];
  }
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
      return line.variantId === variantId ? { ...line, quantity: Math.min(line.quantity + quantity, maxLineQuantity) } : line;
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

/** The most units of one variant a shopper can hold; the quantity menu offers 1 through this value. */
export const maxLineQuantity = 10;

/**
 * Name: setQuantity
 * Purpose: Change the number of units on an existing line, keeping its position in the cart.
 * Inputs:
 *   - cart: The current cart.
 *   - variantId: The line to change.
 *   - quantity: Integer from 1 to maxLineQuantity. Use removeFromCart to delete a line.
 *
 * Output:
 *   - A new Cart. The input cart is not modified, and an unknown variant leaves it unchanged.
 */
export function setQuantity(cart: Cart, variantId: string, quantity: number): Cart {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > maxLineQuantity) {
    throw new RangeError(`Quantity must be an integer from 1 to ${maxLineQuantity}, not ${quantity}`);
  }
  return cart.map(
    /**
     * Name: replaceQuantity
     * Purpose: Set the quantity of the matching line and keep the others unchanged.
     * Inputs:
     *   - line: One cart line.
     *
     * Output:
     *   - The same line, or a copy with the new quantity.
     */
    function replaceQuantity(line) {
      return line.variantId === variantId ? { ...line, quantity } : line;
    },
  );
}

/**
 * Name: removeFromCart
 * Purpose: Delete a variant's line from the cart.
 * Inputs:
 *   - cart: The current cart.
 *   - variantId: The line to delete.
 *
 * Output:
 *   - A new Cart without that line. An unknown variant leaves the contents unchanged.
 */
export function removeFromCart(cart: Cart, variantId: string): Cart {
  return cart.filter(
    /**
     * Name: isKept
     * Purpose: Keep every line except the one being removed.
     * Inputs:
     *   - line: One cart line.
     *
     * Output:
     *   - A boolean that is true for lines to keep.
     */
    function isKept(line) {
      return line.variantId !== variantId;
    },
  );
}
