import type { StoreMessage } from "@agentwatch/contracts";
import { webOrigin } from "../../../local-servers";

// A standalone store stays silent even if opened with a copied run URL.
const runId = window.parent === window
  ? null
  : new URLSearchParams(window.location.hash.slice(1)).get("run");

function publish(message: StoreMessage) {
  window.parent.postMessage(message, webOrigin);
}

export function watchClicks() {
  if (!runId) return;
  const onClick = ({ clientX, clientY, button }: MouseEvent) => {
    publish({ version: 1, runId, stream: "browser", type: "click", x: clientX, y: clientY, button });
  };
  document.addEventListener("click", onClick, { capture: true });
  return () => document.removeEventListener("click", onClick, { capture: true });
}

export function publishCart(quantity: number) {
  if (!runId) return;
  publish({ version: 1, runId, stream: "store", type: "cart_updated", quantity });
}
