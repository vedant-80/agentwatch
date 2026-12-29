import { expect, test, type WebSocketRoute } from "@playwright/test";
import type { Frame } from "../apps/runner/src/frame";
import { runnerPort } from "../local-servers";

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
    const runId = "7598346a-85d9-40e1-b836-b1c6c63c828e";
    const image = await page.screenshot({ type: "jpeg", clip: { x: 0, y: 0, width: 100, height: 70 } });
    const frame: Frame & { runId: string } = {
      runId, image: image.toString("base64"), capturedAt: Date.now(), cursor: null,
      clicks: 0, moves: 0, keys: 0, focus: "BODY", cart: 0, stage: "results", rssBytes: 1,
    };
    let runner: WebSocketRoute;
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

    await page.routeWebSocket(`ws://127.0.0.1:${runnerPort}/bot`, startRunner);
    await page.goto("/");
    await page.getByRole("button", { name: "Run bot" }).click();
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
    runner!.send(JSON.stringify(paused));
    await expect(status).toHaveText("Paused");
    await page.getByRole("button", { name: "Resume" }).click();
    await expect.poll(sent).toEqual([first, second]);
    const resumed = { ...paused, ...second, paused: false };
    runner!.send(JSON.stringify(resumed));
    await expect(status).toHaveText("Browsing results");

    await takeover.click();
    await expect.poll(sent).toEqual([first, second, third]);
    const human = { ...resumed, ...third, human: true, elapsedMs: 200 };
    for (const reply of [
      { ...human, runId: "b5377275-4e01-4b13-88f6-00644cba45b5" },
      { ...human, version: 2 }, { ...human, version: 4 }, { ...human, action: "pause" },
    ]) runner!.send(JSON.stringify(reply));

    // The following frame must render before checking that every preceding reply was ignored.
    runner!.send(JSON.stringify({ ...frame, clicks: 1, stage: "product" }));
    await expect(page.getByText("Clicks 1", { exact: true })).toBeVisible();
    await expect(status).toHaveText("Taking over…");
    await expect(page.getByText("Bot mode")).toBeVisible();
    await expect(takeover).toBeDisabled();
    await expect(pause).toBeDisabled();
    runner!.send(JSON.stringify(human));
    await expect(page.getByText("Human takeover")).toBeVisible();
    await expect(status).toHaveText("Inspecting chair");
    await expect(takeover).toHaveCount(0);
    await expect(pause).toBeEnabled();
    expect(commands).toEqual([first, second, third]);
  },
);
