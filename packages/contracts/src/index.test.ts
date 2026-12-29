import { describe, expect, it } from "vitest";
import { messageSchema } from "./index";

const base = { version: 1, runId: "4f93cd09-eeda-4c1f-9243-b2fa5106b1f1" };
const click = { ...base, stream: "browser", type: "click", x: 7.5, y: 11, button: 0 };
const cart = { ...base, stream: "store", type: "cart_updated", quantity: 1 };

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
    it.each([click, cart, { ...cart, quantity: 0 }])("accepts $type",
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
