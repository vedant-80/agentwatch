import { chromium, type Page } from "playwright";
import { viewport, type Frame } from "@agentwatch/contracts";
import { observe, readState } from "./frame.ts";
import { confine, fixture } from "./sandbox.ts";
import { Session } from "./session.ts";

type Emit = (frame: Frame) => void;

/**
 * Name: runFixture
 * Purpose: Drive the fixed shopping sequence, leaving the page open for its owner to inspect.
 *   After a takeover, relay the visitor's clicks to the same page until the signal aborts.
 *   Finishes the session once an uninterrupted bot run has emitted its final frame.
 * Inputs:
 *   - page: Blank Playwright Page in a fresh context.
 *   - signal: AbortSignal cancelling the sequence.
 *   - emit: Callback receiving each Frame for display.
 *   - session: Session controlling dispatch, defaulting to a fresh local run.
 *
 * Output:
 *   - Promise<void> that resolves when the bot completes its run, or rejects when the signal aborts.
 */
export async function runFixture(page: Page, signal: AbortSignal, emit: Emit, session = new Session()): Promise<void> {
  signal.throwIfAborted();
  page.setDefaultTimeout(5000);
  await page.setViewportSize(viewport);
  await confine(page);
  await page.goto(fixture);
  const view = page.getByRole("button", { name: "View chair", exact: true });
  const add = page.getByRole("button", { name: "Add to cart", exact: true });
  const input = await page.evaluateHandle(observe);

  /**
   * Name: capture
   * Purpose: Publish a fresh JPEG and observed state, retrying if controls changed during capture.
   * Inputs:
   *   - stage: Frame stage identifying the current shopping step.
   *
   * Output:
   *   - Promise<void> that resolves when the current snapshot is emitted.
   */
  async function capture(stage: Frame["stage"]) {
    for (;;) {
      await session.ready(signal);
      const version = session.version;
      const state = await input.evaluate(readState);
      signal.throwIfAborted();
      if (session.version !== version) continue;
      const capturedAt = Date.now();
      const image = await page.screenshot({ type: "jpeg", quality: 75 });
      signal.throwIfAborted();
      if (session.version !== version) continue;
      emit({ ...state, stage, capturedAt, image: image.toString("base64"), rssBytes: process.memoryUsage.rss() });
      return;
    }
  }

  for (const [stage, button] of [["results", view], ["product", add]] as const) {
    await button.waitFor();
    await capture(stage);
    if (session.human) break;
    await session.botDelay(1100, signal);
    if (session.human) break;
    await button.hover();
    await capture(stage);
    await session.botDelay(400, signal);
    if (session.human) break;
    await button.click();
    if (stage === "product") {
      // A takeover during an already dispatched click still needs the resulting view.
      await page.getByRole("status").filter({ hasText: /^Cart \(1\)$/ }).waitFor();
      await capture("added");
    }
  }
  if (!session.human) {
    // The final bot frame has been emitted; no later command may change the finished run.
    session.finish();
    return;
  }
  // Keep the same document, observer and cart across the one-way handoff until disconnection.
  for (;;) {
    const { x, y } = await session.nextClick(signal);
    signal.throwIfAborted();
    await page.mouse.click(x, y);
    await session.ready(signal);
    const { cart } = await input.evaluate(readState);
    await capture(cart ? "added" : await add.isVisible() ? "product" : "results");
    session.completeClick();
  }
}

/**
 * Name: runBot
 * Purpose: Own a fresh browser for one run and release it on completion, failure or disconnect.
 * Inputs:
 *   - signal: AbortSignal fired when the spectator disconnects.
 *   - emit: Callback receiving each observed Frame.
 *   - session: Session controlling dispatch, defaulting to a fresh local run.
 *
 * Output:
 *   - Promise<void> that resolves when the isolated browser is released.
 */
export async function runBot(signal: AbortSignal, emit: Emit, session = new Session()): Promise<void> {
  if (signal.aborted) return;
  const browser = await chromium.launch();
  let closing: Promise<void> | undefined;

  /**
   * Name: disconnect
   * Purpose: Interrupt in-flight operations and retain the cleanup promise until the slot is free.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function disconnect() {
    closing = browser.close();
  }

  signal.addEventListener("abort", disconnect, { once: true });
  try {
    if (signal.aborted) return;
    const page = await browser.newPage({ acceptDownloads: false, serviceWorkers: "block" });
    await runFixture(page, signal, emit, session);
  } catch (error) {
    if (!signal.aborted) throw error;
  } finally {
    signal.removeEventListener("abort", disconnect);
    await (closing ?? browser.close());
  }
}
