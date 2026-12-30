import {
  isFrameMessage,
  permits,
  runnerMessageSchema,
  type Ack,
  type ControlAction,
  type ControlRequest,
  type ControlState,
  type FrameMessage,
  type RunnerMessage,
} from "@agentwatch/contracts";

/** Callbacks through which the client reports protocol progress to its owner. */
export type RunnerHandlers = {
  /** A snapshot from the first run seen on this connection. */
  frame: (frame: FrameMessage) => void;
  /** A command was sent and no other command may be sent until it is acknowledged. */
  pending: (action: ControlAction) => void;
  /** The outstanding command was confirmed with the resulting state. */
  ack: (ack: Ack) => void;
  /** The runner closed the connection with this WebSocket close code. */
  close: (code: number) => void;
};

/** Operations available to the owner of a runner connection. */
export type RunnerConnection = {
  request: (request: ControlRequest) => void;
  disconnect: () => void;
};

/**
 * Name: parseRunnerMessage
 * Purpose: Decode and validate one message from the runner.
 * Inputs:
 *   - data: Untrusted text received on the runner socket.
 *
 * Output:
 *   - A validated RunnerMessage, or undefined when the text is not a known message.
 */
function parseRunnerMessage(data: unknown): RunnerMessage | undefined {
  if (typeof data !== "string") return;
  let decoded: unknown;
  try { decoded = JSON.parse(data); } catch { return; }
  const result = runnerMessageSchema.safeParse(decoded);
  if (result.success) return result.data;
}

/**
 * Name: connectRunner
 * Purpose: Open the runner socket and keep the command sequence for its run. Allow one outstanding
 *   command at a time and change the confirmed state only on the acknowledgment that matches its
 *   run, version and action.
 * Inputs:
 *   - url: WebSocket URL of the local runner.
 *   - handlers: RunnerHandlers receiving frames, pending commands, acknowledgments and closure.
 *
 * Output:
 *   - A RunnerConnection for sending control requests and detaching from the runner.
 */
export function connectRunner(url: string, handlers: RunnerHandlers): RunnerConnection {
  const socket = new WebSocket(url);
  const confirmed: ControlState = { paused: false, human: false };
  let runId: string | undefined;
  let version = 0;
  let awaiting: ControlAction | undefined;

  /**
   * Name: request
   * Purpose: Send one command allowed by the confirmed state and block further commands until its
   *   acknowledgment. Ignore requests before the first frame, while waiting or after closure.
   * Inputs:
   *   - request: ControlRequest describing a control action or a click in remote CSS pixels.
   *
   * Output:
   *   - None (void)
   */
  function request(request: ControlRequest) {
    if (!runId || awaiting || socket.readyState !== WebSocket.OPEN) return;
    if (!permits(confirmed, request.action)) return;
    awaiting = request.action;
    handlers.pending(request.action);
    socket.send(JSON.stringify({ runId, version: ++version, ...request }));
  }

  /**
   * Name: receive
   * Purpose: Accept frames for the first run and apply only the outstanding command's acknowledgment.
   * Inputs:
   *   - event: MessageEvent containing a frame or acknowledgment from the local runner.
   *
   * Output:
   *   - None (void)
   */
  function receive(event: MessageEvent<unknown>) {
    const message = parseRunnerMessage(event.data);
    if (!message) return;
    if (isFrameMessage(message)) {
      runId ??= message.runId;
      if (message.runId === runId) handlers.frame(message);
      return;
    }
    if (!awaiting || message.runId !== runId || message.version !== version || message.action !== awaiting) return;
    awaiting = undefined;
    confirmed.paused = message.paused;
    confirmed.human = message.human;
    handlers.ack(message);
  }

  /**
   * Name: closed
   * Purpose: Report the runner's close code to the owner.
   * Inputs:
   *   - event: CloseEvent containing the runner close code.
   *
   * Output:
   *   - None (void)
   */
  function closed(event: CloseEvent) {
    handlers.close(event.code);
  }

  /**
   * Name: disconnect
   * Purpose: Stop reporting to the owner and close the socket so the runner frees its browser.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function disconnect() {
    socket.onmessage = null;
    socket.onclose = null;
    socket.close();
  }

  socket.onmessage = receive;
  socket.onclose = closed;
  return { request, disconnect };
}
