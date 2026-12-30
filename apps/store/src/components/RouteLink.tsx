import type { MouseEvent, ReactNode } from "react";
import { formatRoute, type Route } from "../routing/route";
import { goBack, type Navigate } from "../routing/useRoute";
import { isPlainClick } from "./links";

/**
 * Name: RouteLink
 * Purpose: Link to another store page. A plain click opens it in-page as a new history entry; a modifier
 *   click is left to the browser, which opens the link's real URL.
 * Inputs:
 *   - to: The Route to open.
 *   - navigate: Function that changes the route.
 *   - className: Optional CSS class for the anchor.
 *   - label: Optional accessible name, for content that cannot name a link itself (such as a status region).
 *   - children: The link's content, which also forms its accessible name when no label is given.
 *
 * Output:
 *   - An anchor element whose href is the route's canonical URL.
 */
export function RouteLink({ to, navigate, className, label, children }: {
  to: Route;
  navigate: Navigate;
  className?: string;
  label?: string;
  children: ReactNode;
}) {
  /**
   * Name: openRoute
   * Purpose: Open the linked page in-page, unless the click should open a new tab or window.
   * Inputs:
   *   - event: The click on the link.
   *
   * Output:
   *   - None (void)
   */
  function openRoute(event: MouseEvent<HTMLAnchorElement>) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    navigate(to, "push");
  }
  return <a className={className} href={formatRoute(to)} aria-label={label} onClick={openRoute}>{children}</a>;
}

/**
 * Name: BackLink
 * Purpose: Return to the previous store page the same way browser Back does. When there is no store page
 *   behind the current one, open the fallback as a new page instead. A modifier click opens the fallback's
 *   URL in a new tab or window.
 * Inputs:
 *   - fallback: The Route to open when there is no earlier store page; also the link's href.
 *   - navigate: Function that changes the route.
 *   - className: Optional CSS class for the anchor.
 *   - children: The link's content, which also forms its accessible name.
 *
 * Output:
 *   - An anchor element.
 */
export function BackLink({ fallback, navigate, className, children }: {
  fallback: Route;
  navigate: Navigate;
  className?: string;
  children: ReactNode;
}) {
  /**
   * Name: returnToPrevious
   * Purpose: Leave the current page through history, unless the click should open a new tab or window.
   * Inputs:
   *   - event: The click on the link.
   *
   * Output:
   *   - None (void)
   */
  function returnToPrevious(event: MouseEvent<HTMLAnchorElement>) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    goBack(navigate, fallback);
  }
  return <a className={className} href={formatRoute(fallback)} onClick={returnToPrevious}>{children}</a>;
}
