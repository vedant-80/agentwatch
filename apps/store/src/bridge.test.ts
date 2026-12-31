import { afterEach, expect, it, vi } from "vitest";
import { webOrigin } from "../../../local-servers";

const runId = "a6e16367-da96-43ca-bfe6-db96327aac01";

afterEach(
  /**
   * Name: resetBridge
   * Purpose: Restore browser globals and clear the module cache between embedding scenarios.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function resetBridge() {
    vi.unstubAllGlobals();
    vi.resetModules();
  },
);

it("publishes clicks and cart changes independently and stops listening on cleanup",
  /**
   * Name: verifyIndependentStreams
   * Purpose: Verify click and cart messages independently and check that cleanup stops click capture.
   * Inputs:
   *   - None
   *
   * Output:
   *   - Promise<void> that resolves when all assertions pass.
   */
  async function verifyIndependentStreams() {
    const postMessage = vi.fn();
    vi.stubGlobal("window", { parent: { postMessage }, location: { hash: `#run=${runId}` } });
    vi.stubGlobal("document", new EventTarget());
    const { watchClicks, publishCart } = await import("./bridge");
    const stop = watchClicks();

    const click = Object.assign(new Event("click"), { clientX: 5, clientY: 8, button: 0 });
    document.dispatchEvent(click);
    expect(postMessage).toHaveBeenCalledExactlyOnceWith(
      { version: 1, runId, stream: "browser", type: "click", x: 5, y: 8, button: 0 },
      webOrigin,
    );

    postMessage.mockClear();
    stop?.();
    document.dispatchEvent(click);
    publishCart(2);
    expect(postMessage).toHaveBeenCalledExactlyOnceWith(
      { version: 1, runId, stream: "store", type: "cart_updated", quantity: 2 },
      webOrigin,
    );
  },
);

it("keeps a standalone store silent even with a run fragment",
  /**
   * Name: verifyStandaloneSilence
   * Purpose: Verify that a standalone store with a copied run URL publishes nothing.
   * Inputs:
   *   - None
   *
   * Output:
   *   - Promise<void> that resolves when all assertions pass.
   */
  async function verifyStandaloneSilence() {
    const page = { postMessage: vi.fn(), location: { hash: `#run=${runId}` } };
    vi.stubGlobal("window", Object.assign(page, { parent: page }));
    const { watchClicks, publishCart } = await import("./bridge");

    expect(watchClicks()).toBeUndefined();
    publishCart(1);
    expect(page.postMessage).not.toHaveBeenCalled();
  },
);

it("reports a placed order as validated, site-independent purchase records and stays silent standalone",
  /**
   * Name: verifyOrderReport
   * Purpose: Verify that an embedded store posts one order_placed message that passes the shared contract, with
   *   every line's identifiers, unit price before tax and quantity, and that a standalone store posts nothing.
   * Inputs:
   *   - None
   *
   * Output:
   *   - Promise<void> that resolves when all assertions pass.
   */
  async function verifyOrderReport() {
    const { messageSchema } = await import("@agentwatch/contracts");
    const { addToCart, emptyCart, setQuantity } = await import("./cart/cart");
    const { catalog } = await import("./catalog/products");
    const { createOrder } = await import("./checkout/order");
    const cart = setQuantity(addToCart(addToCart(emptyCart, "brisk-ergonomic-chair-blue"), "perch-bar-stool-white"), "perch-bar-stool-white", 2);
    const order = createOrder("CH-1001", cart, catalog);

    const postMessage = vi.fn();
    vi.stubGlobal("window", { parent: { postMessage }, location: { hash: `#run=${runId}` } });
    const embedded = await import("./bridge");
    embedded.publishOrder(order);
    expect(postMessage).toHaveBeenCalledTimes(1);
    const [message, origin] = postMessage.mock.calls[0];
    expect(origin).toBe(webOrigin);
    expect(messageSchema.parse(message)).toEqual({
      version: 1, runId, stream: "store", type: "order_placed", orderId: "CH-1001",
      items: [
        { sku: "brisk-ergonomic-chair-blue", name: "Brisk Ergonomic Chair", category: "office", color: "blue", unitPrice: 12900, quantity: 1 },
        { sku: "perch-bar-stool-white", name: "Perch Bar Stool", category: "stool", color: "white", unitPrice: 6900, quantity: 2 },
      ],
    });

    vi.resetModules();
    const page = { postMessage: vi.fn(), location: { hash: `#run=${runId}` } };
    vi.stubGlobal("window", Object.assign(page, { parent: page }));
    const standalone = await import("./bridge");
    standalone.publishOrder(order);
    expect(page.postMessage).not.toHaveBeenCalled();
  },
);
