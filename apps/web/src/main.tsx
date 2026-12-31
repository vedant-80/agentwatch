import { BotView } from "./BotView";
import type { StoreMessage } from "@agentwatch/contracts";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { storeOrigin } from "../../../local-servers";
import { flagshipTask } from "./tasks/flagship";
import { TaskPanel } from "./tasks/TaskPanel";
import { useRunTask } from "./tasks/useRunTask";
import { useStoreStream } from "./useStoreStream";
import { useStreamCounts } from "./useStreamCounts";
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
 * Name: HumanView
 * Purpose: Embed Chairly for one run and route its validated messages to the stream counters and the flagship
 *   task judge.
 * Inputs:
 *   - start: Callback that starts the bot fixture.
 *
 * Output:
 *   - A React element containing the counters, task result, standalone store link and iframe.
 */
function HumanView({ start }: { start: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [runId] = useState(createRunId);
  const counts = useStreamCounts();
  const task = useRunTask(flagshipTask);

  /**
   * Name: route
   * Purpose: Give each accepted store message to every consumer of this run.
   * Inputs:
   *   - message: A validated StoreMessage for this run.
   *
   * Output:
   *   - None (void)
   */
  function route(message: StoreMessage) {
    counts.count(message);
    task.judge(message);
  }
  useStoreStream(frame, runId, route);

  return (
    <>
      <header>
        <strong>AgentWatch</strong>
        <span>Human mode</span>
        <div className="counts">
          <div>Store clicks <b>{counts.clicks}</b></div>
          <div>Cart updates <b>{counts.updates}</b></div>
        </div>
        <button onClick={start}>Run bot</button>
        <a href={storeOrigin} target="_blank" rel="noopener noreferrer">
          Open store ↗
        </a>
        <TaskPanel task={flagshipTask} outcome={task.outcome} />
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
