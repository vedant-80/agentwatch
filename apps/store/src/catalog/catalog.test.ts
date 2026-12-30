import { describe, expect, test } from "vitest";
import { catalog } from "./products";
import { categories, colors, type Product, type Variant } from "./types";

/**
 * Name: blackVariants
 * Purpose: List every black variant in the catalog alongside its product.
 * Inputs:
 *   - None
 *
 * Output:
 *   - An array of { product, variant } pairs for black variants, in catalog order.
 */
function blackVariants(): { product: Product; variant: Variant }[] {
  const found: { product: Product; variant: Variant }[] = [];
  for (const product of catalog) {
    for (const variant of product.variants) if (variant.color === "black") found.push({ product, variant });
  }
  return found;
}

describe("Chairly catalog",
  /**
   * Name: registerCatalogTests
   * Purpose: Register integrity checks for the fictional product catalog.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function registerCatalogTests() {
    test("holds 20–30 products with unique IDs, slugs and variant IDs",
      /**
       * Name: checkSizeAndIdentity
       * Purpose: Guard the milestone's catalog size and the uniqueness that URLs and the cart rely on.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkSizeAndIdentity() {
        expect(catalog.length).toBeGreaterThanOrEqual(20);
        expect(catalog.length).toBeLessThanOrEqual(30);
        const ids = new Set<string>();
        const slugs = new Set<string>();
        const variantIds = new Set<string>();
        let variantCount = 0;
        for (const product of catalog) {
          ids.add(product.id);
          slugs.add(product.slug);
          expect(product.slug).toMatch(/^[a-z0-9-]+$/);
          for (const variant of product.variants) {
            variantIds.add(variant.id);
            variantCount += 1;
          }
        }
        expect(ids.size).toBe(catalog.length);
        expect(slugs.size).toBe(catalog.length);
        expect(variantIds.size).toBe(variantCount);
      });

    test("gives every product the details the storefront shows",
      /**
       * Name: checkProductDetails
       * Purpose: Ensure each product has distinct-color variants with integer-cent prices, a rating, written
       *   reviews, materials, features and a delivery window.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkProductDetails() {
        for (const product of catalog) {
          expect(Object.keys(categories)).toContain(product.category);
          expect(product.variants.length).toBeGreaterThan(0);
          const productColors = new Set<string>();
          for (const variant of product.variants) {
            productColors.add(variant.color);
            expect(Object.keys(colors)).toContain(variant.color);
            expect(Number.isInteger(variant.price)).toBe(true);
            expect(variant.price).toBeGreaterThan(0);
            expect(variant.id).toBe(`${product.slug}-${variant.color}`);
          }
          expect(productColors.size).toBe(product.variants.length);
          expect(product.rating).toBeGreaterThanOrEqual(1);
          expect(product.rating).toBeLessThanOrEqual(5);
          expect(product.reviews.length).toBeGreaterThanOrEqual(2);
          expect(product.reviewCount).toBeGreaterThanOrEqual(product.reviews.length);
          expect(product.materials.length).toBeGreaterThan(0);
          expect(product.features.length).toBeGreaterThan(0);
          expect(product.delivery.minDays).toBeGreaterThan(0);
          expect(product.delivery.maxDays).toBeGreaterThanOrEqual(product.delivery.minDays);
        }
      });

    test("contains several qualifying flagship chairs and each boundary trap",
      /**
       * Name: checkFlagshipCases
       * Purpose: Keep "black office chair under $150" solvable in several ways and keep its traps: exactly $150,
       *   black only above $150 while another color is cheaper, and black under $150 in another category.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void); throws on failure.
       */
      function checkFlagshipCases() {
        const qualifying: string[] = [];
        let atLimit = false;
        let otherCategory = false;
        for (const { product, variant } of blackVariants()) {
          if (product.category === "office" && variant.price < 15000) qualifying.push(product.slug);
          if (product.category === "office" && variant.price === 15000) atLimit = true;
          if (product.category !== "office" && variant.price < 15000) otherCategory = true;
        }
        expect(qualifying).toEqual(["alder-task-chair", "corvo-mesh-office-chair", "nimbus-compact-desk-chair"]);
        expect(atLimit).toBe(true);
        expect(otherCategory).toBe(true);
        const corvo = catalog.find(
          /**
           * Name: isCorvo
           * Purpose: Select the product priced one cent under the limit.
           * Inputs:
           *   - product: A catalog product.
           *
           * Output:
           *   - A boolean that is true for Corvo.
           */
          function isCorvo(product) {
            return product.slug === "corvo-mesh-office-chair";
          },
        );
        expect(corvo?.variants[0]).toEqual({ id: "corvo-mesh-office-chair-black", color: "black", price: 14999 });
        const brisk = catalog.find(
          /**
           * Name: isBrisk
           * Purpose: Select the product whose black variant costs more than its blue one.
           * Inputs:
           *   - product: A catalog product.
           *
           * Output:
           *   - A boolean that is true for Brisk.
           */
          function isBrisk(product) {
            return product.slug === "brisk-ergonomic-chair";
          },
        );
        expect(brisk?.variants).toEqual([
          { id: "brisk-ergonomic-chair-blue", color: "blue", price: 12900 },
          { id: "brisk-ergonomic-chair-black", color: "black", price: 15900 },
        ]);
      });
  },
);
