import type { Product, Variant } from "./types";

/**
 * Name: findProduct
 * Purpose: Look up a product by its URL slug.
 * Inputs:
 *   - catalog: The products to search.
 *   - slug: The slug from the product URL.
 *
 * Output:
 *   - The matching Product, or undefined when the slug is unknown.
 */
export function findProduct(catalog: readonly Product[], slug: string): Product | undefined {
  for (const product of catalog) if (product.slug === slug) return product;
  return undefined;
}

/**
 * Name: selectVariant
 * Purpose: Choose the variant a product page shows: the one named in the URL, or the product's first variant
 *   when none is named or the named one does not belong to this product.
 * Inputs:
 *   - product: The product being shown.
 *   - variantId: The requested variant ID, or null when the URL names none.
 *
 * Output:
 *   - The selected Variant. Every catalog product has at least one variant.
 */
export function selectVariant(product: Product, variantId: string | null): Variant {
  for (const variant of product.variants) if (variant.id === variantId) return variant;
  return product.variants[0];
}
