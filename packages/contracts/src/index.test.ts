import { describe, expect, it } from "vitest";
import { messageSchema } from "./index";

const base = { version: 1, runId: "4f93cd09-eeda-4c1f-9243-b2fa5106b1f1" };
const click = { ...base, stream: "browser", type: "click", x: 7.5, y: 11, button: 0 };
const cart = { ...base, stream: "store", type: "cart_updated", quantity: 1 };
const line = { sku: "alder-task-chair-black", name: "Alder Task Chair", category: "office", color: "black", unitPrice: 12900, quantity: 2 };
const order = { ...base, stream: "store", type: "order_placed", orderId: "CH-1001", items: [line] };

describe("versioned store bridge",
  /**
   * Name: registerContractTests
   * Purpose: Register acceptance and rejection cases for the click, cart update and order message formats,
   *   including the field each rejection is attributed to.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function registerContractTests() {
    it.each([click, cart, { ...cart, quantity: 0 }, order, { ...order, items: [line, { ...line, sku: "x", unitPrice: 0, quantity: 1 }] }])("accepts $type",
      /**
       * Name: acceptValidPayload
       * Purpose: Check that the schema preserves all fields of an allowed message.
       * Inputs:
       *   - data: Object containing a versioned click or cart update.
       *
       * Output:
       *   - None (void)
       */
      function acceptValidPayload(data) {
        expect(messageSchema.parse(data)).toEqual(data);
      },
    );

    it.each([
      null, [], {}, { ...click, version: 2 }, { ...click, runId: "" },
      { ...click, stream: "store" }, { ...cart, stream: "browser" },
      { ...click, type: "cart_updated" }, { ...cart, type: "click" },
      { ...cart, quantity: -1 }, { ...cart, quantity: 1.5 }, { ...cart, quantity: "1" },
      { ...click, x: NaN }, { ...click, y: Infinity }, { ...click, button: -1 },
      { ...click, operator: "human" }, { ...cart, prompt: "private" },
      { ...order, stream: "browser" }, { ...order, items: [] }, { ...order, orderId: "" }, { ...order, total: 13965 },
      { ...order, items: [{ ...line, unitPrice: 129.99 }] }, { ...order, items: [{ ...line, unitPrice: -1 }] },
      { ...order, items: [{ ...line, quantity: 0 }] }, { ...order, items: [{ ...line, quantity: 1.5 }] },
      { ...order, items: [{ ...line, color: "" }] }, { ...order, items: [{ ...line, email: "x@example.com" }] },
      { ...order, items: Array(51).fill(line) }, { ...cart, items: [line] },
    ])("rejects malformed input %j",
      /**
       * Name: rejectInvalidPayload
       * Purpose: Verify that malformed messages and unexpected fields fail validation.
       * Inputs:
       *   - data: An unknown value representing a malformed message.
       *
       * Output:
       *   - None (void)
       */
      function rejectInvalidPayload(data) {
        expect(messageSchema.safeParse(data).success).toBe(false);
      },
    );

    it.each([
      [{ ...click, stream: "store" }, "invalid_value", ["stream"]],
      [{ ...cart, stream: "browser" }, "invalid_value", ["stream"]],
      [{ ...order, stream: "browser" }, "invalid_value", ["stream"]],
      [{ ...cart, type: "order_placed" }, "invalid_type", ["orderId"]],
      [{ ...order, type: "order_cancelled" }, "invalid_union", ["type"]],
      [{ ...click, operator: "human" }, "unrecognized_keys", []],
      [{ ...cart, items: [line] }, "unrecognized_keys", []],
      [{ ...order, total: 13965 }, "unrecognized_keys", []],
      [{ ...order, items: [] }, "too_small", ["items"]],
      [{ ...order, items: Array(51).fill(line) }, "too_big", ["items"]],
      [{ ...order, orderId: "" }, "too_small", ["orderId"]],
      [{ ...order, items: [line, { ...line, unitPrice: 129.99 }] }, "invalid_type", ["items", 1, "unitPrice"]],
      [{ ...order, items: [{ ...line, unitPrice: "12900" }] }, "invalid_type", ["items", 0, "unitPrice"]],
      [{ ...order, items: [{ ...line, unitPrice: -1 }] }, "too_small", ["items", 0, "unitPrice"]],
      [{ ...order, items: [{ ...line, quantity: 0 }] }, "too_small", ["items", 0, "quantity"]],
      [{ ...order, items: [{ ...line, quantity: 1.5 }] }, "invalid_type", ["items", 0, "quantity"]],
      [{ ...order, items: [{ ...line, color: "" }] }, "too_small", ["items", 0, "color"]],
      [{ ...order, items: [{ ...line, email: "x@example.com" }] }, "unrecognized_keys", ["items", 0]],
    ] as const)("rejects %j with %s at its mutated field",
      /**
       * Name: rejectForIntendedReason
       * Purpose: Check that each malformed message fails on the field the case changes, so a case cannot pass
       *   by being rejected for some unrelated reason now that the union is discriminated by type.
       * Inputs:
       *   - data: A valid message with one field changed, added or swapped.
       *   - code: The Zod issue code expected for that change.
       *   - path: The path of the expected issue within the message.
       *
       * Output:
       *   - None (void)
       */
      function rejectForIntendedReason(data, code, path) {
        const result = messageSchema.safeParse(data);
        expect(result.success).toBe(false);
        expect(result.error?.issues).toContainEqual(expect.objectContaining({ code, path }));
      },
    );

    it("accepts an order with the maximum of 50 lines and keeps every one",
      /**
       * Name: acceptLargestOrder
       * Purpose: Check the upper item limit is inclusive, so a full 50-line order is judged rather than dropped.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void)
       */
      function acceptLargestOrder() {
        const largest = { ...order, items: Array(50).fill(line) };
        expect(messageSchema.parse(largest)).toEqual(largest);
      },
    );
  },
);
