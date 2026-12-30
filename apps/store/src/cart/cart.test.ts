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

    test("allows exactly ten units of one variant, whether set, added at once or added one by one",
      /**
       * Name: checkTenUnitLimit
       * Purpose: Pin the documented 1–10 per-line limit to literal values, so changing the maximum or making either
       *   bound exclusive fails here rather than passing tests written against maxLineQuantity itself.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkTenUnitLimit() {
        expect(maxLineQuantity).toBe(10);
        expect(addToCart(emptyCart, "fenn-dining-chair-black", 10)).toEqual([{ variantId: "fenn-dining-chair-black", quantity: 10 }]);
        const cart = addToCart(emptyCart, "alder-task-chair-black");
        expect(setQuantity(cart, "alder-task-chair-black", 1)).toEqual([{ variantId: "alder-task-chair-black", quantity: 1 }]);
        expect(setQuantity(cart, "alder-task-chair-black", 10)).toEqual([{ variantId: "alder-task-chair-black", quantity: 10 }]);
        expect(addToCart(setQuantity(cart, "alder-task-chair-black", 9), "alder-task-chair-black")).toEqual([{ variantId: "alder-task-chair-black", quantity: 10 }]);
        expect(addToCart(setQuantity(cart, "alder-task-chair-black", 9), "alder-task-chair-black", 5)).toEqual([{ variantId: "alder-task-chair-black", quantity: 10 }]);
        expect(
          /**
           * Name: setEleven
           * Purpose: Attempt to set one line to eleven units.
           * Inputs:
           *   - None
           *
           * Output:
           *   - Never returns normally.
           */
          function setEleven() {
            setQuantity(cart, "alder-task-chair-black", 11);
          },
        ).toThrow(RangeError);
        expect(
          /**
           * Name: addEleven
           * Purpose: Attempt to start a line with eleven units.
           * Inputs:
           *   - None
           *
           * Output:
           *   - Never returns normally.
           */
          function addEleven() {
            addToCart(emptyCart, "fenn-dining-chair-black", 11);
          },
        ).toThrow(RangeError);
      });

    test("keeps every line where it was when a later line is changed or added again",
      /**
       * Name: checkStableLineOrder
       * Purpose: Editing or re-adding the middle or last line must not move it to the front or the end, so the cart
       *   page never reorders under the shopper's pointer.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkStableLineOrder() {
        const cart = addToCart(addToCart(addToCart(emptyCart, "alder-task-chair-black"), "fenn-dining-chair-white"), "perch-bar-stool-black");
        /**
         * Name: lineSummary
         * Purpose: Describe a cart as "variant×quantity" strings in cart order.
         * Inputs:
         *   - lines: The cart to describe.
         *
         * Output:
         *   - An array of strings, one per line.
         */
        function lineSummary(lines: typeof cart): string[] {
          const summary: string[] = [];
          for (const line of lines) summary.push(`${line.variantId}×${line.quantity}`);
          return summary;
        }
        expect(lineSummary(setQuantity(cart, "perch-bar-stool-black", 4))).toEqual(["alder-task-chair-black×1", "fenn-dining-chair-white×1", "perch-bar-stool-black×4"]);
        expect(lineSummary(setQuantity(cart, "fenn-dining-chair-white", 5))).toEqual(["alder-task-chair-black×1", "fenn-dining-chair-white×5", "perch-bar-stool-black×1"]);
        expect(lineSummary(addToCart(cart, "fenn-dining-chair-white"))).toEqual(["alder-task-chair-black×1", "fenn-dining-chair-white×2", "perch-bar-stool-black×1"]);
        expect(lineSummary(addToCart(cart, "perch-bar-stool-black"))).toEqual(["alder-task-chair-black×1", "fenn-dining-chair-white×1", "perch-bar-stool-black×2"]);
        expect(lineSummary(removeFromCart(cart, "fenn-dining-chair-white"))).toEqual(["alder-task-chair-black×1", "perch-bar-stool-black×1"]);
      });
  },
);
