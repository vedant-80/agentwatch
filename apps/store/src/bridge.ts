import type { PurchasedItem, StoreMessage } from "@agentwatch/contracts";
import type { Order } from "./checkout/order";
import { webOrigin } from "../../../local-servers";

// A standalone store stays silent even if opened with a copied run URL.
const runId = window.parent === window
  ? null
  : new URLSearchParams(window.location.hash.slice(1)).get("run");

/**
 * Name: publish
 * Purpose: Send a store message to the parent window at the configured shell origin.
 * Inputs:
 *   - message: StoreMessage containing a versioned click, cart update or placed order.
 *
 * Output:
 *   - None (void)
 */
function publish(message: StoreMessage) {
  window.parent.postMessage(message, webOrigin);
}

/**
 * Name: watchClicks
 * Purpose: Listen for document clicks during capture when the shell supplies a run ID.
 * Inputs:
 *   - None
 *
 * Output:
 *   - A cleanup function that removes the listener, or undefined outside a run.
 */
export function watchClicks() {
  if (!runId) return;
  /**
   * Name: onClick
   * Purpose: Publish the click position and button for the current run.
   * Inputs:
   *   - event: MouseEvent with viewport coordinates in CSS pixels and a button index.
   *
   * Output:
   *   - None (void)
   */
  const onClick = (event: MouseEvent) => {
    const { clientX, clientY, button } = event;
    publish({ version: 1, runId, stream: "browser", type: "click", x: clientX, y: clientY, button });
  };
  document.addEventListener("click", onClick, { capture: true });
  /**
   * Name: stopWatching
   * Purpose: Remove this run’s capture listener so later clicks are ignored.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function stopWatching() {
    document.removeEventListener("click", onClick, { capture: true });
  }
  return stopWatching;
}

/**
 * Name: publishCart
 * Purpose: Report the new cart quantity to the shell when a run is active.
 * Inputs:
 *   - quantity: Number of chairs currently in the cart.
 *
 * Output:
 *   - None (void)
 */
export function publishCart(quantity: number) {
  if (!runId) return;
  publish({ version: 1, runId, stream: "store", type: "cart_updated", quantity });
}

/**
 * Name: toPurchasedItems
 * Purpose: Translate an order's snapshot lines into the site-independent purchase records the shell judges.
 *   Category and color are catalog identifiers such as "office" and "black"; prices are cents before tax.
 * Inputs:
 *   - order: The placed order.
 *
 * Output:
 *   - An array of PurchasedItem records in order-line order.
 */
export function toPurchasedItems(order: Order): PurchasedItem[] {
  const items: PurchasedItem[] = [];
  for (const line of order.lines) {
    items.push({
      sku: line.variantId,
      name: line.name,
      category: line.category,
      color: line.color,
      unitPrice: line.unitPrice,
      quantity: line.quantity,
    });
  }
  return items;
}

/**
 * Name: publishOrder
 * Purpose: Report a placed order to the shell when a run is active, so the shell can judge the task.
 *   The store itself never knows what the task is.
 * Inputs:
 *   - order: The placed order.
 *
 * Output:
 *   - None (void)
 */
export function publishOrder(order: Order) {
  if (!runId) return;
  publish({ version: 1, runId, stream: "store", type: "order_placed", orderId: order.id, items: toPurchasedItems(order) });
}
