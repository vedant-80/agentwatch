import { viewport } from "@agentwatch/contracts";
import { useEffect, useState, type MouseEvent } from "react";
import { useBotRun, type RunEnd } from "./useBotRun";

const stages = { results: "Browsing results", product: "Inspecting chair", added: "Added to cart" };
const progress = { pause: "Pausing…", resume: "Resuming…", takeover: "Taking over…", click: "Clicking…" };
const failures: Partial<Record<RunEnd, string>> = { busy: "Runner busy", unavailable: "Runner unavailable" };

/**
 * Name: BotView
 * Purpose: Display the remote browser and allow clicks only after an acknowledged takeover.
 * Inputs:
 *   - back: Callback that returns the shell to a fresh human session.
 * Output:
 *   - React element containing the latest browser image and session controls.
 */
export function BotView({ back }: { back: () => void }) {
  const { frame, ack, pending, end, request } = useBotRun();
  const [lag, setLag] = useState(0);
  const ended = end !== undefined;
  const failure = end && failures[end];
  const status = failure ?? (pending ? progress[pending] : ack?.paused ? "Paused"
    : frame ? stages[frame.stage] : "Starting browser…");
  const canClick = ack?.human && !ack.paused && !pending && !ended;

  /**
   * Name: bindEscape
   * Purpose: Request pause on Escape for as long as the view is mounted.
   * Inputs:
   *   - None
   * Output:
   *   - Cleanup callback that removes the shortcut.
   */
  function bindEscape() {
    /**
     * Name: escape
     * Purpose: Request pause on Escape without resuming on a repeated press.
     * Inputs:
     *   - event: KeyboardEvent received in the shell.
     * Output:
     *   - None (void)
     */
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.repeat) request({ action: "pause" });
    }

    /**
     * Name: unbindEscape
     * Purpose: Remove the Escape shortcut when the view unmounts.
     * Inputs:
     *   - None
     * Output:
     *   - None (void)
     */
    function unbindEscape() {
      window.removeEventListener("keydown", escape);
    }
    window.addEventListener("keydown", escape);
    return unbindEscape;
  }
  useEffect(bindEscape, []);

  /**
   * Name: togglePause
   * Purpose: Request the opposite of the last confirmed pause state.
   * Inputs:
   *   - None
   * Output:
   *   - None (void)
   */
  function togglePause() {
    request({ action: ack?.paused ? "resume" : "pause" });
  }

  /**
   * Name: takeOver
   * Purpose: Request human control of the same remote page.
   * Inputs:
   *   - None
   * Output:
   *   - None (void)
   */
  function takeOver() {
    request({ action: "takeover" });
  }

  /**
   * Name: click
   * Purpose: Scale a click inside the displayed image to integer remote viewport coordinates.
   * Inputs:
   *   - event: React MouseEvent on the image, in client CSS pixels.
   * Output:
   *   - None (void)
   */
  function click(event: MouseEvent<HTMLImageElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = Math.floor((event.clientX - bounds.left) * viewport.width / bounds.width);
    const y = Math.floor((event.clientY - bounds.top) * viewport.height / bounds.height);
    if (x >= 0 && x < viewport.width && y >= 0 && y < viewport.height) {
      request({ action: "click", x, y });
    }
  }

  /**
   * Name: measure
   * Purpose: Measure local elapsed time from screenshot start to image load in milliseconds.
   * Inputs:
   *   - None
   * Output:
   *   - None (void)
   */
  function measure() {
    if (frame) setLag(Date.now() - frame.capturedAt);
  }

  return <>
    <header>
      <strong>AgentWatch</strong>
      <span>{ack?.human ? "Human takeover" : "Bot mode"}</span>
      <div role="status">{status}</div>
      {frame && <>
        <div>Clicks {frame.clicks}</div>
        <div>Cart {frame.cart}</div>
        <small>{lag} ms · Node RSS {Math.round(frame.rssBytes / 1024 ** 2)} MiB</small>
      </>}
      {frame && !ended && <>
        <button disabled={!!pending} onClick={togglePause}>{ack?.paused ? "Resume" : "Pause"}</button>
        {!ack?.human && <button disabled={!!pending} onClick={takeOver}>Take over</button>}
      </>}
      <button onClick={back}>Back to human</button>
    </header>
    <main className="viewer">
      {end === "busy" && <p>Recorded demonstration unavailable</p>}
      {frame && <div className="screen">
        <img src={`data:image/jpeg;base64,${frame.image}`} onLoad={measure} alt="Bot viewport" draggable={false}
          onClick={canClick ? click : undefined} style={canClick ? { cursor: "pointer", opacity: 1 } : undefined} />
        {frame.cursor && <i data-cursor="" style={{
          left: `${100 * frame.cursor.x / viewport.width}%`,
          top: `${100 * frame.cursor.y / viewport.height}%`,
        }} />}
      </div>}
    </main>
  </>;
}
