import { Session } from "./session.ts";
import { chromium, type Page, type Route, type WebSocketRoute } from "playwright";
import { storeOrigin } from "../../../local-servers.ts";
import { viewport, type Frame } from "./frame.ts";

export type { Frame } from "./frame.ts";

const fixture = `${storeOrigin}/?fixture=bot`;

type Emit = (frame: Frame) => void;

/**
 * Name: observe
 * Purpose: Track actual inputs in the fixture document without retaining typed values.
 * Inputs:
 *   - None
 *
 * Output:
 *   - An object with live input counters and the last mouse position in viewport CSS pixels.
 */
function observe() {
  const input = { cursor: null as Frame["cursor"], clicks: 0, moves: 0, keys: 0 };

  /**
   * Name: mouse
   * Purpose: Count mouse events and remember their viewport position.
   * Inputs:
   *   - event: MouseEvent delivered by the fixture document.
   *
   * Output:
   *   - None (void)
   */
  function mouse(event: MouseEvent) {
    input.cursor = { x: event.clientX, y: event.clientY };
    if (event.type === "click") input.clicks++;
    else input.moves++;
  }

  /**
   * Name: key
   * Purpose: Count key presses without accessing their contents.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function key() {
    input.keys++;
  }

  document.addEventListener("mousemove", mouse, true);
  document.addEventListener("click", mouse, true);
  document.addEventListener("keydown", key, true);
  return input;
}

/**
 * Name: readState
 * Purpose: Snapshot the counters, active element and committed cart in the store document.
 * Inputs:
 *   - input: Live counters and cursor returned by observe.
 *
 * Output:
 *   - An object containing input observations, focus tag and cart quantity.
 */
function readState(input: ReturnType<typeof observe>) {
  const cart = document.querySelector('[role="status"]')?.textContent?.match(/^Cart \((\d+)\)$/);
  if (!cart) throw new Error("Missing cart status");
  return { ...input, focus: document.activeElement?.tagName ?? "", cart: Number(cart[1]) };
}

/**
 * Name: fixtureOnly
 * Purpose: Allow the fixed store document and its local assets, refusing redirects.
 * Inputs:
 *   - route: Playwright Route intercepted in the isolated context.
 *
 * Output:
 *   - Promise<void> that resolves when the request is fulfilled or blocked.
 */
async function fixtureOnly(route: Route) {
  const request = route.request();
  const url = request.url();
  const allowed = request.resourceType() === "document"
    ? url === fixture && !request.frame().parentFrame()
    : new URL(url).origin === storeOrigin && ["script", "stylesheet", "image"].includes(request.resourceType());
  if (request.method() !== "GET" || !allowed) return route.abort();
  const response = await route.fetch({ maxRedirects: 0 });
  if (!response.ok()) return route.abort();
  await route.fulfill({ response });
}

/**
 * Name: blockSocket
 * Purpose: Keep the fixture disconnected from WebSocket servers including Vite hot reload.
 * Inputs:
 *   - socket: WebSocketRoute intercepted before connecting.
 *
 * Output:
 *   - Promise<void> that resolves when the unwanted connection closes.
 */
async function blockSocket(socket: WebSocketRoute) {
  await socket.close();
}

/**
 * Name: closePopup
 * Purpose: Close any extra browser window created by the fixture.
 * Inputs:
 *   - popup: Page opened in the run context.
 *
 * Output:
 *   - Promise<void> that resolves when the popup closes.
 */
async function closePopup(popup: Page) {
  await popup.close();
}

/**
 * Name: runFixture
 * Purpose: Drive the fixed shopping sequence, leaving the page open for its owner to inspect.
 * Inputs:
 *   - page: Blank Playwright Page in a fresh context.
 *   - signal: AbortSignal cancelling the sequence.
 *   - session: Session controlling dispatch, defaulting to a fresh local run.
 *   - emit: Callback receiving each Frame for display.
 *
 * Output:
 *   - Promise<void> that resolves when the bot completes its run.
 */
export async function runFixture(page: Page, signal: AbortSignal, emit: Emit, session = new Session()): Promise<void> {
  signal.throwIfAborted();
  page.setDefaultTimeout(5000);
  await page.setViewportSize(viewport);
  page.on("popup", closePopup);
  await page.context().route("**/*", fixtureOnly);
  await page.context().routeWebSocket("**/*", blockSocket);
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
      const version = control.version;
      const state = await input.evaluate(readState);
      signal.throwIfAborted();
      if (control.version !== version) continue;
      const capturedAt = Date.now();
      const image = await page.screenshot({ type: "jpeg", quality: 75 });
      signal.throwIfAborted();
      if (control.version !== version) continue;
      emit({ ...state, stage, capturedAt, image: image.toString("base64"), rssBytes: process.memoryUsage.rss() });
      return;
    }
  }

  const { control } = session;
  for (const [stage, button] of [["results", view], ["product", add]] as const) {
    await button.waitFor();
    await capture(stage);
    if (control.human) break;
    await session.botDelay(1100, signal);
    if (control.human) break;
    await button.hover();
    await capture(stage);
    await session.botDelay(400, signal);
    if (control.human) break;
    await button.click();
    if (stage === "product") {
      // A takeover during an already dispatched click still needs the resulting view.
      await page.getByRole("status").filter({ hasText: /^Cart \(1\)$/ }).waitFor();
      await capture("added");
    }
  }
  // Keep the same document, observer and cart across the one-way handoff.
  while (control.human) {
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
 *   - session: Session controlling dispatch, defaulting to a fresh local run.
 *   - emit: Callback receiving each observed Frame.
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
