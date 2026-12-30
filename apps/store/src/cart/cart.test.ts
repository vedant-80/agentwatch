import { describe, expect, test } from "vitest";
import { addToCart, cartQuantity, emptyCart } from "./cart";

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
  },
);
