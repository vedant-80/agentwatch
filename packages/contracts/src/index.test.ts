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
   * Purpose: Register acceptance and rejection cases for the two message formats.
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
  },
);
