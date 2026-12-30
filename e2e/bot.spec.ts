import { expect, test, type WebSocket } from "@playwright/test";
import type { Frame } from "@agentwatch/contracts";
import { runFixture } from "../apps/runner/src/runner";
import { runnerPort } from "../local-servers";

declare global {
  interface Window {
    fixtureInputs: { click: number; keydown: number; pointermove: number; focusin: number; focusout: number };
  }
}

/**
 * Name: observeFixtureInputs
 * Purpose: Count native events in the shell or shopping document independently of runner telemetry.
 * Inputs:
 *   - None
 *
 * Output:
 *   - None (void)
 */
function observeFixtureInputs() {
  const counts = window.fixtureInputs = { click: 0, keydown: 0, pointermove: 0, focusin: 0, focusout: 0 };
  /**
   * Name: countInput
   * Purpose: Increment the observed event's counter without collecting typed values.
   * Inputs:
   *   - event: DOM Event delivered to the shopping document.
   *
   * Output:
   *   - None (void)
   */
  function countInput(event: Event) {
    counts[event.type as keyof typeof counts]++;
  }
  for (const type of Object.keys(counts)) document.addEventListener(type, countInput, true);
}

/**
 * Name: readFixtureInputs
 * Purpose: Snapshot document events for comparison across spectator and direct actions.
 * Inputs:
 *   - None
 *
 * Output:
 *   - Object containing the numeric counts of clicks, typing, pointer motion and focus changes.
 */
function readFixtureInputs() {
  return { ...window.fixtureInputs };
}

/**
 * Name: shoppingState
 * Purpose: Compare all input and store observations across runs while excluding variable capture data.
 * Inputs:
 *   - frame: Frame from a direct run or the spectator socket.
 *
 * Output:
 *   - Object containing the stage, cursor, input counts, focus and cart.
 */
function shoppingState({ image, capturedAt, rssBytes, ...state }: Frame) {
  return state;
}

test("spectator input leaves the bot run unchanged and the viewport returns to human mode",
  /**
   * Name: verifyBotViewport
   * Purpose: Compare the streamed run under spectator hover, click and typing to an undisturbed run,
   *   confirm no message is sent to the runner and verify its display.
   * Inputs:
   *   - page: Playwright Page fixture displaying the shell.
   *   - browser: Playwright Browser fixture for the independent baseline.
   *
   * Output:
   *   - Promise<void> that resolves after the human store is restored.
   */
  async function verifyBotViewport({ page, browser }) {
    const baseline: Frame[] = [];
    const control = await browser.newPage();
    /**
     * Name: recordBaseline
     * Purpose: Retain the undisturbed shopping sequence for comparison with the streamed run.
     * Inputs:
     *   - frame: Frame from the control page.
     *
     * Output:
     *   - None (void)
     */
    function recordBaseline(frame: Frame) {
      baseline.push(frame);
    }
    try {
      await runFixture(control, new AbortController().signal, recordBaseline);
    } finally {
      await control.close();
    }

    const received: Frame[] = [];
    let sent = 0;
    /**
     * Name: watchRunner
     * Purpose: Observe the runner's actual traffic independently of the shell's rendered counters.
     * Inputs:
     *   - socket: Playwright WebSocket opened by the shell.
     *
     * Output:
     *   - None (void)
     */
    function watchRunner(socket: WebSocket) {
      if (socket.url() !== `ws://127.0.0.1:${runnerPort}/bot`) return;
      /**
       * Name: recordFrame
       * Purpose: Save a runner snapshot before the shell renders it.
       * Inputs:
       *   - payload: String or Buffer containing a JSON frame.
       *
       * Output:
       *   - None (void)
       */
      function recordFrame({ payload }: { payload: string | Buffer }) {
        const { runId, ...frame } = JSON.parse(payload.toString());
        expect(runId).toMatch(/^[0-9a-f-]{36}$/i);
        received.push(frame);
      }
      /**
       * Name: countSent
       * Purpose: Detect any outbound spectator messages without recording their contents.
       * Inputs:
       *   - None
       *
       * Output:
       *   - None (void)
       */
      function countSent() {
        sent++;
      }
      socket.on("framereceived", recordFrame);
      socket.on("framesent", countSent);
    }
    await page.goto("/");
    page.on("websocket", watchRunner);
    await page.getByRole("button", { name: "Run bot" }).click();
    const image = page.getByRole("img", { name: "Bot viewport" });
    await expect(image).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("iframe")).toHaveCount(0);
    await page.evaluate(observeFixtureInputs);
    await image.hover({ position: { x: 20, y: 20 } });
    await image.hover({ position: { x: 300, y: 200 } });
    await image.click({ position: { x: 300, y: 200 } });
    await page.keyboard.type("spectator");
    await page.keyboard.press("Tab");
    const local = await page.evaluate(readFixtureInputs);
    expect(local.pointermove).toBeGreaterThanOrEqual(2);
    expect(local.keydown).toBeGreaterThanOrEqual(10);
    expect(local.click).toBeGreaterThanOrEqual(1);
    expect(received.at(-1)?.stage).toBe("results");

    await expect(page.getByText("Added to cart", { exact: true })).toBeVisible({ timeout: 15_000 });
    expect(sent).toBe(0);
    expect(received.map(shoppingState)).toEqual(baseline.map(shoppingState));
    const final = received.at(-1);
    if (!final?.cursor) throw new Error("Missing final runner cursor");
    const measurements = page.locator("header small");
    await expect(measurements).toHaveText(/^[1-9]\d* ms · Node RSS [1-9]\d* MiB$/);
    await expect(measurements).toContainText(`${Math.round(final.rssBytes / 1048576)} MiB`);
    console.log("Bot viewport", await measurements.innerText());
    await expect(page.getByText("Clicks 2", { exact: true })).toBeVisible();
    await expect(page.getByText("Cart 1", { exact: true })).toBeVisible();
    await expect(image).toHaveJSProperty("complete", true);
    await expect(image).not.toHaveJSProperty("naturalWidth", 0);

    const cursor = page.locator("[data-cursor]");
    await expect(cursor).toBeVisible();
    await page.setViewportSize({ width: 760, height: 800 });
    const viewport = await image.boundingBox();
    const marker = await cursor.boundingBox();
    if (!viewport || !marker) throw new Error("Missing viewport or cursor bounds");
    expect(marker.x).toBeGreaterThanOrEqual(viewport.x);
    expect(marker.y).toBeGreaterThanOrEqual(viewport.y);
    expect(marker.x + marker.width).toBeLessThanOrEqual(viewport.x + viewport.width);
    expect(marker.y + marker.height).toBeLessThanOrEqual(viewport.y + viewport.height);
    expect(viewport.width).toBeLessThan(1000);
    expect(marker.x + marker.width / 2).toBeCloseTo(viewport.x + final.cursor.x * viewport.width / 1000, 0);
    expect(marker.y + marker.height / 2).toBeCloseTo(viewport.y + final.cursor.y * viewport.height / 700, 0);

    await page.getByRole("button", { name: "Back to human" }).click();
    await expect(image).toHaveCount(0);
    const store = page.getByTitle("Shopping environment").contentFrame();
    await expect(store.getByRole("status")).toHaveText("Cart (0)");
  },
);

test("the runner opens the product and adds one chair with two real clicks",
  /**
   * Name: verifyFixtureRun
   * Purpose: Compare captured frames with independent DOM observations and exercise the input counters.
   * Inputs:
   *   - page: Playwright Page fixture controlled directly by the runner.
   *
   * Output:
   *   - Promise<void> that resolves after the script and direct input checks pass.
   */
  async function verifyFixtureRun({ page }) {
    await page.addInitScript(observeFixtureInputs);
    const startedAt = Date.now();
    const frames: Frame[] = [];
    let lastCapture = startedAt;
    /**
     * Name: verifyFrame
     * Purpose: Check the JPEG and measured resource data while tracking transitions between stages.
     * Inputs:
     *   - frame: Frame emitted by the running shopping script.
     *
     * Output:
     *   - None (void)
     */
    function verifyFrame(frame: Frame) {
      expect(frame.image.startsWith("/9j/")).toBe(true);
      expect(frame.capturedAt).toBeGreaterThanOrEqual(lastCapture);
      expect(frame.capturedAt).toBeLessThanOrEqual(Date.now());
      expect(frame.rssBytes).toBeGreaterThan(0);
      expect(Number.isFinite(frame.rssBytes)).toBe(true);
      lastCapture = frame.capturedAt;
      frames.push(frame);
    }
    await runFixture(page, new AbortController().signal, verifyFrame);
    expect(frames).toMatchObject([
      { stage: "results", clicks: 0, cart: 0, cursor: null },
      { stage: "results", clicks: 0, cart: 0, cursor: expect.any(Object) },
      { stage: "product", clicks: 1, cart: 0 },
      { stage: "product", clicks: 1, cart: 0, cursor: expect.any(Object) },
      { stage: "added", clicks: 2, cart: 1, cursor: expect.any(Object) },
    ]);
    const final = frames[4];
    expect(final.moves).toBeGreaterThan(0);
    expect(final.keys).toBe(0);
    expect(final.focus).toBe("BUTTON");
    await expect(page.getByRole("button", { name: "Add to cart" })).toBeFocused();
    expect(lastCapture).toBeGreaterThan(startedAt);
    await expect(page.getByRole("status")).toHaveText("Cart (1)");
    const before = await page.evaluate(readFixtureInputs);
    expect(before.click).toBe(2);
    expect(before.keydown).toBe(0);

    // Exercise each detector with real input to the runner page itself.
    await page.mouse.move(5, 5);
    await page.keyboard.type("x");
    await page.keyboard.press("Tab");
    const after = await page.evaluate(readFixtureInputs);
    expect(after.pointermove).toBeGreaterThan(before.pointermove);
    expect(after.keydown).toBeGreaterThan(before.keydown);
    expect(after.focusin + after.focusout).toBeGreaterThan(before.focusin + before.focusout);
    expect(after.click).toBe(before.click);
    await expect(page.getByRole("status")).toHaveText("Cart (1)");
  },
);
