import { describe, expect, it } from "vitest";
import { messageSchema } from "./index";

const base = { version: 1, runId: "4f93cd09-eeda-4c1f-9243-b2fa5106b1f1" };
const click = { ...base, stream: "browser", type: "click", x: 7.5, y: 11, button: 0 };
const cart = { ...base, stream: "store", type: "cart_updated", quantity: 1 };

describe("versioned store bridge", () => {
  it.each([click, cart, { ...cart, quantity: 0 }])("accepts $type", data => {
    expect(messageSchema.parse(data)).toEqual(data);
  });

  it.each([
    null, [], {}, { ...click, version: 2 }, { ...click, runId: "" },
    { ...click, stream: "store" }, { ...cart, stream: "browser" },
    { ...cart, quantity: -1 }, { ...cart, quantity: 1.5 }, { ...cart, quantity: "1" },
    { ...click, x: NaN }, { ...click, y: Infinity }, { ...click, button: -1 },
    { ...click, operator: "human" }, { ...cart, prompt: "private" },
  ])("rejects malformed input %j", data => {
    expect(messageSchema.safeParse(data).success).toBe(false);
  });
});
