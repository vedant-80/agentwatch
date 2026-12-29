import { useEffect, useState } from "react";
import { runnerPort } from "../../../local-servers";
import { viewport, type Frame } from "../../runner/src/frame";

const stages = { results: "Browsing results", product: "Inspecting chair", added: "Added to cart" };

/**
 * Name: BotView
 * Purpose: Show remote shopping frames and measurements without forwarding spectator input.
 * Inputs:
 *   - back: Callback that returns the shell to a fresh human session.
 * Output:
 *   - React element containing the latest browser image and session controls.
 */
export function BotView({ back }: { back: () => void }) {
  const [frame, setFrame] = useState<Frame>();
  const [failure, setFailure] = useState<string>();
  const [lag, setLag] = useState(0);
  const status = failure ?? (frame ? stages[frame.stage] : "Starting browser…");

  /**
   * Name: connect
   * Purpose: Start one local bot and subscribe to the streamed snapshots.
   * Inputs:
   *   - None
   * Output:
   *   - Cleanup callback that disconnects the browser on unmount.
   */
  function connect() {
    const socket = new WebSocket(`ws://127.0.0.1:${runnerPort}/bot`);
    /**
     * Name: receive
     * Purpose: Update the current snapshot and its shopping step.
     * Inputs:
     *   - event: MessageEvent containing a JSON snapshot from the local runner.
     * Output:
     *   - None (void)
     */
    function receive(event: MessageEvent<string>) {
      setFrame(JSON.parse(event.data));
    }
    /**
     * Name: closed
     * Purpose: Explain an interrupted demonstration and preserve the last image.
     * Inputs:
     *   - event: CloseEvent containing the runner close code.
     * Output:
     *   - None (void)
     */
    function closed(event: CloseEvent) {
      if (event.code === 1013) setFailure("Runner busy");
      else if (event.code !== 1000) setFailure("Runner unavailable");
    }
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
      socket.onmessage = null;
      socket.onclose = null;
      socket.close();
    }
    return disconnect;
  }
  useEffect(connect, []);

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
      <span>Bot mode</span>
      <div role="status">{status}</div>
      {frame && <>
        <div>Clicks {frame.clicks}</div>
        <div>Cart {frame.cart}</div>
        <small>{lag} ms · Node RSS {Math.round(frame.rssBytes / 1024 ** 2)} MiB</small>
      </>}
      <button onClick={back}>Back to human</button>
    </header>
    <main className="viewer">
      {frame && <div className="screen">
        <img src={`data:image/jpeg;base64,${frame.image}`} onLoad={measure} alt="Bot viewport" draggable={false} />
        {frame.cursor && <i data-cursor="" style={{
          left: `${100 * frame.cursor.x / viewport.width}%`,
          top: `${100 * frame.cursor.y / viewport.height}%`,
        }} />}
      </div>}
    </main>
  </>;
}
