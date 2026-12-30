import { describe, expect, test } from "vitest";
import { addToCart, emptyCart, setQuantity } from "../cart/cart";
import { catalog } from "../catalog/products";
import type { Product } from "../catalog/types";
import { createOrder, demoShipping } from "./order";
import { flatShipping, freeShippingFrom, priceCart, shippingFor, taxFor, totalsFor } from "./pricing";
import { Shop } from "./shop";

describe("pricing",
  /**
   * Name: registerPricingTests
   * Purpose: Register shipping, tax and cart-pricing cases.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function registerPricingTests() {
    test("ships free from $100 and charges flat shipping below it, but nothing for an empty cart",
      /**
       * Name: checkShipping
       * Purpose: Guard the free-shipping boundary to the cent.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkShipping() {
        expect(freeShippingFrom).toBe(10000);
        expect(flatShipping).toBe(999);
        expect(shippingFor(0)).toBe(0);
        expect(shippingFor(1)).toBe(999);
        expect(shippingFor(9999)).toBe(999);
        expect(shippingFor(10000)).toBe(0);
      });

    test("taxes the subtotal at 8.25%, rounding half a cent up",
      /**
       * Name: checkTax
       * Purpose: Verify whole-cent tax with half-up rounding and no tax on shipping.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkTax() {
        expect(taxFor(0)).toBe(0);
        expect(taxFor(200)).toBe(17);
        expect(taxFor(1000)).toBe(83);
        expect(taxFor(14999)).toBe(1237);
        expect(taxFor(6900)).toBe(569);
        expect(totalsFor(6900)).toEqual({ subtotal: 6900, shipping: 999, tax: 569, total: 8468 });
        expect(totalsFor(38700)).toEqual({ subtotal: 38700, shipping: 0, tax: 3193, total: 41893 });
      });

    test("totals exactly $100.00 with free shipping and $99.99 with flat shipping, taxing neither shipping charge",
      /**
       * Name: checkThresholdTotals
       * Purpose: Pin both sides of the free-shipping boundary in the totals the pages show, so an exclusive
       *   threshold or tax charged on shipping changes a visible total.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkThresholdTotals() {
        expect(totalsFor(10000)).toEqual({ subtotal: 10000, shipping: 0, tax: 825, total: 10825 });
        expect(totalsFor(9999)).toEqual({ subtotal: 9999, shipping: 999, tax: 825, total: 11823 });
        expect(taxFor(6)).toBe(0);
        expect(taxFor(7)).toBe(1);
      });

    test("prices cart lines in order and rejects unknown variants",
      /**
       * Name: checkPriceCart
       * Purpose: Line totals multiply unit price by quantity and the subtotal sums them.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkPriceCart() {
        const cart = setQuantity(addToCart(addToCart(emptyCart, "corvo-mesh-office-chair-black"), "perch-bar-stool-white"), "perch-bar-stool-white", 2);
        const { lines, totals } = priceCart(cart, catalog);
        const summary: string[] = [];
        for (const line of lines) summary.push(`${line.variant.id}×${line.quantity}=${line.lineTotal}`);
        expect(summary).toEqual(["corvo-mesh-office-chair-black×1=14999", "perch-bar-stool-white×2=13800"]);
        expect(totals).toEqual(totalsFor(28799));
        expect(priceCart(emptyCart, catalog)).toEqual({ lines: [], totals: { subtotal: 0, shipping: 0, tax: 0, total: 0 } });
        expect(
          /**
           * Name: priceUnknown
           * Purpose: Attempt to price a variant that is not in the catalog.
           * Inputs:
           *   - None
           *
           * Output:
           *   - Never returns normally.
           */
          function priceUnknown() {
            priceCart(addToCart(emptyCart, "no-such-variant"), catalog);
          },
        ).toThrow("unknown variant");
      });
  },
);

describe("orders",
  /**
   * Name: registerOrderTests
   * Purpose: Register order snapshot cases.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function registerOrderTests() {
    test("snapshots what was bought so later catalog changes cannot alter it",
      /**
       * Name: checkSnapshot
       * Purpose: An order copies product, category, color and unit price at purchase time.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkSnapshot() {
        const editable: Product[] = structuredClone([...catalog]);
        const order = createOrder("CH-1", setQuantity(addToCart(emptyCart, "alder-task-chair-black"), "alder-task-chair-black", 2), editable);
        editable[0].variants[0].price = 1;
        editable[0].variants[0].color = "white";
        editable[0].variants[0].id = "changed-variant";
        editable[0].name = "Renamed";
        editable[0].slug = "changed-slug";
        editable[0].id = "p99";
        editable[0].category = "dining";
        expect(order).toEqual({
          id: "CH-1",
          lines: [{
            productId: "p01", slug: "alder-task-chair", name: "Alder Task Chair", category: "office",
            variantId: "alder-task-chair-black", color: "black", unitPrice: 12900, quantity: 2,
          }],
          totals: totalsFor(25800),
          shipTo: demoShipping,
          payment: "Demo payment (no card required)",
        });
        expect(
          /**
           * Name: orderEmpty
           * Purpose: Attempt to order an empty cart.
           * Inputs:
           *   - None
           *
           * Output:
           *   - Never returns normally.
           */
          function orderEmpty() {
            createOrder("CH-2", emptyCart, catalog);
          },
        ).toThrow(RangeError);
      });
  },
);

describe("shop",
  /**
   * Name: registerShopTests
   * Purpose: Register cases for the in-memory cart and order state.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function registerShopTests() {
    test("placing an order empties the cart at once, so a repeated submission creates nothing",
      /**
       * Name: checkSinglePurchase
       * Purpose: The second placeOrder call in the same tick returns null and no second order exists.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkSinglePurchase() {
        const shop = new Shop(catalog);
        shop.add("alder-task-chair-black");
        const first = shop.placeOrder();
        const second = shop.placeOrder();
        expect(first?.id).toBe("CH-1001");
        expect(second).toBeNull();
        expect(shop.getSnapshot().cart).toEqual([]);
        expect([...shop.getSnapshot().orders.keys()]).toEqual(["CH-1001"]);
        shop.add("perch-bar-stool-black");
        expect(shop.placeOrder()?.id).toBe("CH-1002");
        expect([...shop.getSnapshot().orders.keys()]).toEqual(["CH-1001", "CH-1002"]);
      });

    test("notifies listeners on each change with a new snapshot, and stops after unsubscribing",
      /**
       * Name: checkSubscriptions
       * Purpose: Snapshots are stable between changes and replaced on every change React must render.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkSubscriptions() {
        const shop = new Shop(catalog);
        let calls = 0;
        const unsubscribe = shop.subscribe(
          /**
           * Name: countCall
           * Purpose: Count notifications.
           * Inputs:
           *   - None
           *
           * Output:
           *   - None (void)
           */
          function countCall() {
            calls += 1;
          },
        );
        const initial = shop.getSnapshot();
        expect(shop.getSnapshot()).toBe(initial);
        shop.add("alder-task-chair-black");
        shop.setQuantity("alder-task-chair-black", 4);
        shop.remove("alder-task-chair-black");
        expect(calls).toBe(3);
        expect(shop.getSnapshot()).not.toBe(initial);
        expect(shop.getSnapshot().cart).toEqual([]);
        expect(shop.placeOrder()).toBeNull();
        expect(calls).toBe(3);
        unsubscribe();
        shop.add("alder-task-chair-black");
        expect(calls).toBe(3);
      });
  },
);
