import { expect, it } from "vitest";
import { storeOrigin } from "../../../local-servers";
import { readStoreMessage } from "./bridge";

const frame = {} as Window;
const runId = "a6e16367-da96-43ca-bfe6-db96327aac01";
const sender = { source: frame, origin: storeOrigin };
const click = { version: 1, runId, stream: "browser", type: "click", x: 5, y: 8, button: 0 };
const cart = { version: 1, runId, stream: "store", type: "cart_updated", quantity: 2 };
const line = { sku: "corvo-mesh-office-chair-black", name: "Corvo Mesh Office Chair", category: "office", color: "black", unitPrice: 14999, quantity: 1 };
const order = { version: 1, runId, stream: "store", type: "order_placed", orderId: "CH-1001", items: [line] };

it.each([click, cart, order])("accepts $type from the active frame and run",
  /**
   * Name: acceptActiveMessage
   * Purpose: Check that a valid message survives validation unchanged.
   * Inputs:
   *   - data: Object containing a click, cart update or placed order for the active run.
   *
   * Output:
   *   - None (void)
   */
  function acceptActiveMessage(data) {
    expect(readStoreMessage({ ...sender, data }, frame, runId)).toEqual(data);
  },
);

it.each([
  ["wrong origin", { ...sender, origin: storeOrigin + ".other", data: click }],
  ["different window", { ...sender, source: {} as Window, data: cart }],
  ["stale run", { ...sender, data: { ...click, runId: "285b4b2c-ccb2-4eb5-9f6b-f1c003798c22" } }],
  ["invalid payload", { ...sender, data: { ...cart, quantity: null } }],
  ["an order from the wrong origin", { ...sender, origin: storeOrigin + ".other", data: order }],
  ["an order from a different window", { ...sender, source: {} as Window, data: order }],
  ["an order from a stale run", { ...sender, data: { ...order, runId: "285b4b2c-ccb2-4eb5-9f6b-f1c003798c22" } }],
  ["an order with a fractional price", { ...sender, data: { ...order, items: [{ ...line, unitPrice: 149.99 }] } }],
  ["an order with an extra field", { ...sender, data: { ...order, total: 16236 } }],
])("drops messages for %s",
  /**
   * Name: rejectInvalidMessage
   * Purpose: Check that an invalid sender, run or payload is ignored.
   * Inputs:
   *   - _: String identifying the rejection case in the test title.
   *   - input: Object containing message event fields with one invalid value.
   *
   * Output:
   *   - None (void)
   */
  function rejectInvalidMessage(_, input) {
    expect(readStoreMessage(input, frame, runId)).toBeUndefined();
  },
);

it("rejects null senders while the iframe is unavailable",
  /**
   * Name: rejectMissingFrame
   * Purpose: Verify that a null source cannot match an unavailable store window.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function rejectMissingFrame() {
    expect(readStoreMessage({ ...sender, source: null, data: click }, null, runId)).toBeUndefined();
  },
);
