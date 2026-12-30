import type { ReactElement } from "react";
import { formatLimit } from "../catalog/format";
import { defaultQuery, priceLimits, type ResultQuery } from "../catalog/query";
import { categories, colors, type Category, type Color } from "../catalog/types";

/**
 * Name: toggle
 * Purpose: Add a value to a list or remove it if present, keeping the list's order.
 * Inputs:
 *   - list: The currently selected values.
 *   - value: The value whose checkbox changed.
 *
 * Output:
 *   - A new array with the value added at the end or removed.
 */
export function toggle<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter(
    /**
     * Name: isOther
     * Purpose: Keep every value except the one being removed.
     * Inputs:
     *   - item: One selected value.
     *
     * Output:
     *   - A boolean that is true for values to keep.
     */
    function isOther(item) {
      return item !== value;
    },
  ) : [...list, value];
}

/**
 * Name: Filters
 * Purpose: Let a shopper narrow results by category, color and price without typing.
 * Inputs:
 *   - query: The active result query.
 *   - onChange: Called with the updated query whenever a filter changes.
 *
 * Output:
 *   - An aside element containing the category, color and price fieldsets and a Clear filters button.
 */
export function Filters({ query, onChange }: { query: ResultQuery; onChange: (query: ResultQuery) => void }) {
  const categoryBoxes: ReactElement[] = [];
  for (const key of Object.keys(categories) as Category[]) {
    categoryBoxes.push(
      <label key={key}>
        <input
          type="checkbox"
          checked={query.categories.includes(key)}
          onChange={
            /**
             * Name: toggleCategory
             * Purpose: Include or exclude this category.
             * Inputs:
             *   - None
             *
             * Output:
             *   - None (void)
             */
            function toggleCategory() {
              onChange({ ...query, categories: toggle(query.categories, key) });
            }
          }
        />
        {categories[key]}
      </label>,
    );
  }

  const colorBoxes: ReactElement[] = [];
  for (const key of Object.keys(colors) as Color[]) {
    colorBoxes.push(
      <label key={key}>
        <input
          type="checkbox"
          checked={query.colors.includes(key)}
          onChange={
            /**
             * Name: toggleColor
             * Purpose: Include or exclude variants of this color.
             * Inputs:
             *   - None
             *
             * Output:
             *   - None (void)
             */
            function toggleColor() {
              onChange({ ...query, colors: toggle(query.colors, key) });
            }
          }
        />
        <span className="swatch" style={{ background: colors[key].hex }} aria-hidden="true" />
        {colors[key].label}
      </label>,
    );
  }

  const priceOptions: ReactElement[] = [];
  for (const limit of [null, ...priceLimits]) {
    priceOptions.push(
      <label key={limit ?? "any"}>
        <input
          type="radio"
          name="price"
          checked={query.maxPrice === limit}
          onChange={
            /**
             * Name: choosePrice
             * Purpose: Apply this price limit, or none for "Any price".
             * Inputs:
             *   - None
             *
             * Output:
             *   - None (void)
             */
            function choosePrice() {
              onChange({ ...query, maxPrice: limit });
            }
          }
        />
        {limit === null ? "Any price" : formatLimit(limit)}
      </label>,
    );
  }

  const filtered = query.categories.length > 0 || query.colors.length > 0 || query.maxPrice !== null;
  return (
    <aside className="filters" aria-label="Filters">
      <fieldset><legend>Category</legend>{categoryBoxes}</fieldset>
      <fieldset><legend>Color</legend>{colorBoxes}</fieldset>
      <fieldset><legend>Price</legend>{priceOptions}</fieldset>
      <button
        type="button"
        className="secondary"
        disabled={!filtered}
        onClick={
          /**
           * Name: clearFilters
           * Purpose: Remove every category, color and price filter while keeping the search text and sort.
           * Inputs:
           *   - None
           *
           * Output:
           *   - None (void)
           */
          function clearFilters() {
            onChange({ ...query, categories: defaultQuery.categories, colors: defaultQuery.colors, maxPrice: defaultQuery.maxPrice });
          }
        }
      >
        Clear filters
      </button>
    </aside>
  );
}
