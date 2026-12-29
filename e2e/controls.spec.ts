import { expect, test, type Page, type WebSocket } from "@playwright/test";
import type { Ack } from "../apps/runner/src/control";
import { viewport, type Frame } from "../apps/runner/src/frame";
import { runnerPort, storeOrigin } from "../local-servers";

/**
 * Name: startBot
 * Purpose: Start the real runner and observe its control acknowledgments and store snapshots.
 * Inputs:
 *   - page: Playwright Page for the shell.
 *
 * Output:
 *   - Promise resolving to the runner socket and its live frame and acknowledgment lists.
 */
async function startBot(page: Page) {
  await page.goto("/");
  /**
   * Name: isRunner
   * Purpose: Ignore unrelated sockets such as Vite hot reload.
   * Inputs:
   *   - candidate: Playwright WebSocket opened by this page.
   * Output:
   *   - Boolean indicating an exact match for the local bot endpoint.
   */
  function isRunner(candidate: WebSocket) {
    return candidate.url() === `ws://127.0.0.1:${runnerPort}/bot`;
  }
  const connected = page.waitForEvent("websocket", isRunner);
  await page.getByRole("button", { name: "Run bot" }).click();
  const socket = await connected;
  expect(socket.url()).toBe(`ws://127.0.0.1:${runnerPort}/bot`);
  const frames: (Frame & { runId: string })[] = [];
  const acks: Ack[] = [];
  /**
   * Name: observeMessage
   * Purpose: Separate runner snapshots from acknowledgments independently of the displayed status.
   * Inputs:
   *   - payload: String or Buffer containing one JSON message.
   *
   * Output:
   *   - None (void)
   */
  function observeMessage({ payload }: { payload: string | Buffer }) {
    const message = JSON.parse(payload.toString());
    if ("image" in message) frames.push(message);
    else acks.push(message);
  }
  socket.on("framereceived", observeMessage);
  return { socket, frames, acks };
}

test("Escape pauses the pending cart action and Resume adds the chair exactly once",
  /**
   * Name: resumeBot
   * Purpose: Hold the product past its scheduled click and verify a single continuation on the same clock.
   * Inputs:
   *   - page: Playwright Page displaying the live bot.
   *
   * Output:
   *   - Promise<void> resolved after the bot completes its shopping sequence.
   */
  async function resumeBot({ page }) {
    const { socket, frames, acks } = await startBot(page);
    const status = page.getByRole("status");
    await expect(status).toHaveText("Inspecting chair", { timeout: 15_000 });
    await page.keyboard.press("Escape");
    await expect(status).toHaveText("Paused");
    const { runId } = frames[0];
    expect(acks).toMatchObject([{ runId, version: 1, action: "pause", paused: true, human: false }]);
    expect(frames.at(-1)).toMatchObject({ runId, stage: "product", clicks: 1, cart: 0 });

    // A second Escape must leave the stream silent past the 1.1 s hover and 0.4 s click delays.
    await page.keyboard.press("Escape");
    await expect(socket.waitForEvent("framereceived", { timeout: 2_000 })).rejects.toThrow(/Timeout/);
    await expect(status).toHaveText("Paused");
    const closed = socket.waitForEvent("close");
    await page.getByRole("button", { name: "Resume" }).click();
    await expect(status).toHaveText("Added to cart");
    await closed;
    expect(acks).toHaveLength(2);
    expect(acks[1]).toMatchObject({
      runId, version: 2, action: "resume", paused: false, human: false, elapsedMs: acks[0].elapsedMs,
    });
    expect(frames.at(-1)).toMatchObject({ runId, stage: "added", clicks: 2, cart: 1, keys: 0 });
    await expect(page.getByText("Clicks 2", { exact: true })).toBeVisible();
    await expect(page.getByText("Cart 1", { exact: true })).toBeVisible();
  },
);

test("paused takeover keeps the product open for a scaled human cart click",
  /**
   * Name: takeOverProduct
   * Purpose: Locate the cart target independently and use the displayed image to control the same run.
   * Inputs:
   *   - page: Playwright Page displaying a scaled bot viewport.
   *   - context: BrowserContext for opening an independent store to measure the cart button.
   *
   * Output:
   *   - Promise<void> resolved after the remote store commits the human click.
   */
  async function takeOverProduct({ page, context }) {
    const store = await context.newPage();
    await store.setViewportSize(viewport);
    await store.goto(`${storeOrigin}/?fixture=bot`);
    await store.getByRole("button", { name: "View chair" }).click();
    const button = await store.getByRole("button", { name: "Add to cart" }).boundingBox();
    await store.close();
    if (!button) throw new Error("Missing cart button in reference store");

    await page.setViewportSize({ width: 760, height: 800 });
    const { socket, frames, acks } = await startBot(page);
    const status = page.getByRole("status");
    const image = page.getByRole("img", { name: "Bot viewport" });
    await expect(status).toHaveText("Inspecting chair", { timeout: 15_000 });
    await page.getByRole("button", { name: "Pause" }).click();
    await expect(status).toHaveText("Paused");
    const product = frames.at(-1);
    if (!product) throw new Error("Missing product snapshot");
    const { runId } = product;
    await page.getByRole("button", { name: "Take over" }).click();
    await expect(page.getByText("Human takeover", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Take over" })).toHaveCount(0);
    await expect(status).toHaveText("Paused");
    await expect(page.getByText("Clicks 1", { exact: true })).toBeVisible();
    await expect(page.getByText("Cart 0", { exact: true })).toBeVisible();

    const bounds = await image.boundingBox();
    if (!bounds) throw new Error("Missing remote image");
    expect(bounds.width).toBeLessThan(viewport.width);
    const position = {
      x: (button.x + button.width / 2) * bounds.width / viewport.width,
      y: (button.y + button.height / 2) * bounds.height / viewport.height,
    };
    await image.click({ position });
    await expect(status).toHaveText("Paused");
    await page.getByRole("button", { name: "Resume" }).click();
    await expect(status).toHaveText("Inspecting chair");
    // Wait past the bot's original cart action before supplying any live human input.
    await expect(socket.waitForEvent("framereceived", { timeout: 2_000 })).rejects.toThrow(/Timeout/);
    expect(frames.at(-1)).toMatchObject({
      runId, stage: "product", clicks: 1, cart: 0, cursor: product.cursor, focus: product.focus,
    });
    expect(acks).toMatchObject([
      { runId, version: 1, action: "pause", paused: true, human: false },
      { runId, version: 2, action: "takeover", paused: true, human: true, elapsedMs: acks[0].elapsedMs },
      { runId, version: 3, action: "resume", paused: false, human: true, elapsedMs: acks[0].elapsedMs },
    ]);

    await image.click({ position });
    await expect(status).toHaveText("Added to cart");
    await expect(page.getByText("Clicks 2", { exact: true })).toBeVisible();
    await expect(page.getByText("Cart 1", { exact: true })).toBeVisible();
    await expect(page.getByText("Human takeover", { exact: true })).toBeVisible();
    const click = acks[3];
    expect(click).toMatchObject({ runId, version: 4, action: "click", paused: false, human: true });
    if (click.action !== "click") throw new Error("Missing click acknowledgment");
    expect(Math.abs(click.x - (button.x + button.width / 2))).toBeLessThan(3);
    expect(Math.abs(click.y - (button.y + button.height / 2))).toBeLessThan(3);
    expect(frames.at(-1)).toMatchObject({
      runId, stage: "added", clicks: 2, cart: 1, focus: "BUTTON", cursor: { x: click.x, y: click.y },
    });
    await page.getByRole("button", { name: "Back to human" }).click();
  },
);

test("a second tab sees the capacity placeholder until the paused visitor disconnects",
  /**
   * Name: releaseRunner
   * Purpose: Verify admission of a new shopper after leaving a paused session via Back to human.
   * Inputs:
   *   - page: Playwright Page holding the single runner slot.
   *   - context: BrowserContext for a second tab competing for that slot.
   *
   * Output:
   *   - Promise<void> resolved after the second tab receives a fresh live run.
   */
  async function releaseRunner({ page, context }) {
    const { socket } = await startBot(page);
    await expect(page.getByRole("status")).toHaveText("Browsing results", { timeout: 15_000 });
    await page.keyboard.press("Escape");
    await expect(page.getByRole("status")).toHaveText("Paused");
    const second = await context.newPage();
    await second.goto("/");
    const run = second.getByRole("button", { name: "Run bot" });
    const status = second.getByRole("status");
    await run.click();
    await expect(status).toHaveText("Runner busy");
    await expect(second.getByText("Recorded demonstration unavailable", { exact: true })).toBeVisible();
    await expect(second.getByRole("img", { name: "Bot viewport" })).toHaveCount(0);
    await expect(second.getByRole("button", { name: "Take over" })).toHaveCount(0);
    await expect(page.getByRole("status")).toHaveText("Paused");

    const closed = socket.waitForEvent("close");
    await page.getByRole("button", { name: "Back to human" }).click();
    await closed;
    await expect(page.getByTitle("Shopping environment").contentFrame().getByRole("status")).toHaveText("Cart (0)");

    /**
     * Name: retryAfterCleanup
     * Purpose: Retry the busy tab while the runner finishes closing the previous browser.
     * Inputs:
     *   - None
     *
     * Output:
     *   - Promise resolving to the status string after the new connection is accepted or refused.
     */
    async function retryAfterCleanup() {
      await second.getByRole("button", { name: "Back to human" }).click();
      await run.click();
      await expect(status).toHaveText(/^(Runner busy|Browsing results)$/, { timeout: 15_000 });
      return status.innerText();
    }
    await expect.poll(retryAfterCleanup, { timeout: 15_000 }).toBe("Browsing results");
    await expect(second.getByRole("img", { name: "Bot viewport" })).toBeVisible();
    await expect(second.getByText("Clicks 0", { exact: true })).toBeVisible();
    await expect(second.getByText("Cart 0", { exact: true })).toBeVisible();
    await second.getByRole("button", { name: "Back to human" }).click();
  },
);
