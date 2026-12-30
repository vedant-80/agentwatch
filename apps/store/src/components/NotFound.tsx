import { resultsRoute } from "../routing/route";
import type { Navigate } from "../routing/useRoute";
import { RouteLink } from "./RouteLink";

/**
 * Name: NotFound
 * Purpose: Explain that a page or product does not exist and offer a way back to the chairs.
 * Inputs:
 *   - navigate: Function that changes the route.
 *
 * Output:
 *   - A section element with a link that opens the unfiltered results as a new page.
 */
export function NotFound({ navigate }: { navigate: Navigate }) {
  return (
    <section className="not-found">
      <h1>We couldn't find that page</h1>
      <RouteLink to={resultsRoute()} navigate={navigate}>Browse all chairs</RouteLink>
    </section>
  );
}
