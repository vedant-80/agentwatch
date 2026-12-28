import { expect, it } from "vitest";
import { storeOrigin } from "../../../local-servers";
import { readStoreMessage } from "./bridge";

const frame = {} as Window;
const runId = "a6e16367-da96-43ca-bfe6-db96327aac01";
const sender = { source: frame, origin: storeOrigin };
const click = { version: 1, runId, stream: "browser", type: "click", x: 5, y: 8, button: 0 };
const cart = { version: 1, runId, stream: "store", type: "cart_updated", quantity: 2 };

it.each([click, cart])("accepts $type from the active frame and run", data => {
  expect(readStoreMessage({ ...sender, data }, frame, runId)).toEqual(data);
});

it.each([
  ["wrong origin", { ...sender, origin: storeOrigin + ".other", data: click }],
  ["different window", { ...sender, source: {} as Window, data: cart }],
  ["stale run", { ...sender, data: { ...click, runId: "285b4b2c-ccb2-4eb5-9f6b-f1c003798c22" } }],
  ["invalid payload", { ...sender, data: { ...cart, quantity: null } }],
])("drops messages for %s", (_, input) => {
  expect(readStoreMessage(input, frame, runId)).toBeUndefined();
});

it("rejects null senders while the iframe is unavailable", () => {
  expect(readStoreMessage({ ...sender, source: null, data: click }, null, runId)).toBeUndefined();
});
