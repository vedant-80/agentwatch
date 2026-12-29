import type { Ack } from "./control.ts";
import { Session } from "./session.ts";
import { WebSocket, WebSocketServer } from "ws";
import { runnerPort, webOrigin } from "../../../local-servers.ts";
import { runBot, type Frame } from "./runner.ts";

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
  return info.origin === webOrigin && info.req.headers.host === `127.0.0.1:${runnerPort}`;
};

const server = new WebSocketServer({
  host: "127.0.0.1",
  port: runnerPort,
  path: "/bot",
  maxPayload: 1024,
  verifyClient,
});
let busy = false;

/**
 * Name: runSession
 * Purpose: Own one isolated browser until completion, failure or disconnect.
 * Inputs:
 *   - socket: WebSocket for a single local spectator.
 * Output:
 *   - Promise<void> that resolves when the connection is refused or the browser slot is released.
 */
async function runSession(socket: WebSocket) {
  const controller = new AbortController();
  const session = new Session();

  /**
   * Name: acknowledge
   * Purpose: Confirm the accepted command after the runner can accept another.
   * Inputs:
   *   - ack: Ack containing the run, command version and resulting state.
   * Output:
   *   - None (void)
   */
  function acknowledge(ack: Ack) {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(ack));
  }

  /**
   * Name: command
   * Purpose: Submit a decoded control message for validation and acknowledgment.
   * Inputs:
   *   - raw: WebSocket.RawData containing an untrusted command.
   * Output:
   *   - None (void)
   */
  function command(raw: WebSocket.RawData) {
    let input: unknown;
    try { input = JSON.parse(raw.toString()); } catch { return; }
    session.accept(input, acknowledge);
  }

  /**
   * Name: cancel
   * Purpose: Stop the browser when the spectator disconnects.
   * Inputs:
   *   - None
   * Output:
   *   - None (void)
   */
  function cancel() {
    socket.off("message", command);
    controller.abort();
  }

  /**
   * Name: sendFrame
   * Purpose: Forward each snapshot and stop accepting commands as the final bot frame closes the run.
   * Inputs:
   *   - frame: Frame containing JPEG data and observed input counts.
   * Output:
   *   - None (void)
   */
  function sendFrame(frame: Frame) {
    if (frame.stage === "added" && !session.control.human) socket.off("message", command);
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ ...frame, runId: session.runId }));
  }
  socket.once("close", cancel);
  socket.on("error", cancel);
  if (busy) return socket.close(1013, "Busy");
  busy = true;
  socket.on("message", command);
  try {
    await runBot(controller.signal, sendFrame, session);
    socket.close(1000);
  } catch {
    socket.close(1011, "Fixture failed");
  } finally {
    busy = false;
  }
}
server.on("connection", runSession);
