import { defaultQuery, priceLimits, sortKeys, type ResultQuery, type SortKey } from "../catalog/query";
import { categories, colors, type Category, type Color } from "../catalog/types";

/**
 * A page the store can show, decoded from its URL path and search parameters. The location hash is never
 * part of a route: the shell uses it to pass the run ID.
 */
export type Route =
  | { page: "fixture" }
  | { page: "results"; query: ResultQuery }
  | { page: "product"; slug: string; variantId: string | null }
  | { page: "cart" }
  | { page: "checkout" }
  | { page: "order"; orderId: string }
  | { page: "not-found" };

/**
 * Name: resultsRoute
 * Purpose: Build the route of the results page for a query.
 * Inputs:
 *   - query: The result query to show. Defaults to every chair, unfiltered and in featured order.
 *
 * Output:
 *   - A results Route.
 */
export function resultsRoute(query: ResultQuery = defaultQuery): Route {
  return { page: "results", query };
}

/**
 * Name: productRoute
 * Purpose: Build the route of a product page.
 * Inputs:
 *   - slug: The product's URL slug.
 *   - variantId: The variant to preselect, or null to show the product's first variant.
 *
 * Output:
 *   - A product Route.
 */
export function productRoute(slug: string, variantId: string | null): Route {
  return { page: "product", slug, variantId };
}

/**
 * Name: listParam
 * Purpose: Read a comma-separated search parameter, keeping only known values in their first-seen order.
 * Inputs:
 *   - params: The URL's search parameters.
 *   - name: The parameter to read.
 *   - known: The allowed values, keyed by value.
 *
 * Output:
 *   - An array of distinct known values, empty when the parameter is absent or holds nothing valid.
 */
function listParam<T extends string>(params: URLSearchParams, name: string, known: Record<T, unknown>): T[] {
  const values = (params.get(name) ?? "").split(",").filter(
    /**
     * Name: isKnown
     * Purpose: Keep values that are defined options.
     * Inputs:
     *   - value: One comma-separated item.
     *
     * Output:
     *   - A boolean that is true for an allowed value.
     */
    function isKnown(value): value is T {
      return Object.hasOwn(known, value);
    },
  );
  return [...new Set(values)];
}

/**
 * Name: parseQuery
 * Purpose: Decode a results query from search parameters, ignoring unknown or malformed values.
 * Inputs:
 *   - params: The URL's search parameters.
 *
 * Output:
 *   - A ResultQuery whose missing fields take their defaults.
 */
function parseQuery(params: URLSearchParams): ResultQuery {
  const max = Number(params.get("max"));
  const sort = params.get("sort") as SortKey | null;
  return {
    text: params.get("q") ?? defaultQuery.text,
    categories: listParam<Category>(params, "category", categories),
    colors: listParam<Color>(params, "color", colors),
    maxPrice: priceLimits.includes(max) ? max : null,
    sort: sort && sortKeys.includes(sort) ? sort : defaultQuery.sort,
  };
}

/**
 * Name: parseRoute
 * Purpose: Decode the store page for a URL. "/?fixture=bot" stays the fixed one-product bot fixture.
 * Inputs:
 *   - url: The store URL, of which only the path and search parameters are read.
 *
 * Output:
 *   - The Route to render.
 */
export function parseRoute(url: URL): Route {
  const params = url.searchParams;
  if (url.pathname === "/") return params.get("fixture") === "bot" ? { page: "fixture" } : { page: "results", query: parseQuery(params) };
  const product = /^\/products\/([a-z0-9-]+)\/?$/.exec(url.pathname);
  if (product) return { page: "product", slug: product[1], variantId: params.get("variant") };
  if (/^\/cart\/?$/.test(url.pathname)) return { page: "cart" };
  if (/^\/checkout\/?$/.test(url.pathname)) return { page: "checkout" };
  const order = /^\/orders\/(CH-\d+)\/?$/.exec(url.pathname);
  if (order) return { page: "order", orderId: order[1] };
  return { page: "not-found" };
}

/**
 * Name: formatRoute
 * Purpose: Encode a route as a path and search string, omitting defaults so URLs stay short and canonical.
 * Inputs:
 *   - route: The Route to encode. A not-found route encodes as the results page.
 *
 * Output:
 *   - A string such as "/?category=office&color=black&max=15000" or "/products/alder-task-chair?variant=…".
 */
export function formatRoute(route: Route): string {
  const params = new URLSearchParams();
  switch (route.page) {
    case "fixture":
      return "/?fixture=bot";
    case "product":
      if (route.variantId) params.set("variant", route.variantId);
      return withSearch(`/products/${route.slug}`, params);
    case "results": {
      const { text, categories: kinds, colors: shades, maxPrice, sort } = route.query;
      if (text.trim()) params.set("q", text.trim());
      if (kinds.length) params.set("category", kinds.join(","));
      if (shades.length) params.set("color", shades.join(","));
      if (maxPrice !== null) params.set("max", String(maxPrice));
      if (sort !== defaultQuery.sort) params.set("sort", sort);
      return withSearch("/", params);
    }
    case "cart":
      return "/cart";
    case "checkout":
      return "/checkout";
    case "order":
      return `/orders/${route.orderId}`;
    case "not-found":
      return "/";
  }
}

/**
 * Name: withSearch
 * Purpose: Append encoded search parameters to a path, keeping commas readable.
 * Inputs:
 *   - path: The URL path.
 *   - params: Search parameters, possibly empty.
 *
 * Output:
 *   - The path, followed by "?" and the parameters when there are any.
 */
function withSearch(path: string, params: URLSearchParams): string {
  const search = params.toString().replaceAll("%2C", ",");
  return search ? `${path}?${search}` : path;
}
