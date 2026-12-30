import type { Frame } from "@agentwatch/contracts";

/** Live input counters kept inside the fixture document. */
export type Observation = Pick<Frame, "cursor" | "clicks" | "moves" | "keys">;

/**
 * Name: observe
 * Purpose: Track actual inputs in the fixture document without retaining typed values.
 *   Runs inside the page through Playwright, so it must not reference module scope.
 * Inputs:
 *   - None
 *
 * Output:
 *   - An Observation with live input counters and the last mouse position in viewport CSS pixels.
 */
export function observe(): Observation {
  const input: Observation = { cursor: null, clicks: 0, moves: 0, keys: 0 };

  /**
   * Name: mouse
   * Purpose: Count mouse events and remember their viewport position.
   * Inputs:
   *   - event: MouseEvent delivered by the fixture document.
   *
   * Output:
   *   - None (void)
   */
  function mouse(event: MouseEvent) {
    input.cursor = { x: event.clientX, y: event.clientY };
    if (event.type === "click") input.clicks++;
    else input.moves++;
  }

  /**
   * Name: key
   * Purpose: Count key presses without accessing their contents.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function key() {
    input.keys++;
  }

  document.addEventListener("mousemove", mouse, true);
  document.addEventListener("click", mouse, true);
  document.addEventListener("keydown", key, true);
  return input;
}

/**
 * Name: readState
 * Purpose: Snapshot the counters, active element and committed cart in the store document.
 *   Runs inside the page through Playwright, so it must not reference module scope.
 * Inputs:
 *   - input: Live Observation returned by observe.
 *
 * Output:
 *   - The Observation fields plus the focused element's tag and the cart quantity.
 */
export function readState(input: Observation): Observation & Pick<Frame, "focus" | "cart"> {
  const cart = document.querySelector('[role="status"]')?.textContent?.match(/^Cart \((\d+)\)$/);
  if (!cart) throw new Error("Missing cart status");
  return { ...input, focus: document.activeElement?.tagName ?? "", cart: Number(cart[1]) };
}
