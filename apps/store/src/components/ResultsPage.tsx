import type { ChangeEvent, ReactElement } from "react";
import { formatPrice } from "../catalog/format";
import { sortKeys, type Match, type ResultQuery, type SortKey } from "../catalog/query";
import { categories, colors } from "../catalog/types";
import { productRoute, resultsRoute } from "../routing/route";
import type { Navigate } from "../routing/useRoute";
import { ChairImage } from "./ChairImage";
import { Filters } from "./Filters";
import { RouteLink } from "./RouteLink";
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
 *   - A list item containing the product link. The link's name starts with the image label, such as
 *     "Black Alder Task Chair".
 */
function ProductCard({ match, navigate }: { match: Match; navigate: Navigate }) {
  const { product, variant } = match;
  const others = product.variants.length - 1;
  return (
    <li>
      <RouteLink className="card" to={productRoute(product.slug, variant.id)} navigate={navigate}>
        <ChairImage product={product} color={variant.color} />
        <span className="card-kind">{categories[product.category]}</span>
        <span className="card-name">{product.name}</span>
        <span className="card-color">{colors[variant.color]}{others > 0 && ` · +${others} more`}</span>
        <Stars rating={product.rating} count={product.reviewCount} />
        <span className="card-price">{formatPrice(variant.price)}</span>
      </RouteLink>
    </li>
  );
}

/**
 * Name: SortSelect
 * Purpose: Let a shopper choose how results are ordered.
 * Inputs:
 *   - sort: The active sort key.
 *   - onChange: Called with the chosen sort key.
 *
 * Output:
 *   - A label element wrapping a select, exposed as the "Sort by" combobox.
 */
function SortSelect({ sort, onChange }: { sort: SortKey; onChange: (sort: SortKey) => void }) {
  const options: ReactElement[] = [];
  for (const key of sortKeys) options.push(<option key={key} value={key}>{sortLabels[key]}</option>);

  /**
   * Name: changeSort
   * Purpose: Report the sort key the shopper chose.
   * Inputs:
   *   - event: The select element's change event; its value is always one of the rendered sort keys.
   *
   * Output:
   *   - None (void)
   */
  function changeSort(event: ChangeEvent<HTMLSelectElement>) {
    onChange(event.target.value as SortKey);
  }

  return (
    <label className="sort">
      Sort by
      <select value={sort} onChange={changeSort}>{options}</select>
    </label>
  );
}

/**
 * Name: ResultsPage
 * Purpose: List the chairs matching the current query, with filters, sorting and an empty state.
 *   Every change rewrites the current history entry so filtering never adds a page.
 * Inputs:
 *   - query: The active result query decoded from the URL.
 *   - matches: The catalog search results for that query, already in sort order.
 *   - navigate: Function that changes the route.
 *
 * Output:
 *   - A div element with the filter sidebar and the result grid. The result count is announced politely
 *     rather than as a status region, which is reserved for the cart.
 */
export function ResultsPage({ query, matches, navigate }: { query: ResultQuery; matches: readonly Match[]; navigate: Navigate }) {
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
    navigate(resultsRoute(next), "replace");
  }

  /**
   * Name: applySort
   * Purpose: Reorder results by a new sort key.
   * Inputs:
   *   - sort: The chosen sort key.
   *
   * Output:
   *   - None (void)
   */
  function applySort(sort: SortKey) {
    update({ ...query, sort });
  }

  const cards: ReactElement[] = [];
  for (const match of matches) cards.push(<ProductCard key={match.product.id} match={match} navigate={navigate} />);
  const text = query.text.trim();

  return (
    <div className="results-page">
      <Filters query={query} onChange={update} />
      <section className="results" aria-labelledby="results-heading">
        <div className="results-bar">
          <div>
            <h1 id="results-heading">{text ? `Results for “${text}”` : "Chairs"}</h1>
            <p aria-live="polite">{matches.length} {matches.length === 1 ? "result" : "results"}</p>
          </div>
          <SortSelect sort={query.sort} onChange={applySort} />
        </div>
        {matches.length > 0 ? <ul className="grid" aria-label="Products">{cards}</ul> : (
          <p className="empty">No chairs match every filter. Try removing one.</p>
        )}
      </section>
    </div>
  );
}
