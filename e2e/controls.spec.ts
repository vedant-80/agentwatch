import { expect, test, type Page, type WebSocket } from "@playwright/test";
import { viewport, type Ack, type Frame } from "@agentwatch/contracts";
import { runFixture } from "../apps/runner/src/runner";
import { Session } from "../apps/runner/src/session";
import { runnerPort, storeOrigin } from "../local-servers";

declare global {
  interface Window {
    controlInputs: { click: number; pointermove: number; keydown: number };
  }
}

/**
 * Name: countPageInputs
 * Purpose: Count native input events in the runner-driven document independently of runner telemetry.
 * Inputs:
 *   - None
 *
 * Output:
 *   - None (void)
 */
function countPageInputs() {
  const counts = window.controlInputs = { click: 0, pointermove: 0, keydown: 0 };
  /**
   * Name: countInput
   * Purpose: Increment the counter for the observed event type.
   * Inputs:
   *   - event: DOM Event delivered to the document.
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
 * Name: readPageInputs
 * Purpose: Snapshot the native input counters of the runner-driven document.
 * Inputs:
 *   - None
 *
 * Output:
 *   - Object containing click, pointer movement and key press counts.
 */
function readPageInputs() {
  return { ...window.controlInputs };
}

/**
 * Name: trigger
 * Purpose: Create a promise that a synchronous runner callback can resolve.
 * Inputs:
 *   - None
 *
 * Output:
 *   - Object with the pending promise and the function that resolves it.
 */
function trigger() {
  let fire!: () => void;
  /**
   * Name: bindResolve
   * Purpose: Expose the promise's resolve function to the caller.
   * Inputs:
   *   - resolve: Function fulfilling the promise.
   *
   * Output:
   *   - None (void)
   */
  function bindResolve(resolve: () => void) {
    fire = resolve;
  }
  const promise = new Promise<void>(bindResolve);
  return { promise, fire };
}

/**
 * Name: startBot
 * Purpose: Start the real runner and observe its control acknowledgments and store snapshots.
 * Inputs:
 *   - page: Playwright Page for the shell.
 *
 * Output:
 *   - Promise resolving to the runner socket, its live frame and acknowledgment lists and a combined
 *     wire-order log of both.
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
  const log: ((Frame & { runId: string }) | Ack)[] = [];
  /**
   * Name: observeMessage
   * Purpose: Separate runner snapshots from acknowledgments independently of the displayed status,
   *   and keep both in a single wire-order log.
   * Inputs:
   *   - payload: String or Buffer containing one JSON message.
   *
   * Output:
   *   - None (void)
   */
  function observeMessage({ payload }: { payload: string | Buffer }) {
    const message = JSON.parse(payload.toString());
    log.push(message);
    if ("image" in message) frames.push(message);
    else acks.push(message);
  }
  socket.on("framereceived", observeMessage);
  return { socket, frames, acks, log };
}


/**
 * Name: runWhenFree
 * Purpose: Start a bot run from the human view, retrying through capacity refusals while a previous
 *   browser finishes closing.
 * Inputs:
 *   - page: Playwright Page showing the human store with a Run bot button.
 *
 * Output:
 *   - Promise<void> resolved once a fresh live run shows its first results frame.
 */
async function runWhenFree(page: Page) {
  const status = page.getByRole("status");

  /**
   * Name: attempt
   * Purpose: Request one run and return to the human view if the runner refuses it.
   * Inputs:
   *   - None
   *
   * Output:
   *   - Promise resolving to the status string after the connection is accepted or refused.
   */
  async function attempt() {
    await page.getByRole("button", { name: "Run bot" }).click();
    await expect(status).toHaveText(/^(Runner busy|Browsing results)$/, { timeout: 15_000 });
    const text = await status.innerText();
    if (text === "Runner busy") await page.getByRole("button", { name: "Back to human" }).click();
    return text;
  }
  await expect.poll(attempt, { timeout: 15_000 }).toBe("Browsing results");
}

test("Escape pauses the pending cart action and Resume adds the chair exactly once",
  /**
   * Name: resumeBot
   * Purpose: Hold the product past its scheduled click and verify a single continuation on the same clock,
   *   with no frame between the pause and resume acknowledgments and the undisturbed five-frame sequence.
   * Inputs:
   *   - page: Playwright Page displaying the live bot.
   *
   * Output:
   *   - Promise<void> resolved after the bot completes its shopping sequence.
   */
  async function resumeBot({ page }) {
    const { socket, frames, acks, log } = await startBot(page);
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
    // The whole run is the undisturbed five-step sequence: nothing duplicated, nothing captured while paused.
    expect(frames).toMatchObject([
      { runId, stage: "results", clicks: 0, cart: 0 },
      { runId, stage: "results", clicks: 0, cart: 0 },
      { runId, stage: "product", clicks: 1, cart: 0 },
      { runId, stage: "product", clicks: 1, cart: 0 },
      { runId, stage: "added", clicks: 2, cart: 1 },
    ]);
    expect(log.indexOf(acks[1])).toBe(log.indexOf(acks[0]) + 1);
  },
);

test("paused takeover keeps the product open for a scaled human cart click",
  /**
   * Name: takeOverProduct
   * Purpose: Locate the cart target independently and use the displayed image to control the same run,
   *   confirm the click only after its result frame, then verify disconnecting frees the browser slot.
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
    const { socket, frames, acks, log } = await startBot(page);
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
    // The click is confirmed only after the frame showing its result, and nothing follows it.
    expect(log.slice(-2)).toEqual([frames.at(-1), click]);

    // Leaving a human-controlled run must release its browser slot for the next visitor.
    const closed = socket.waitForEvent("close");
    await page.getByRole("button", { name: "Back to human" }).click();
    await closed;
    const next = await context.newPage();
    await next.goto("/");
    await runWhenFree(next);
    await expect(next.getByText("Bot mode", { exact: true })).toBeVisible();
    await expect(next.getByText("Cart 0", { exact: true })).toBeVisible();
    await next.getByRole("button", { name: "Back to human" }).click();
  },
);

test("a second tab sees the capacity placeholder until the paused visitor disconnects",
  /**
   * Name: releaseRunner
   * Purpose: Verify repeated refusal while a paused session holds the slot, then admission of a new
   *   shopper after leaving that session via Back to human.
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
    // Refusing a visitor must not free the slot that the paused visitor still holds.
    await second.getByRole("button", { name: "Back to human" }).click();
    await run.click();
    await expect(status).toHaveText("Runner busy");
    await expect(second.getByText("Recorded demonstration unavailable", { exact: true })).toBeVisible();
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

test("a pause between scheduled bot steps dispatches no input until Resume adds one chair",
  /**
   * Name: pauseFixture
   * Purpose: Pause the runner on its first product frame and observe the page directly for input past both
   *   scheduled delays, then resume and verify one continuation of the same sequence.
   * Inputs:
   *   - page: Playwright Page driven by the runner fixture.
   *
   * Output:
   *   - Promise<void> resolved after the resumed run completes.
   */
  async function pauseFixture({ page }) {
    await page.addInitScript(countPageInputs);
    const session = new Session();
    const { runId } = session;
    const frames: Frame[] = [];
    const acks: Ack[] = [];
    const { promise: pausedOnProduct, fire: pausedNow } = trigger();

    /**
     * Name: recordAck
     * Purpose: Retain each acknowledgment delivered by the session.
     * Inputs:
     *   - ack: Ack for an accepted command.
     *
     * Output:
     *   - None (void)
     */
    function recordAck(ack: Ack) {
      acks.push(ack);
    }

    /**
     * Name: pauseOnProduct
     * Purpose: Record frames and pause synchronously when the first product frame is emitted.
     * Inputs:
     *   - frame: Frame emitted by the runner.
     *
     * Output:
     *   - None (void)
     */
    function pauseOnProduct(frame: Frame) {
      frames.push(frame);
      if (frame.stage !== "product" || acks.length) return;
      session.accept({ runId, version: 1, action: "pause" }, recordAck);
      pausedNow();
    }

    const run = runFixture(page, new AbortController().signal, pauseOnProduct, session);
    await pausedOnProduct;
    expect(acks).toMatchObject([{ runId, version: 1, action: "pause", paused: true, human: false }]);
    const before = await page.evaluate(readPageInputs);
    expect(before.click).toBe(1);
    // Wait past the 1.1 s hover delay and the 0.4 s click delay.
    await page.waitForTimeout(2_000);
    expect(await page.evaluate(readPageInputs)).toEqual(before);
    expect(frames).toHaveLength(3);
    await expect(page.getByRole("status")).toHaveText("Cart (0)");

    expect(session.accept({ runId, version: 2, action: "resume" }, recordAck)).toMatchObject({
      paused: false, human: false, elapsedMs: acks[0].elapsedMs,
    });
    await run;
    expect(frames).toMatchObject([
      { stage: "results", clicks: 0, cart: 0 },
      { stage: "results", clicks: 0, cart: 0 },
      { stage: "product", clicks: 1, cart: 0 },
      { stage: "product", clicks: 1, cart: 0 },
      { stage: "added", clicks: 2, cart: 1 },
    ]);
    const after = await page.evaluate(readPageInputs);
    expect(after.click).toBe(2);
    expect(after.keydown).toBe(0);
    await expect(page.getByRole("status")).toHaveText("Cart (1)");
    expect(acks).toHaveLength(2);
  },
);

test("an unpaused takeover during a bot delay stops the bot and acknowledges each remote click after its frame",
  /**
   * Name: takeOverFixture
   * Purpose: Take over while the bot waits to hover the cart button, observe the page directly for bot
   *   input, then relay one click to the same document and verify its acknowledgment order and the single
   *   input slot.
   * Inputs:
   *   - page: Playwright Page driven by the runner fixture.
   *
   * Output:
   *   - Promise<void> resolved after disconnection rejects the waiting human loop.
   */
  async function takeOverFixture({ page }) {
    await page.addInitScript(countPageInputs);
    const session = new Session();
    const { runId } = session;
    const log: (Frame | Ack)[] = [];
    const { promise: onProduct, fire: reachedProduct } = trigger();

    /**
     * Name: recordAck
     * Purpose: Retain each acknowledgment in wire order with the frames.
     * Inputs:
     *   - ack: Ack for an accepted command.
     *
     * Output:
     *   - None (void)
     */
    function recordAck(ack: Ack) {
      log.push(ack);
    }

    /**
     * Name: recordFrame
     * Purpose: Record frames and signal when the first product frame is emitted.
     * Inputs:
     *   - frame: Frame emitted by the runner.
     *
     * Output:
     *   - None (void)
     */
    function recordFrame(frame: Frame) {
      log.push(frame);
      if (frame.stage === "product") reachedProduct();
    }

    const disconnect = new AbortController();
    const run = runFixture(page, disconnect.signal, recordFrame, session);
    await onProduct;
    const before = await page.evaluate(readPageInputs);
    // Land inside the 1.1 s delay that precedes the bot's hover, so the takeover interrupts a scheduled step.
    await page.waitForTimeout(300);
    expect(log).toHaveLength(3);
    const takeover = { runId, version: 1, action: "takeover" };
    expect(session.accept(takeover, recordAck)).toMatchObject({ ...takeover, paused: false, human: true });
    // The bot's hover and cart click were both due within 1.5 s of the product frame.
    await page.waitForTimeout(2_000);
    expect(await page.evaluate(readPageInputs)).toEqual(before);
    expect(log).toHaveLength(4);
    await expect(page.getByRole("status")).toHaveText("Cart (0)");

    const button = await page.getByRole("button", { name: "Add to cart" }).boundingBox();
    if (!button) throw new Error("Missing cart button");
    const click = {
      runId, version: 2, action: "click",
      x: Math.round(button.x + button.width / 2), y: Math.round(button.y + button.height / 2),
    };
    expect(session.accept(click, recordAck)).toMatchObject({ ...click, paused: false, human: true });
    // The input slot stays occupied, and versions unconsumed, until the click's frame is published.
    const pause = { runId, version: 3, action: "pause" };
    expect(session.accept(pause, recordAck)).toBeUndefined();
    await expect.poll(() => log.length).toBe(6);
    expect(log.slice(4)).toMatchObject([
      { stage: "added", clicks: 2, cart: 1, focus: "BUTTON", cursor: { x: click.x, y: click.y } },
      { ...click, paused: false, human: true },
    ]);
    // Moving to the target is part of the relayed click; only that one click and no keys reach the page.
    expect(await page.evaluate(readPageInputs)).toMatchObject({ click: before.click + 1, keydown: before.keydown });
    expect(session.accept(pause, recordAck)).toMatchObject({ ...pause, paused: true, human: true });

    disconnect.abort();
    await expect(run).rejects.toMatchObject({ name: "AbortError" });
    await expect(page.getByRole("status")).toHaveText("Cart (1)");
  },
);
