import { useCallback, useEffect, useState } from "react";
import { formatRoute, parseRoute, type Route } from "./route";

/**
 * "push" creates a history entry (a new page the shopper can return from with Back).
 * "replace" rewrites the current entry (filters, sorting and variant choice add no page).
 */
export type NavigationMode = "push" | "replace";
export type Navigate = (route: Route, mode: NavigationMode) => void;

/** History state the store keeps on each of its own entries. */
type EntryState = { depth: number };

/**
 * Name: currentRoute
 * Purpose: Decode the route for the document's current location.
 * Inputs:
 *   - None
 *
 * Output:
 *   - The Route for window.location.
 */
function currentRoute(): Route {
  return parseRoute(new URL(window.location.href));
}

/**
 * Name: currentDepth
 * Purpose: Read how many store pages precede the current history entry.
 * Inputs:
 *   - None
 *
 * Output:
 *   - A non-negative integer; 0 for the entry the store was first loaded on.
 */
function currentDepth(): number {
  const state = window.history.state as Partial<EntryState> | null;
  return typeof state?.depth === "number" ? state.depth : 0;
}

/**
 * Name: canGoBack
 * Purpose: Tell whether the previous history entry is a store page, so an in-page Back link can use it.
 * Inputs:
 *   - None
 *
 * Output:
 *   - A boolean that is true when history.back() would stay inside the store.
 */
function canGoBack(): boolean {
  return currentDepth() > 0;
}

/**
 * Name: goBack
 * Purpose: Return to the previous store page through history.back(), so an in-page Back link behaves like the
 *   browser's Back button. When the store has no earlier entry, for example after opening a product link
 *   directly, open the fallback as a new page instead. The popstate listener in useRoute renders the result.
 * Inputs:
 *   - navigate: Function that changes the route, used only for the fallback.
 *   - fallback: The Route to open when there is no store page to return to.
 *
 * Output:
 *   - None (void)
 */
export function goBack(navigate: Navigate, fallback: Route): void {
  if (canGoBack()) window.history.back();
  else navigate(fallback, "push");
}

/**
 * Name: useRoute
 * Purpose: Keep React in step with the browser's history. Navigation preserves the location hash, which
 *   carries the shell's run ID, and a pushed page starts scrolled to the top.
 * Inputs:
 *   - None
 *
 * Output:
 *   - A [route, navigate] pair: the current Route and a function that changes it.
 */
export function useRoute(): [Route, Navigate] {
  const [route, setRoute] = useState(currentRoute);

  /**
   * Name: followHistory
   * Purpose: Re-read the route whenever Back or Forward changes the history entry.
   * Inputs:
   *   - None
   *
   * Output:
   *   - A cleanup function that removes the popstate listener.
   */
  function followHistory() {
    /**
     * Name: onPopState
     * Purpose: Render the route of the entry the browser moved to.
     * Inputs:
     *   - None
     *
     * Output:
     *   - None (void)
     */
    function onPopState() {
      setRoute(currentRoute());
    }
    window.addEventListener("popstate", onPopState);
    /**
     * Name: stopFollowing
     * Purpose: Remove the popstate listener when the component unmounts.
     * Inputs:
     *   - None
     *
     * Output:
     *   - None (void)
     */
    return function stopFollowing() {
      window.removeEventListener("popstate", onPopState);
    };
  }
  useEffect(followHistory, []);

  const navigate = useCallback<Navigate>(
    /**
     * Name: navigate
     * Purpose: Move to a route by pushing or replacing a history entry, then render it.
     * Inputs:
     *   - next: The Route to show.
     *   - mode: "push" for a new page or "replace" to rewrite the current one.
     *
     * Output:
     *   - None (void)
     */
    function navigate(next, mode) {
      const url = formatRoute(next) + window.location.hash;
      if (mode === "push") {
        window.history.pushState({ depth: currentDepth() + 1 } satisfies EntryState, "", url);
        window.scrollTo(0, 0);
      } else {
        window.history.replaceState({ depth: currentDepth() } satisfies EntryState, "", url);
      }
      setRoute(currentRoute());
    },
    [],
  );

  return [route, navigate];
}
