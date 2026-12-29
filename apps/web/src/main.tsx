import { BotView } from "./BotView";
import { useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { storeOrigin } from "../../../local-servers";
import { readStoreMessage } from "./bridge";
import "./style.css";

/**
 * Name: createRunId
 * Purpose: Generate an identifier for a new shell run.
 * Inputs:
 *   - None
 *
 * Output:
 *   - A random UUID string shared with the embedded store.
 */
function createRunId() {
  return crypto.randomUUID();
}

/**
 * Name: increment
 * Purpose: Count one more accepted message for a stream.
 * Inputs:
 *   - count: Number of messages previously counted.
 *
 * Output:
 *   - The updated numeric count.
 */
function increment(count: number) {
  return count + 1;
}

/**
 * Name: HumanView
 * Purpose: Embed Chairly and track accepted clicks and cart updates separately for this run.
 * Inputs:
 *   - start: Callback that starts the bot fixture.
 *
 * Output:
 *   - A React element containing the counters, standalone store link and iframe.
 */
function HumanView({ start }: { start: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [runId] = useState(createRunId);
  const [clicks, setClicks] = useState(0);
  const [updates, setUpdates] = useState(0);

  /**
   * Name: subscribeToStore
   * Purpose: Start receiving messages before the embedded store can be painted.
   * Inputs:
   *   - None
   *
   * Output:
   *   - A cleanup function that detaches the message listener.
   */
  function subscribeToStore() {
    /**
     * Name: receive
     * Purpose: Increment the corresponding counter only for a validated store message.
     * Inputs:
     *   - event: MessageEvent carrying an untrusted payload from a window.
     *
     * Output:
     *   - None (void)
     */
    function receive(event: MessageEvent<unknown>) {
      const message = readStoreMessage(event, frame.current?.contentWindow ?? null, runId);
      if (message?.stream === "browser") setClicks(increment);
      if (message?.stream === "store") setUpdates(increment);
    }
    window.addEventListener("message", receive);

    /**
     * Name: unsubscribe
     * Purpose: Detach the listener registered for this run.
     * Inputs:
     *   - None
     *
     * Output:
     *   - None (void)
     */
    function unsubscribe() {
      window.removeEventListener("message", receive);
    }
    return unsubscribe;
  }
  useLayoutEffect(subscribeToStore, [runId]);

  return (
    <>
      <header>
        <strong>AgentWatch</strong>
        <span>Human mode</span>
        <div className="counts">
          <div>Store clicks <b>{clicks}</b></div>
          <div>Cart updates <b>{updates}</b></div>
        </div>
        <button onClick={start}>Run bot</button>
        <a href={storeOrigin} target="_blank" rel="noopener noreferrer">
          Open store ↗
        </a>
      </header>
      <iframe ref={frame} title="Shopping environment" src={`${storeOrigin}/#run=${runId}`} />
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Shell />);

/**
 * Name: Shell
 * Purpose: Mount one shopping environment at a time with fresh state on return.
 * Inputs:
 *   - None
 * Output:
 *   - A React element for human shopping or the read-only bot view.
 */
function Shell() {
  const [bot, setBot] = useState(false);
  /**
   * Name: start
   * Purpose: Replace the human session with a bot demonstration.
   * Inputs:
   *   - None
   * Output:
   *   - None (void)
   */
  function start() { setBot(true); }
  /**
   * Name: back
   * Purpose: End the demonstration and open a fresh human store.
   * Inputs:
   *   - None
   * Output:
   *   - None (void)
   */
  function back() { setBot(false); }
  return bot ? <BotView back={back} /> : <HumanView start={start} />;
}
