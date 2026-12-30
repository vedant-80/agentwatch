import { expect, test, type Page, type WebSocketRoute } from "@playwright/test";
import type { Frame } from "@agentwatch/contracts";
import { runnerPort } from "../local-servers";


/**
 * Name: startMockRunner
 * Purpose: Replace the runner with a simulated endpoint that records commands and replies only when told,
 *   then start a bot run in the shell and present one initial results frame.
 * Inputs:
 *   - page: Playwright Page displaying the shell.
 *
 * Output:
 *   - Promise resolving to the run identifier, the initial frame, the recorded command list, a
 *     poll-friendly accessor for that list and a function that sends one JSON message to the shell.
 */
async function startMockRunner(page: Page) {
  const runId = "7598346a-85d9-40e1-b836-b1c6c63c828e";
  const image = await page.screenshot({ type: "jpeg", clip: { x: 0, y: 0, width: 100, height: 70 } });
  const frame: Frame & { runId: string } = {
    runId, image: image.toString("base64"), capturedAt: Date.now(), cursor: null,
    clicks: 0, moves: 0, keys: 0, focus: "BODY", cart: 0, stage: "results", rssBytes: 1,
  };
  let runner: WebSocketRoute | undefined;
  const commands: unknown[] = [];

  /**
   * Name: recordCommand
   * Purpose: Keep outgoing messages in wire order without automatically acknowledging them.
   * Inputs:
   *   - raw: String or Buffer sent by the shell.
   *
   * Output:
   *   - None (void)
   */
  function recordCommand(raw: string | Buffer) {
    commands.push(JSON.parse(raw.toString()));
  }

  /**
   * Name: startRunner
   * Purpose: Bind the simulated runner and present an initial viewport to the shell.
   * Inputs:
   *   - socket: Playwright WebSocketRoute for the bot connection.
   *
   * Output:
   *   - None (void)
   */
  function startRunner(socket: WebSocketRoute) {
    runner = socket;
    runner.onMessage(recordCommand);
    runner.send(JSON.stringify(frame));
  }

  /**
   * Name: sent
   * Purpose: Observe the command sequence while waiting for asynchronous socket delivery.
   * Inputs:
   *   - None
   *
   * Output:
   *   - Array of decoded messages from the shell.
   */
  function sent() {
    return commands;
  }

  /**
   * Name: reply
   * Purpose: Send one runner message, such as an acknowledgment or frame, to the shell.
   * Inputs:
   *   - message: Object serialized as JSON on the bot socket.
   *
   * Output:
   *   - None (void)
   */
  function reply(message: object) {
    if (!runner) throw new Error("Shell has not connected to the simulated runner");
    runner.send(JSON.stringify(message));
  }

  await page.routeWebSocket(`ws://127.0.0.1:${runnerPort}/bot`, startRunner);
  await page.goto("/");
  await page.getByRole("button", { name: "Run bot" }).click();
  return { runId, frame, commands, sent, reply };
}

test("controls stay pending until the runner confirms the same run, version and action",
  /**
   * Name: verifyAcknowledgments
   * Purpose: Delay real shell commands and inject mismatched replies while the viewport keeps updating.
   * Inputs:
   *   - page: Playwright Page fixture displaying the shell.
   *
   * Output:
   *   - Promise<void> resolved after verifying command order and confirmed UI transitions.
   */
  async function verifyAcknowledgments({ page }) {
    const { runId, frame, commands, sent, reply } = await startMockRunner(page);
    const status = page.getByRole("status");
    const pause = page.getByRole("button", { name: "Pause" });
    const takeover = page.getByRole("button", { name: "Take over" });
    const first = { runId, version: 1, action: "pause" };
    const second = { runId, version: 2, action: "resume" };
    const third = { runId, version: 3, action: "takeover" };
    const paused = { ...first, human: false, paused: true, elapsedMs: 125 };

    await pause.click();
    await expect.poll(sent).toEqual([first]);
    await expect(status).toHaveText("Pausing…");
    await expect(pause).toBeDisabled();
    await expect(takeover).toBeDisabled();
    await page.keyboard.press("Escape");
    reply(paused);
    await expect(status).toHaveText("Paused");
    await page.getByRole("button", { name: "Resume" }).click();
    await expect.poll(sent).toEqual([first, second]);
    const resumed = { ...paused, ...second, paused: false };
    reply(resumed);
    await expect(status).toHaveText("Browsing results");

    await takeover.click();
    await expect.poll(sent).toEqual([first, second, third]);
    const human = { ...resumed, ...third, human: true, elapsedMs: 200 };
    for (const mismatch of [
      { ...human, runId: "b5377275-4e01-4b13-88f6-00644cba45b5" },
      { ...human, version: 2 }, { ...human, version: 4 }, { ...human, action: "pause" },
    ]) reply(mismatch);

    // The following frame must render before checking that every preceding reply was ignored.
    reply({ ...frame, clicks: 1, stage: "product" });
    await expect(page.getByText("Clicks 1", { exact: true })).toBeVisible();
    await expect(status).toHaveText("Taking over…");
    await expect(page.getByText("Bot mode")).toBeVisible();
    await expect(takeover).toBeDisabled();
    await expect(pause).toBeDisabled();
    // A frame from another run must not replace the view; the acknowledgment after it proves it was handled.
    reply({ ...frame, runId: "b5377275-4e01-4b13-88f6-00644cba45b5", clicks: 9, cart: 1, stage: "added" });
    reply(human);
    await expect(page.getByText("Human takeover")).toBeVisible();
    await expect(status).toHaveText("Inspecting chair");
    await expect(takeover).toHaveCount(0);
    await expect(pause).toBeEnabled();
    await expect(page.getByText("Clicks 1", { exact: true })).toBeVisible();
    await expect(page.getByText("Cart 0", { exact: true })).toBeVisible();
    expect(commands).toEqual([first, second, third]);
  },
);

test("a remote click is sent only after takeover and blocks every command until its own acknowledgment",
  /**
   * Name: verifyClickAcknowledgment
   * Purpose: Ensure spectator and paused clicks send nothing, a human click is scaled to integer remote
   *   pixels and stays pending through mismatched replies and frames, and no Escape pause overtakes it.
   * Inputs:
   *   - page: Playwright Page fixture displaying the shell.
   *
   * Output:
   *   - Promise<void> resolved after verifying the exact command sequence.
   */
  async function verifyClickAcknowledgment({ page }) {
    const { runId, frame, commands, sent, reply } = await startMockRunner(page);
    const status = page.getByRole("status");
    const pause = page.getByRole("button", { name: "Pause" });
    const image = page.getByRole("img", { name: "Bot viewport" });
    await expect(status).toHaveText("Browsing results");
    const bounds = await image.boundingBox();
    if (!bounds) throw new Error("Missing remote image");
    const position = { x: bounds.width / 4, y: bounds.height / 2 };

    // Spectating: a click on the image must not become remote input.
    await image.click({ position });
    const takeover = { runId, version: 1, action: "takeover" };
    await page.getByRole("button", { name: "Take over" }).click();
    await expect.poll(sent).toEqual([takeover]);
    const human = { ...takeover, paused: false, human: true, elapsedMs: 300 };
    reply(human);
    await expect(page.getByText("Human takeover", { exact: true })).toBeVisible();
    await expect(status).toHaveText("Browsing results");

    await image.click({ position });
    await expect.poll(sent).toHaveLength(2);
    const click = commands[1] as { runId: string; version: number; action: string; x: number; y: number };
    expect(click).toEqual({ runId, version: 2, action: "click", x: expect.any(Number), y: expect.any(Number) });
    expect(Number.isInteger(click.x) && Number.isInteger(click.y)).toBe(true);
    expect(Math.abs(click.x - 250)).toBeLessThanOrEqual(1);
    expect(Math.abs(click.y - 350)).toBeLessThanOrEqual(1);
    await expect(status).toHaveText("Clicking…");
    await expect(pause).toBeDisabled();

    // Nothing else may leave the shell while the click is outstanding.
    await image.click({ position });
    await page.keyboard.press("Escape");
    const clicked = { ...click, paused: false, human: true, elapsedMs: 400 };
    for (const mismatch of [
      { ...clicked, runId: "b5377275-4e01-4b13-88f6-00644cba45b5" },
      { ...clicked, version: 1 }, { ...clicked, version: 3 }, { ...clicked, action: "takeover" },
    ]) reply(mismatch);
    reply({ ...frame, clicks: 1, cart: 1, stage: "added" });
    await expect(page.getByText("Clicks 1", { exact: true })).toBeVisible();
    await expect(status).toHaveText("Clicking…");
    await expect(pause).toBeDisabled();
    reply(clicked);
    await expect(status).toHaveText("Added to cart");
    await expect(pause).toBeEnabled();

    const paused = { runId, version: 3, action: "pause" };
    await page.keyboard.press("Escape");
    await expect.poll(sent).toHaveLength(3);
    reply({ ...paused, paused: true, human: true, elapsedMs: 450 });
    await expect(status).toHaveText("Paused");
    // A paused takeover must not forward clicks; the next version must go to Resume.
    await image.click({ position });
    await page.getByRole("button", { name: "Resume" }).click();
    await expect.poll(sent).toHaveLength(4);
    expect(commands).toEqual([takeover, click, paused, { runId, version: 4, action: "resume" }]);
  },
);
