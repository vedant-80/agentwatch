import { useEffect, useRef, useState, type MouseEvent } from "react";
import { runnerPort } from "../../../local-servers";
import type { Ack } from "../../runner/src/control";
import { viewport, type Frame } from "../../runner/src/frame";

const stages = { results: "Browsing results", product: "Inspecting chair", added: "Added to cart" };
const progress = { pause: "Pausing…", resume: "Resuming…", takeover: "Taking over…", click: "Clicking…" };

type Request = { action: "pause" | "resume" | "takeover" } | { action: "click"; x: number; y: number };

/**
 * Name: BotView
 * Purpose: Display the remote browser and allow clicks only after an acknowledged takeover.
 * Inputs:
 *   - back: Callback that returns the shell to a fresh human session.
 * Output:
 *   - React element containing the latest browser image and session controls.
 */
export function BotView({ back }: { back: () => void }) {
  const send = useRef<((request: Request) => void) | null>(null);
  const [frame, setFrame] = useState<Frame>();
  const [ack, setAck] = useState<Ack>();
  const [pending, setPending] = useState<Request["action"]>();
  const [ended, setEnded] = useState(false);
  const [failure, setFailure] = useState<string>();
  const [lag, setLag] = useState(0);
  const status = failure ?? (pending ? progress[pending] : ack?.paused ? "Paused"
    : frame ? stages[frame.stage] : "Starting browser…");
  const canClick = ack?.human && !ack.paused && !pending && !ended;

  /**
   * Name: connect
   * Purpose: Bind the command sequence, Escape shortcut and streamed snapshots to one connection.
   * Inputs:
   *   - None
   * Output:
   *   - Cleanup callback that disconnects the browser on unmount.
   */
  function connect() {
    const socket = new WebSocket(`ws://127.0.0.1:${runnerPort}/bot`);
    let runId: string | undefined;
    let version = 0;
    let awaiting: Request["action"] | undefined;
    let paused = false;
    let human = false;

    /**
     * Name: requestControl
     * Purpose: Send one allowed command and block further commands until its acknowledgment.
     * Inputs:
     *   - request: Request describing a control action or a click in remote CSS pixels.
     * Output:
     *   - None (void)
     */
    function requestControl(request: Request) {
      if (!runId || awaiting || socket.readyState !== WebSocket.OPEN) return;
      const { action } = request;
      if (action === "pause" && paused || action === "resume" && !paused) return;
      if (action === "takeover" && human || action === "click" && (!human || paused)) return;
      awaiting = action;
      setPending(action);
      socket.send(JSON.stringify({ runId, version: ++version, ...request }));
    }

    /**
     * Name: escape
     * Purpose: Request pause on Escape without resuming on a repeated press.
     * Inputs:
     *   - event: KeyboardEvent received in the shell.
     * Output:
     *   - None (void)
     */
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.repeat) requestControl({ action: "pause" });
    }

    /**
     * Name: receive
     * Purpose: Accept frames for the first run and apply only the outstanding command's acknowledgment.
     * Inputs:
     *   - event: MessageEvent containing a JSON frame or acknowledgment from the local runner.
     * Output:
     *   - None (void)
     */
    function receive(event: MessageEvent<string>) {
      const message: (Frame & { runId: string }) | Ack = JSON.parse(event.data);
      if ("image" in message) {
        runId ??= message.runId;
        if (message.runId === runId) setFrame(message);
        return;
      }
      if (!awaiting || message.runId !== runId || message.version !== version || message.action !== awaiting) return;
      awaiting = undefined;
      paused = message.paused;
      human = message.human;
      setAck(message);
      setPending(undefined);
    }

    /**
     * Name: closed
     * Purpose: Retire live controls and preserve the last image or explain the failure.
     * Inputs:
     *   - event: CloseEvent containing the runner close code.
     * Output:
     *   - None (void)
     */
    function closed(event: CloseEvent) {
      setEnded(true);
      setPending(undefined);
      if (event.code === 1013) setFailure("Runner busy");
      else if (event.code !== 1000) setFailure("Runner unavailable");
    }
    send.current = requestControl;
    window.addEventListener("keydown", escape);
    socket.onmessage = receive;
    socket.onclose = closed;

    /**
     * Name: disconnect
     * Purpose: Detach the view and signal the runner to free its browser.
     * Inputs:
     *   - None
     * Output:
     *   - None (void)
     */
    function disconnect() {
      window.removeEventListener("keydown", escape);
      send.current = null;
      socket.onmessage = null;
      socket.onclose = null;
      socket.close();
    }
    return disconnect;
  }
  useEffect(connect, []);

  /**
   * Name: togglePause
   * Purpose: Request the opposite of the last confirmed pause state.
   * Inputs:
   *   - None
   * Output:
   *   - None (void)
   */
  function togglePause() {
    send.current?.({ action: ack?.paused ? "resume" : "pause" });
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
    send.current?.({ action: "takeover" });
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
      send.current?.({ action: "click", x, y });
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
      {failure === "Runner busy" && <p>Recorded demonstration unavailable</p>}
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
