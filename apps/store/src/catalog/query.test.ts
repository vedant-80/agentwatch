import { describe, expect, test } from "vitest";
import { catalog } from "./products";
import { defaultQuery, search, searchTerms, type Match, type ResultQuery } from "./query";

/**
 * Name: run
 * Purpose: Search the real catalog with defaults overridden by the given fields.
 * Inputs:
 *   - overrides: Fields of ResultQuery to change from the default query.
 *
 * Output:
 *   - The array of Match objects the storefront would list.
 */
function run(overrides: Partial<ResultQuery>): Match[] {
  return search(catalog, { ...defaultQuery, ...overrides });
}

/**
 * Name: listed
 * Purpose: Summarize matches as "slug:variant-color:price" strings for exact comparisons.
 * Inputs:
 *   - matches: Matches returned by search.
 *
 * Output:
 *   - An array of strings in result order.
 */
function listed(matches: Match[]): string[] {
  const rows: string[] = [];
  for (const { product, variant } of matches) rows.push(`${product.slug}:${variant.color}:${variant.price}`);
  return rows;
}

const flagship = [
  "alder-task-chair:black:12900",
  "corvo-mesh-office-chair:black:14999",
  "nimbus-compact-desk-chair:black:9900",
];

const blackOfficeChairs = [
  "alder-task-chair:black:12900",
  "corvo-mesh-office-chair:black:14999",
  "halden-office-chair:black:15000",
  "brisk-ergonomic-chair:black:15900",
  "nimbus-compact-desk-chair:black:9900",
  "lumen-executive-chair:black:28900",
  "strata-mesh-chair:black:18900",
  "vector-gaming-chair:black:24900",
];

describe("result query",
  /**
   * Name: registerQueryTests
   * Purpose: Register filtering, search, variant selection and sorting cases against the real catalog.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function registerQueryTests() {
    test("lists every chair in featured order with its cheapest variant when nothing is selected",
      /**
       * Name: checkDefaultResults
       * Purpose: Verify the opening results page shows the whole catalog and preselects the cheapest variant.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkDefaultResults() {
        const matches = run({});
        expect(matches).toHaveLength(catalog.length);
        for (const [index, match] of matches.entries()) expect(match.product).toBe(catalog[index]);
        expect(listed(run({ text: "pebble" }))).toEqual(["pebble-accent-chair:black:14900"]);
        expect(listed(run({ text: "ridge" }))).toEqual(["ridge-counter-stool:brown:8900"]);
        expect(listed(run({ text: "alder" }))).toEqual(["alder-task-chair:black:12900"]);
      });

    test("filters alone find exactly the qualifying flagship chairs, preselecting the black variant",
      /**
       * Name: checkFlagshipFilters
       * Purpose: Complete the flagship search without typing: office, black and under $150.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkFlagshipFilters() {
        expect(listed(run({ categories: ["office"], colors: ["black"], maxPrice: 15000 }))).toEqual(flagship);
      });

    test("requires one variant to satisfy every criterion",
      /**
       * Name: checkSingleVariantRule
       * Purpose: A blue $129 and black $159 product must not appear for black under $150, but appears for each
       *   criterion separately with the variant that satisfies it.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkSingleVariantRule() {
        const brisk = "brisk-ergonomic-chair";
        expect(listed(run({ colors: ["black"], maxPrice: 15000 })).join(" ")).not.toContain(brisk);
        expect(listed(run({ text: "brisk", colors: ["black"] }))).toEqual([`${brisk}:black:15900`]);
        expect(listed(run({ text: "brisk", maxPrice: 15000 }))).toEqual([`${brisk}:blue:12900`]);
        expect(listed(run({ text: "brisk black", maxPrice: 15000 }))).toEqual([]);
        expect(listed(run({ text: "blue black" }))).toEqual([]);
      });

    test("price limits are strict: $149.99 passes and $150.00 fails under $150",
      /**
       * Name: checkPriceBoundary
       * Purpose: Guard the one-cent boundary used by the flagship objective.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkPriceBoundary() {
        expect(listed(run({ text: "corvo", maxPrice: 15000 }))).toEqual(["corvo-mesh-office-chair:black:14999"]);
        expect(listed(run({ text: "halden", maxPrice: 15000 }))).toEqual([]);
        expect(listed(run({ text: "halden", maxPrice: 20000 }))).toEqual(["halden-office-chair:black:15000"]);
      });

    test("search alone finds black office chairs, and adding the price filter leaves the flagship set",
      /**
       * Name: checkFlagshipSearch
       * Purpose: Complete the flagship search by typing, with case, plurals, punctuation and price words ignored.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkFlagshipSearch() {
        expect(listed(run({ text: "black office chair" }))).toEqual(blackOfficeChairs);
        expect(listed(run({ text: "  Black OFFICE chairs. " }))).toEqual(blackOfficeChairs);
        expect(listed(run({ text: "black office chairs under $150" }))).toEqual(blackOfficeChairs);
        expect(listed(run({ text: "black office chair", maxPrice: 15000 }))).toEqual(flagship);
      });

    test("search matches word prefixes but never the description",
      /**
       * Name: checkSearchVocabulary
       * Purpose: Partial words match names, categories, materials and features; prose is not searchable.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkSearchVocabulary() {
        expect(run({ text: "offi" })).toHaveLength(run({ categories: ["office"] }).length);
        expect(listed(run({ text: "walnut stool" }))).toEqual(["quill-saddle-stool:brown:12900"]);
        expect(listed(run({ text: "headrest", colors: ["red"] }))).toEqual(["vector-gaming-chair:red:24900"]);
        expect(run({ text: "upholstery" })).toEqual([]);
        expect(run({ text: "sofa" })).toEqual([]);
        expect(run({ text: "chairs" })).toHaveLength(catalog.length);
      });

    test("several colors or categories widen the results",
      /**
       * Name: checkMultipleSelections
       * Purpose: Within one filter, any selected value is accepted; across filters, all must hold.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkMultipleSelections() {
        expect(listed(run({ categories: ["office"], colors: ["black", "gray"], maxPrice: 15000 }))).toEqual([
          ...flagship.slice(0, 2),
          "nimbus-compact-desk-chair:black:9900",
          "linden-kneeling-chair:gray:13900",
        ]);
        expect(listed(run({ categories: ["stool", "outdoor"], colors: ["black"] }))).toEqual([
          "perch-bar-stool:black:6900",
          "ridge-counter-stool:black:9900",
          "mesa-sling-chair:black:9900",
        ]);
      });

    test("sorts by price and rating with featured order breaking ties",
      /**
       * Name: checkSorting
       * Purpose: Verify each sort key orders by the displayed variant and stays stable.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkSorting() {
        const ascending = run({ sort: "price-asc" });
        const descending = run({ sort: "price-desc" });
        const rated = run({ sort: "rating" });
        expect(ascending).toHaveLength(catalog.length);
        for (let i = 1; i < ascending.length; i++) {
          const [before, after] = [ascending[i - 1], ascending[i]];
          expect(before.variant.price).toBeLessThanOrEqual(after.variant.price);
          if (before.variant.price === after.variant.price) {
            expect(catalog.indexOf(before.product)).toBeLessThan(catalog.indexOf(after.product));
          }
          expect(descending[i - 1].variant.price).toBeGreaterThanOrEqual(descending[i].variant.price);
          expect(rated[i - 1].product.rating).toBeGreaterThanOrEqual(rated[i].product.rating);
          if (rated[i - 1].product.rating === rated[i].product.rating) {
            expect(rated[i - 1].product.reviewCount).toBeGreaterThanOrEqual(rated[i].product.reviewCount);
          }
        }
        expect(listed(ascending.slice(0, 2))).toEqual(["perch-bar-stool:black:6900", "tove-side-chair:white:7900"]);
        expect(listed(run({ categories: ["office"], colors: ["black"], maxPrice: 15000, sort: "price-asc" }))).toEqual([
          "nimbus-compact-desk-chair:black:9900",
          "alder-task-chair:black:12900",
          "corvo-mesh-office-chair:black:14999",
        ]);
      });

    test("reduces search text to meaningful terms",
      /**
       * Name: checkSearchTerms
       * Purpose: Stopwords, numbers and punctuation are dropped and plurals are folded.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkSearchTerms() {
        expect(searchTerms("The Black office chairs, under $149.99!")).toEqual(["black", "office", "chair"]);
        expect(searchTerms("glass stools")).toEqual(["glass", "stool"]);
        expect(searchTerms("   ")).toEqual([]);
      });
  },
);
