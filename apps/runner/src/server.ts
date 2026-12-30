import { runnerCloseCodes, type Ack, type Frame, type RunnerMessage } from "@agentwatch/contracts";
import { WebSocket, WebSocketServer } from "ws";
import { runnerUrl, webOrigin } from "../../../local-servers.ts";
import { runBot } from "./runner.ts";
import { Session } from "./session.ts";

const endpoint = new URL(runnerUrl);

/**
 * Name: verifyClient
 * Purpose: Restrict connections to the local shell.
 * Inputs:
 *   - info: WebSocket upgrade metadata with browser origin and request headers.
 *
 * Output:
 *   - Boolean allowing only the expected origin and host.
 */
const verifyClient: WebSocket.VerifyClientCallbackSync = (info) => {
  return info.origin === webOrigin && info.req.headers.host === endpoint.host;
};

/**
 * Name: send
 * Purpose: Encode one runner message for a spectator that is still connected.
 * Inputs:
 *   - socket: WebSocket for the spectator.
 *   - message: RunnerMessage, either a tagged frame or an acknowledgment.
 *
 * Output:
 *   - None (void); the message is dropped if the socket is no longer open.
 */
function send(socket: WebSocket, message: RunnerMessage) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

/**
 * Name: decode
 * Purpose: Parse an untrusted text message without validating its shape.
 * Inputs:
 *   - raw: WebSocket.RawData received from the spectator.
 *
 * Output:
 *   - The decoded JSON value, or undefined when the text is not JSON.
 */
function decode(raw: WebSocket.RawData): unknown {
  try { return JSON.parse(raw.toString()); } catch { return undefined; }
}

let busy = false;

/**
 * Name: serveSpectator
 * Purpose: Bridge one spectator socket to a Session and its isolated browser until completion,
 *   failure or disconnect. Refuse the connection while the single browser slot is taken.
 * Inputs:
 *   - socket: WebSocket for a single local spectator.
 *
 * Output:
 *   - Promise<void> that resolves when the connection is refused or the browser slot is released.
 */
async function serveSpectator(socket: WebSocket) {
  const controller = new AbortController();
  const session = new Session();

  /**
   * Name: acknowledge
   * Purpose: Confirm the accepted command after the runner can accept another.
   * Inputs:
   *   - ack: Ack containing the run, command version and resulting state.
   *
   * Output:
   *   - None (void)
   */
  function acknowledge(ack: Ack) {
    send(socket, ack);
  }

  /**
   * Name: command
   * Purpose: Submit a decoded control message to the session for validation and acknowledgment.
   * Inputs:
   *   - raw: WebSocket.RawData containing an untrusted command.
   *
   * Output:
   *   - None (void)
   */
  function command(raw: WebSocket.RawData) {
    const input = decode(raw);
    if (input !== undefined) session.accept(input, acknowledge);
  }

  /**
   * Name: cancel
   * Purpose: Stop the browser when the spectator disconnects.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function cancel() {
    socket.off("message", command);
    controller.abort();
  }

  /**
   * Name: sendFrame
   * Purpose: Tag each snapshot with its run and forward it to the spectator.
   * Inputs:
   *   - frame: Frame containing JPEG data and observed input counts.
   *
   * Output:
   *   - None (void)
   */
  function sendFrame(frame: Frame) {
    send(socket, { ...frame, runId: session.runId });
  }

  socket.once("close", cancel);
  socket.on("error", cancel);
  if (busy) return socket.close(runnerCloseCodes.busy, "Busy");
  busy = true;
  socket.on("message", command);
  try {
    await runBot(controller.signal, sendFrame, session);
    socket.close(runnerCloseCodes.completed);
  } catch {
    socket.close(runnerCloseCodes.failed, "Fixture failed");
  } finally {
    busy = false;
  }
}

const server = new WebSocketServer({
  host: endpoint.hostname,
  port: Number(endpoint.port),
  path: endpoint.pathname,
  maxPayload: 1024,
  verifyClient,
});
server.on("connection", serveSpectator);
