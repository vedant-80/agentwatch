import type { MouseEvent, ReactElement } from "react";
import { formatPrice } from "../catalog/format";
import { catalog } from "../catalog/products";
import { search, sortKeys, type Match, type ResultQuery, type SortKey } from "../catalog/query";
import { categories, colors } from "../catalog/types";
import { formatRoute, type Route } from "../routing/route";
import type { Navigate } from "../routing/useRoute";
import { ChairImage } from "./ChairImage";
import { Filters } from "./Filters";
import { isPlainClick } from "./links";
import { Stars } from "./Stars";

const sortLabels: Record<SortKey, string> = {
  featured: "Featured",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  rating: "Top rated",
};

/**
 * Name: ProductCard
 * Purpose: Show one result as a link to its product page with the matching variant preselected.
 * Inputs:
 *   - match: The product and the variant that satisfied the query.
 *   - navigate: Function that changes the route.
 *
 * Output:
 *   - A list item containing the product link.
 */
function ProductCard({ match, navigate }: { match: Match; navigate: Navigate }) {
  const { product, variant } = match;
  const route: Route = { page: "product", slug: product.slug, variantId: variant.id };

  /**
   * Name: openProduct
   * Purpose: Open the product as a new page, unless the click should open a new tab.
   * Inputs:
   *   - event: The click on the card link.
   *
   * Output:
   *   - None (void)
   */
  function openProduct(event: MouseEvent<HTMLAnchorElement>) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    navigate(route, "push");
  }

  const others = product.variants.length - 1;
  return (
    <li>
      <a className="card" href={formatRoute(route)} onClick={openProduct}>
        <ChairImage product={product} color={variant.color} />
        <span className="card-kind">{categories[product.category]}</span>
        <span className="card-name">{product.name}</span>
        <span className="card-color">{colors[variant.color].label}{others > 0 && ` · +${others} more`}</span>
        <Stars rating={product.rating} count={product.reviewCount} />
        <span className="card-price">{formatPrice(variant.price)}</span>
      </a>
    </li>
  );
}

/**
 * Name: ResultsPage
 * Purpose: List the chairs matching the current query, with filters, sorting and an empty state.
 *   Every change rewrites the current history entry so filtering never adds a page.
 * Inputs:
 *   - query: The active result query decoded from the URL.
 *   - navigate: Function that changes the route.
 *
 * Output:
 *   - A div element with the filter sidebar and the result grid.
 */
export function ResultsPage({ query, navigate }: { query: ResultQuery; navigate: Navigate }) {
  const matches = search(catalog, query);

  /**
   * Name: update
   * Purpose: Show results for a changed query in place of the current entry.
   * Inputs:
   *   - next: The updated query.
   *
   * Output:
   *   - None (void)
   */
  function update(next: ResultQuery) {
    navigate({ page: "results", query: next }, "replace");
  }

  const cards: ReactElement[] = [];
  for (const match of matches) cards.push(<ProductCard key={match.product.id} match={match} navigate={navigate} />);
  const sortOptions: ReactElement[] = [];
  for (const key of sortKeys) sortOptions.push(<option key={key} value={key}>{sortLabels[key]}</option>);

  return (
    <div className="results-page">
      <Filters query={query} onChange={update} />
      <section className="results" aria-labelledby="results-heading">
        <div className="results-bar">
          <div>
            <h1 id="results-heading">{query.text.trim() ? `Results for “${query.text.trim()}”` : "Chairs"}</h1>
            <p aria-live="polite">{matches.length} {matches.length === 1 ? "result" : "results"}</p>
          </div>
          <label className="sort">
            Sort by
            <select
              value={query.sort}
              onChange={
                /**
                 * Name: changeSort
                 * Purpose: Reorder results by the chosen sort key.
                 * Inputs:
                 *   - event: The select element's change event.
                 *
                 * Output:
                 *   - None (void)
                 */
                function changeSort(event) {
                  update({ ...query, sort: event.target.value as SortKey });
                }
              }
            >
              {sortOptions}
            </select>
          </label>
        </div>
        {matches.length > 0 ? <ul className="grid" aria-label="Products">{cards}</ul> : (
          <p className="empty">No chairs match every filter. Try removing one.</p>
        )}
      </section>
    </div>
  );
}
