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

/**
 * Name: findVariant
 * Purpose: Look up a variant by its ID together with the product that owns it.
 * Inputs:
 *   - catalog: The products to search.
 *   - variantId: A variant ID such as "alder-task-chair-black".
 *
 * Output:
 *   - An object with the product and variant, or undefined when no product has that variant.
 */
export function findVariant(catalog: readonly Product[], variantId: string): { product: Product; variant: Variant } | undefined {
  for (const product of catalog) {
    for (const variant of product.variants) if (variant.id === variantId) return { product, variant };
  }
  return undefined;
}
