import type { ReactElement, ReactNode } from "react";
import { formatLimit } from "../catalog/format";
import { isFiltered, priceLimits, toggleFilter, withoutFilters, type ListFilter, type ResultQuery } from "../catalog/query";
import { categories, colors, type Category, type Cents, type Color } from "../catalog/types";
import { ColorOption } from "./ColorOption";

/**
 * Name: CheckboxGroup
 * Purpose: Show one list filter as a fieldset of checkboxes, each toggling one option of that filter.
 * Inputs:
 *   - legend: The fieldset's visible name, which also names the group for assistive technology.
 *   - query: The active result query.
 *   - filter: Which list filter the checkboxes edit, "categories" or "colors".
 *   - options: Every option of that filter, in display order.
 *   - label: Renders an option's label content, which forms the checkbox's accessible name.
 *   - onChange: Called with the updated query when a checkbox changes.
 *
 * Output:
 *   - A fieldset element with one labeled checkbox per option.
 */
function CheckboxGroup<F extends ListFilter>({ legend, query, filter, options, label, onChange }: {
  legend: string;
  query: ResultQuery;
  filter: F;
  options: readonly ResultQuery[F][number][];
  label: (option: ResultQuery[F][number]) => ReactNode;
  onChange: (query: ResultQuery) => void;
}) {
  const selected: readonly string[] = query[filter];
  const boxes: ReactElement[] = [];
  for (const option of options) {
    boxes.push(
      <label key={option}>
        <input
          type="checkbox"
          checked={selected.includes(option)}
          onChange={
            /**
             * Name: toggleOption
             * Purpose: Include or exclude this option.
             * Inputs:
             *   - None
             *
             * Output:
             *   - None (void)
             */
            function toggleOption() {
              onChange(toggleFilter(query, filter, option));
            }
          }
        />
        {label(option)}
      </label>,
    );
  }
  return <fieldset><legend>{legend}</legend>{boxes}</fieldset>;
}

/**
 * Name: PriceOptions
 * Purpose: Show the price filter as radio buttons: "Any price" followed by each strict upper limit.
 * Inputs:
 *   - query: The active result query.
 *   - onChange: Called with the updated query when a radio button is chosen.
 *
 * Output:
 *   - A fieldset element named "Price" with one labeled radio button per limit.
 */
function PriceOptions({ query, onChange }: { query: ResultQuery; onChange: (query: ResultQuery) => void }) {
  const options: ReactElement[] = [];
  const limits: (Cents | null)[] = [null, ...priceLimits];
  for (const limit of limits) {
    options.push(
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
  return <fieldset><legend>Price</legend>{options}</fieldset>;
}

/**
 * Name: categoryLabel
 * Purpose: Label a category checkbox with the category's shopper-facing name.
 * Inputs:
 *   - category: The category key.
 *
 * Output:
 *   - A string such as "Office chair".
 */
function categoryLabel(category: Category): string {
  return categories[category];
}

/**
 * Name: colorLabel
 * Purpose: Label a color checkbox with a swatch and the color's name.
 * Inputs:
 *   - color: The color key.
 *
 * Output:
 *   - A ColorOption element whose accessible name is the color's name.
 */
function colorLabel(color: Color): ReactNode {
  return <ColorOption color={color} />;
}

const categoryKeys = Object.keys(categories) as Category[];
const colorKeys = Object.keys(colors) as Color[];

/**
 * Name: Filters
 * Purpose: Let a shopper narrow results by category, color and price without typing.
 * Inputs:
 *   - query: The active result query.
 *   - onChange: Called with the updated query whenever a filter changes.
 *
 * Output:
 *   - An aside element, exposed as the "Filters" landmark, containing the category, color and price fieldsets
 *     and a Clear filters button that is disabled while no filter is active.
 */
export function Filters({ query, onChange }: { query: ResultQuery; onChange: (query: ResultQuery) => void }) {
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
    onChange(withoutFilters(query));
  }

  return (
    <aside className="filters" aria-label="Filters">
      <CheckboxGroup legend="Category" query={query} filter="categories" options={categoryKeys} label={categoryLabel} onChange={onChange} />
      <CheckboxGroup legend="Color" query={query} filter="colors" options={colorKeys} label={colorLabel} onChange={onChange} />
      <PriceOptions query={query} onChange={onChange} />
      <button type="button" className="secondary" disabled={!isFiltered(query)} onClick={clearFilters}>
        Clear filters
      </button>
    </aside>
  );
}
