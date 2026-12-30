import { describe, expect, test } from "vitest";
import { defaultQuery } from "../catalog/query";
import { formatRoute, parseRoute, type Route } from "./route";

/**
 * Name: parse
 * Purpose: Decode a store path and search string as the browser would see it inside the store origin.
 * Inputs:
 *   - path: A path with optional search and hash, such as "/products/x?variant=y#run=z".
 *
 * Output:
 *   - The decoded Route.
 */
function parse(path: string): Route {
  return parseRoute(new URL(path, "http://127.0.0.1:5174"));
}

describe("store routes",
  /**
   * Name: registerRouteTests
   * Purpose: Register URL decoding and encoding cases for every store page.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function registerRouteTests() {
    test("opens on unfiltered chair results and keeps the bot fixture separate",
      /**
       * Name: checkEntryRoutes
       * Purpose: The root opens the results; only "?fixture=bot" opens the frozen fixture. The run hash is ignored.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkEntryRoutes() {
        expect(parse("/")).toEqual({ page: "results", query: defaultQuery });
        expect(parse("/#run=4f93cd09-eeda-4c1f-9243-b2fa5106b1f1")).toEqual({ page: "results", query: defaultQuery });
        expect(parse("/?fixture=bot")).toEqual({ page: "fixture" });
        expect(parse("/?fixture=other")).toEqual({ page: "results", query: defaultQuery });
        expect(formatRoute({ page: "fixture" })).toBe("/?fixture=bot");
      });

    test("round-trips a fully specified results query through a short canonical URL",
      /**
       * Name: checkResultsRoundTrip
       * Purpose: Filters, search and sort survive encoding, and defaults are omitted.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkResultsRoundTrip() {
        const route: Route = {
          page: "results",
          query: { text: "black chair", categories: ["office", "lounge"], colors: ["black", "gray"], maxPrice: 15000, sort: "price-asc" },
        };
        const url = formatRoute(route);
        expect(url).toBe("/?q=black+chair&category=office,lounge&color=black,gray&max=15000&sort=price-asc");
        expect(parse(url)).toEqual(route);
        expect(formatRoute({ page: "results", query: defaultQuery })).toBe("/");
        expect(formatRoute({ page: "results", query: { ...defaultQuery, text: "   " } })).toBe("/");
      });

    test("ignores unknown, duplicate and malformed query values",
      /**
       * Name: checkMalformedQuery
       * Purpose: A hand-edited URL cannot produce an unsupported filter, limit or sort.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkMalformedQuery() {
        expect(parse("/?category=office,sofa,office&color=teal,black&max=12345&sort=cheapest")).toEqual({
          page: "results",
          query: { ...defaultQuery, categories: ["office"], colors: ["black"] },
        });
        expect(parse("/?max=&category=constructor,__proto__")).toEqual({ page: "results", query: defaultQuery });
      });

    test("decodes product pages with an optional variant and rejects other paths",
      /**
       * Name: checkProductRoutes
       * Purpose: Product URLs carry the slug and preselected variant; anything else is not found.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkProductRoutes() {
        const product: Route = { page: "product", slug: "alder-task-chair", variantId: "alder-task-chair-gray" };
        expect(formatRoute(product)).toBe("/products/alder-task-chair?variant=alder-task-chair-gray");
        expect(parse(formatRoute(product))).toEqual(product);
        expect(parse("/products/alder-task-chair/")).toEqual({ ...product, variantId: null });
        expect(formatRoute({ ...product, variantId: null })).toBe("/products/alder-task-chair");
        for (const path of ["/products/", "/products/Alder", "/products/a/b", "/carts", "/cart/extra", "/checkout/now", "/orders/1001", "/orders/CH-", "/orders/ch-1001", "/index.html"]) {
          expect(parse(path)).toEqual({ page: "not-found" });
        }
      });
    test("decodes the cart, checkout and order confirmation pages",
      /**
       * Name: checkPurchaseRoutes
       * Purpose: The 06 pages round-trip, and order numbers keep their CH- prefix.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkPurchaseRoutes() {
        for (const route of [{ page: "cart" }, { page: "checkout" }, { page: "order", orderId: "CH-1001" }] satisfies Route[]) {
          expect(parse(formatRoute(route))).toEqual(route);
        }
        expect(formatRoute({ page: "order", orderId: "CH-1001" })).toBe("/orders/CH-1001");
        expect(parse("/cart/")).toEqual({ page: "cart" });
        expect(parse("/checkout?step=2")).toEqual({ page: "checkout" });
      });
  },
);
