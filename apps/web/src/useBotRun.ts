import { runnerCloseCodes, type Ack, type ControlAction, type ControlRequest, type Frame } from "@agentwatch/contracts";
import { useEffect, useRef, useState } from "react";
import { runnerUrl } from "../../../local-servers";
import { connectRunner, type RunnerConnection } from "./runnerClient";

/** How the runner ended the connection, from the shell's point of view. */
export type RunEnd = "completed" | "busy" | "unavailable";

/** React state for one connection to the local runner. */
export type BotRun = {
  frame?: Frame;
  ack?: Ack;
  pending?: ControlAction;
  end?: RunEnd;
  request: (request: ControlRequest) => void;
};

/**
 * Name: classifyClose
 * Purpose: Map a runner close code to the outcome shown by the shell.
 * Inputs:
 *   - code: Number containing the WebSocket close code.
 *
 * Output:
 *   - A RunEnd: completed for a normal close, busy for capacity refusal, otherwise unavailable.
 */
function classifyClose(code: number): RunEnd {
  if (code === runnerCloseCodes.completed) return "completed";
  if (code === runnerCloseCodes.busy) return "busy";
  return "unavailable";
}

/**
 * Name: useBotRun
 * Purpose: Connect to the runner for the lifetime of the calling component and expose its latest
 *   frame, last confirmed acknowledgment, outstanding command and closure.
 * Inputs:
 *   - None
 *
 * Output:
 *   - A BotRun with the current state and a request function that is safe to call at any time.
 */
export function useBotRun(): BotRun {
  const connection = useRef<RunnerConnection | null>(null);
  const [frame, setFrame] = useState<Frame>();
  const [ack, setAck] = useState<Ack>();
  const [pending, setPending] = useState<ControlAction>();
  const [end, setEnd] = useState<RunEnd>();

  /**
   * Name: connect
   * Purpose: Open one runner connection and route its events into component state.
   * Inputs:
   *   - None
   *
   * Output:
   *   - Cleanup callback that disconnects the browser on unmount.
   */
  function connect() {
    /**
     * Name: confirm
     * Purpose: Record the acknowledged state and release the controls.
     * Inputs:
     *   - confirmed: Ack matching the outstanding command.
     *
     * Output:
     *   - None (void)
     */
    function confirm(confirmed: Ack) {
      setAck(confirmed);
      setPending(undefined);
    }

    /**
     * Name: closed
     * Purpose: Retire live controls and record how the run ended.
     * Inputs:
     *   - code: Number containing the runner close code.
     *
     * Output:
     *   - None (void)
     */
    function closed(code: number) {
      setEnd(classifyClose(code));
      setPending(undefined);
    }

    const current = connectRunner(runnerUrl, { frame: setFrame, pending: setPending, ack: confirm, close: closed });
    connection.current = current;

    /**
     * Name: disconnect
     * Purpose: Detach the view and signal the runner to free its browser.
     * Inputs:
     *   - None
     *
     * Output:
     *   - None (void)
     */
    function disconnect() {
      connection.current = null;
      current.disconnect();
    }
    return disconnect;
  }
  useEffect(connect, []);

  /**
   * Name: request
   * Purpose: Forward a control request to the live connection, if any.
   * Inputs:
   *   - next: ControlRequest describing a control action or a click in remote CSS pixels.
   *
   * Output:
   *   - None (void)
   */
  function request(next: ControlRequest) {
    connection.current?.request(next);
  }

  return { frame, ack, pending, end, request };
}
