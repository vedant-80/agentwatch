import type { MouseEvent } from "react";

/**
 * Name: isPlainClick
 * Purpose: Tell whether a link click should be handled in-page rather than left to the browser,
 *   so modifier clicks still open a new tab or window.
 * Inputs:
 *   - event: The click on an anchor element.
 *
 * Output:
 *   - A boolean that is true for an unmodified primary-button click.
 */
export function isPlainClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
