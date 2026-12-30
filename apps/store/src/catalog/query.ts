import { categories, colors, type Category, type Cents, type Color, type Product, type Variant } from "./types";

export const sortKeys = ["featured", "price-asc", "price-desc", "rating"] as const;
export type SortKey = (typeof sortKeys)[number];

/** Upper bounds offered by the price filter. A limit admits prices strictly below it. */
export const priceLimits: readonly Cents[] = [10000, 15000, 20000, 30000];

/** Everything that narrows or orders the results page. Empty lists mean "no restriction". */
export type ResultQuery = {
  text: string;
  categories: Category[];
  colors: Color[];
  maxPrice: Cents | null;
  sort: SortKey;
};

export const defaultQuery: ResultQuery = { text: "", categories: [], colors: [], maxPrice: null, sort: "featured" };

/** A product that satisfies the query, with the single variant that satisfies all of it. */
export type Match = { product: Product; variant: Variant };

const stopwords = new Set(["a", "an", "and", "the", "for", "with", "in", "of", "to", "under", "below", "less", "than"]);

/**
 * Name: normalizeWord
 * Purpose: Lowercase a word and fold a simple English plural so "chairs" matches "chair".
 * Inputs:
 *   - word: One alphanumeric word.
 *
 * Output:
 *   - A string with a trailing "s" removed from words longer than three letters not ending in "ss".
 */
function normalizeWord(word: string): string {
  const lower = word.toLowerCase();
  return lower.length > 3 && lower.endsWith("s") && !lower.endsWith("ss") ? lower.slice(0, -1) : lower;
}

/**
 * Name: words
 * Purpose: Split free text into normalized alphanumeric words.
 * Inputs:
 *   - text: Any string.
 *
 * Output:
 *   - An array of normalized words in their original order.
 */
function words(text: string): string[] {
  return (text.match(/[\p{L}\p{N}]+/gu) ?? []).map(normalizeWord);
}

/**
 * Name: searchTerms
 * Purpose: Reduce a shopper's search text to the terms that must match. Stopwords and price figures
 *   such as "150" or the digits of "$149.99" are dropped; prices are narrowed with the price filter instead.
 * Inputs:
 *   - text: The raw search box contents.
 *
 * Output:
 *   - An array of normalized search terms, possibly empty.
 */
export function searchTerms(text: string): string[] {
  return words(text).filter(
    /**
     * Name: isMeaningful
     * Purpose: Keep words that are neither stopwords nor numbers.
     * Inputs:
     *   - word: A normalized word.
     *
     * Output:
     *   - A boolean that is true when the word should constrain results.
     */
    function isMeaningful(word) {
      return !stopwords.has(word) && !/^\d+$/.test(word);
    },
  );
}

/**
 * Name: variantWords
 * Purpose: Collect the searchable words describing one variant of a product. The product description is
 *   excluded so that prose such as "soft black upholstery" cannot make another color match.
 * Inputs:
 *   - product: The product that owns the variant.
 *   - variant: The variant whose color is included.
 *
 * Output:
 *   - An array of normalized words from the name, category, materials, features, color and "chair".
 */
function variantWords(product: Product, variant: Variant): string[] {
  return words([
    "chair",
    product.name,
    product.category,
    categories[product.category],
    ...product.materials,
    ...product.features,
    colors[variant.color].label,
  ].join(" "));
}

/**
 * Name: variantMatches
 * Purpose: Decide whether one variant on its own satisfies every term and filter in the query.
 * Inputs:
 *   - product: The product that owns the variant.
 *   - variant: The variant under test.
 *   - query: The active result query.
 *   - terms: The query's search terms, precomputed with searchTerms.
 *
 * Output:
 *   - A boolean that is true when every term prefixes a word of the variant and every filter admits it.
 */
export function variantMatches(product: Product, variant: Variant, query: ResultQuery, terms: string[]): boolean {
  if (query.categories.length > 0 && !query.categories.includes(product.category)) return false;
  if (query.colors.length > 0 && !query.colors.includes(variant.color)) return false;
  if (query.maxPrice !== null && !(variant.price < query.maxPrice)) return false;
  const vocabulary = variantWords(product, variant);
  return terms.every(
    /**
     * Name: termFound
     * Purpose: Check that a term prefixes at least one word of the variant, so partial typing matches.
     * Inputs:
     *   - term: One normalized search term.
     *
     * Output:
     *   - A boolean that is true when some vocabulary word starts with the term.
     */
    function termFound(term) {
      return vocabulary.some(
        /**
         * Name: startsWithTerm
         * Purpose: Test one vocabulary word against the current term.
         * Inputs:
         *   - word: One normalized vocabulary word.
         *
         * Output:
         *   - A boolean that is true when the word starts with the term.
         */
        function startsWithTerm(word) {
          return word.startsWith(term);
        },
      );
    },
  );
}

/**
 * Name: bestVariant
 * Purpose: Choose the variant to show and preselect for a product: the cheapest variant that satisfies the
 *   whole query, with ties broken by catalog order.
 * Inputs:
 *   - product: The product to examine.
 *   - query: The active result query.
 *   - terms: The query's search terms.
 *
 * Output:
 *   - The chosen Variant, or undefined when no single variant satisfies the query.
 */
function bestVariant(product: Product, query: ResultQuery, terms: string[]): Variant | undefined {
  let best: Variant | undefined;
  for (const variant of product.variants) {
    if (variantMatches(product, variant, query, terms) && (!best || variant.price < best.price)) best = variant;
  }
  return best;
}

/**
 * Name: compareMatches
 * Purpose: Order two matches by the requested sort key, falling back to catalog order for stability.
 * Inputs:
 *   - sort: The active sort key.
 *   - a: The first match with its catalog index.
 *   - b: The second match with its catalog index.
 *
 * Output:
 *   - A negative number, zero or a positive number, as Array.prototype.sort expects.
 */
function compareMatches(sort: SortKey, a: Match & { index: number }, b: Match & { index: number }): number {
  const byIndex = a.index - b.index;
  switch (sort) {
    case "price-asc": return a.variant.price - b.variant.price || byIndex;
    case "price-desc": return b.variant.price - a.variant.price || byIndex;
    case "rating": return b.product.rating - a.product.rating || b.product.reviewCount - a.product.reviewCount || byIndex;
    case "featured": return byIndex;
  }
}

/**
 * Name: search
 * Purpose: Apply a result query to the catalog. A product is listed only when one of its variants satisfies
 *   every search term and filter at once, and that variant is returned for display and preselection.
 * Inputs:
 *   - catalog: The products to search, in featured order.
 *   - query: The active result query.
 *
 * Output:
 *   - An array of Match objects ordered by the query's sort key.
 */
export function search(catalog: readonly Product[], query: ResultQuery): Match[] {
  const terms = searchTerms(query.text);
  const matches: (Match & { index: number })[] = [];
  catalog.forEach(
    /**
     * Name: collectMatch
     * Purpose: Record a product and its best variant when one satisfies the query.
     * Inputs:
     *   - product: The catalog product under test.
     *   - index: Its position in featured order.
     *
     * Output:
     *   - None (void)
     */
    function collectMatch(product, index) {
      const variant = bestVariant(product, query, terms);
      if (variant) matches.push({ product, variant, index });
    },
  );
  matches.sort(
    /**
     * Name: sortMatches
     * Purpose: Delegate ordering to compareMatches with the active sort key.
     * Inputs:
     *   - a: The first match.
     *   - b: The second match.
     *
     * Output:
     *   - A number giving the relative order.
     */
    function sortMatches(a, b) {
      return compareMatches(query.sort, a, b);
    },
  );
  return matches.map(
    /**
     * Name: stripIndex
     * Purpose: Remove the internal catalog index from a match.
     * Inputs:
     *   - match: A match with its catalog index.
     *
     * Output:
     *   - The Match without the index.
     */
    function stripIndex({ product, variant }) {
      return { product, variant };
    },
  );
}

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
  return catalog.find(
    /**
     * Name: hasSlug
     * Purpose: Compare one product's slug with the requested slug.
     * Inputs:
     *   - product: A catalog product.
     *
     * Output:
     *   - A boolean that is true for the requested product.
     */
    function hasSlug(product) {
      return product.slug === slug;
    },
  );
}
