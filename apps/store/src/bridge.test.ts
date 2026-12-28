import { afterEach, expect, it, vi } from "vitest";
import { webOrigin } from "../../../local-servers";

const runId = "a6e16367-da96-43ca-bfe6-db96327aac01";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it("publishes clicks and cart changes independently and stops listening on cleanup", async () => {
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
});

it("keeps a standalone store silent even with a run fragment", async () => {
  const page = { postMessage: vi.fn(), location: { hash: `#run=${runId}` } };
  vi.stubGlobal("window", Object.assign(page, { parent: page }));
  const { watchClicks, publishCart } = await import("./bridge");

  expect(watchClicks()).toBeUndefined();
  publishCart(1);
  expect(page.postMessage).not.toHaveBeenCalled();
});
