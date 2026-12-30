import { useState, type FormEvent, type MouseEvent } from "react";
import { defaultQuery } from "../catalog/query";
import type { Route } from "../routing/route";
import type { Navigate } from "../routing/useRoute";
import { isPlainClick } from "./links";

/**
 * Name: Header
 * Purpose: Show the Chairly logo, the optional search box and the cart count on every store page.
 * Inputs:
 *   - route: The current Route; a search from the results page keeps its filters.
 *   - navigate: Function that changes the route.
 *   - quantity: Number of units in the cart.
 *
 * Output:
 *   - A header element. Its cart count is the page's only status region.
 */
export function Header({ route, navigate, quantity }: { route: Route; navigate: Navigate; quantity: number }) {
  const [text, setText] = useState(route.page === "results" ? route.query.text : "");

  /**
   * Name: goHome
   * Purpose: Open the unfiltered chair results as a new page, unless the click should open a new tab.
   * Inputs:
   *   - event: The click on the logo link.
   *
   * Output:
   *   - None (void)
   */
  function goHome(event: MouseEvent<HTMLAnchorElement>) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    navigate({ page: "results", query: defaultQuery }, "push");
  }

  /**
   * Name: submitSearch
   * Purpose: Search for the typed text. On the results page the search replaces the current entry and keeps
   *   the filters; from another page it opens results as a new page.
   * Inputs:
   *   - event: The search form's submit event.
   *
   * Output:
   *   - None (void)
   */
  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (route.page === "results") navigate({ page: "results", query: { ...route.query, text } }, "replace");
    else navigate({ page: "results", query: { ...defaultQuery, text } }, "push");
  }

  return (
    <header className="store-header">
      <a className="logo" href="/" onClick={goHome}>Chairly</a>
      <form className="search" role="search" onSubmit={submitSearch}>
        <input
          type="search"
          aria-label="Search chairs"
          placeholder="Search chairs, colors, materials"
          value={text}
          onChange={
            /**
             * Name: updateText
             * Purpose: Keep the controlled search box in step with typing.
             * Inputs:
             *   - event: The input's change event.
             *
             * Output:
             *   - None (void)
             */
            function updateText(event) {
              setText(event.target.value);
            }
          }
        />
        <button type="submit">Search</button>
      </form>
      <span className="cart-count" role="status">Cart ({quantity})</span>
    </header>
  );
}
