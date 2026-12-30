import { useState, type ChangeEvent, type FormEvent } from "react";
import { defaultQuery } from "../catalog/query";
import { resultsRoute, type Route } from "../routing/route";
import type { Navigate } from "../routing/useRoute";
import { RouteLink } from "./RouteLink";

/**
 * Name: routeText
 * Purpose: Read the search text a route carries, which the search box starts from.
 * Inputs:
 *   - route: The current Route.
 *
 * Output:
 *   - The results page's search text, or an empty string on any other page.
 */
function routeText(route: Route): string {
  return route.page === "results" ? route.query.text : "";
}

/**
 * Name: SearchBox
 * Purpose: Let a shopper search by typing. On the results page a search replaces the current entry and keeps
 *   the filters and sort; from another page it opens the results as a new page. Typing is optional: every
 *   result can also be reached through the filters.
 * Inputs:
 *   - route: The current Route.
 *   - navigate: Function that changes the route.
 *
 * Output:
 *   - A search form with a labeled search box and a Search button.
 */
function SearchBox({ route, navigate }: { route: Route; navigate: Navigate }) {
  const [text, setText] = useState(routeText(route));

  /**
   * Name: submitSearch
   * Purpose: Show results for the typed text.
   * Inputs:
   *   - event: The search form's submit event.
   *
   * Output:
   *   - None (void)
   */
  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (route.page === "results") navigate(resultsRoute({ ...route.query, text }), "replace");
    else navigate(resultsRoute({ ...defaultQuery, text }), "push");
  }

  /**
   * Name: updateText
   * Purpose: Keep the controlled search box in step with typing.
   * Inputs:
   *   - event: The input's change event.
   *
   * Output:
   *   - None (void)
   */
  function updateText(event: ChangeEvent<HTMLInputElement>) {
    setText(event.target.value);
  }

  return (
    <form className="search" role="search" onSubmit={submitSearch}>
      <input
        type="search"
        aria-label="Search chairs"
        placeholder="Search chairs, colors, materials"
        value={text}
        onChange={updateText}
      />
      <button type="submit">Search</button>
    </form>
  );
}

/**
 * Name: Header
 * Purpose: Show the Chairly logo, the optional search box and the cart count on every store page. The search
 *   box restarts from the route's text whenever that text or the page changes, for example after Back.
 * Inputs:
 *   - route: The current Route; a search from the results page keeps its filters.
 *   - navigate: Function that changes the route.
 *   - quantity: Number of units in the cart.
 *
 * Output:
 *   - A header element. Its cart count links to the cart and is the page's only status region, which tests and the
 *     runner read.
 */
export function Header({ route, navigate, quantity }: { route: Route; navigate: Navigate; quantity: number }) {
  return (
    <header className="store-header">
      <RouteLink className="logo" to={resultsRoute()} navigate={navigate}>Chairly</RouteLink>
      <SearchBox key={`${route.page}:${routeText(route)}`} route={route} navigate={navigate} />
      <RouteLink className="cart-count" to={{ page: "cart" }} navigate={navigate} label={`Cart (${quantity})`}><span role="status">Cart ({quantity})</span></RouteLink>
    </header>
  );
}
