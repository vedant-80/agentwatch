import { describe, expect, test } from "vitest";
import { addToCart, cartQuantity, emptyCart, maxLineQuantity, removeFromCart, setQuantity } from "./cart";

describe("cart",
  /**
   * Name: registerCartTests
   * Purpose: Register cases for adding variants and counting units.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function registerCartTests() {
    test("keeps one line per variant in first-added order without mutating the previous cart",
      /**
       * Name: checkAdding
       * Purpose: Adding a new variant appends a line; adding it again raises that line.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkAdding() {
        const one = addToCart(emptyCart, "alder-task-chair-black");
        const two = addToCart(one, "fenn-dining-chair-white", 2);
        const three = addToCart(two, "alder-task-chair-black");
        expect(emptyCart).toEqual([]);
        expect(one).toEqual([{ variantId: "alder-task-chair-black", quantity: 1 }]);
        expect(two).toEqual([
          { variantId: "alder-task-chair-black", quantity: 1 },
          { variantId: "fenn-dining-chair-white", quantity: 2 },
        ]);
        expect(three).toEqual([
          { variantId: "alder-task-chair-black", quantity: 2 },
          { variantId: "fenn-dining-chair-white", quantity: 2 },
        ]);
        expect([cartQuantity(emptyCart), cartQuantity(one), cartQuantity(two), cartQuantity(three)]).toEqual([0, 1, 3, 4]);
      });

    test("refuses quantities that are not positive integers",
      /**
       * Name: checkInvalidQuantity
       * Purpose: Zero, negative and fractional quantities throw instead of corrupting the cart.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkInvalidQuantity() {
        for (const quantity of [0, -1, 1.5, Number.NaN]) {
          expect(
            /**
             * Name: addInvalid
             * Purpose: Attempt the invalid addition.
             * Inputs:
             *   - None
             *
             * Output:
             *   - Never returns normally.
             */
            function addInvalid() {
              addToCart(emptyCart, "alder-task-chair-black", quantity);
            },
          ).toThrow(RangeError);
        }
      });

    test("changes and removes lines in place, ignoring unknown variants",
      /**
       * Name: checkEditing
       * Purpose: setQuantity keeps a line's position, removeFromCart deletes only that line, and neither mutates.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkEditing() {
        const cart = addToCart(addToCart(emptyCart, "alder-task-chair-black"), "perch-bar-stool-white");
        const changed = setQuantity(cart, "alder-task-chair-black", 3);
        expect(changed).toEqual([
          { variantId: "alder-task-chair-black", quantity: 3 },
          { variantId: "perch-bar-stool-white", quantity: 1 },
        ]);
        expect(cart[0].quantity).toBe(1);
        expect(removeFromCart(changed, "alder-task-chair-black")).toEqual([{ variantId: "perch-bar-stool-white", quantity: 1 }]);
        expect(removeFromCart(removeFromCart(changed, "alder-task-chair-black"), "perch-bar-stool-white")).toEqual([]);
        expect(setQuantity(cart, "unknown", 2)).toEqual(cart);
        expect(removeFromCart(cart, "unknown")).toEqual(cart);
      });

    test("bounds each line between 1 and the menu maximum",
      /**
       * Name: checkLineBounds
       * Purpose: setQuantity rejects values the menu cannot show, and repeated adds stop at the maximum.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkLineBounds() {
        const cart = addToCart(emptyCart, "alder-task-chair-black");
        expect(setQuantity(cart, "alder-task-chair-black", maxLineQuantity)[0].quantity).toBe(maxLineQuantity);
        for (const quantity of [0, -1, 2.5, maxLineQuantity + 1, Number.NaN]) {
          expect(
            /**
             * Name: setInvalid
             * Purpose: Attempt the invalid quantity change.
             * Inputs:
             *   - None
             *
             * Output:
             *   - Never returns normally.
             */
            function setInvalid() {
              setQuantity(cart, "alder-task-chair-black", quantity);
            },
          ).toThrow(RangeError);
        }
        let full = cart;
        for (let i = 0; i < maxLineQuantity + 3; i++) full = addToCart(full, "alder-task-chair-black");
        expect(cartQuantity(full)).toBe(maxLineQuantity);
        expect(
          /**
           * Name: addTooMany
           * Purpose: Attempt to start a line above the maximum.
           * Inputs:
           *   - None
           *
           * Output:
           *   - Never returns normally.
           */
          function addTooMany() {
            addToCart(emptyCart, "fenn-dining-chair-black", maxLineQuantity + 1);
          },
        ).toThrow(RangeError);
      });
  },
);
