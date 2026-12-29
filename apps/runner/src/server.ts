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
 *   - None (void)
 */
async function runSession(socket: WebSocket) {
  const controller = new AbortController();

  /**
   * Name: cancel
   * Purpose: Stop the browser when the spectator disconnects.
   * Inputs:
   *   - None
   * Output:
   *   - None (void)
   */
  function cancel() {
    controller.abort();
  }

  /**
   * Name: sendFrame
   * Purpose: Forward a snapshot only to its connected spectator.
   * Inputs:
   *   - frame: Frame containing JPEG data and observed input counts.
   * Output:
   *   - None (void)
   */
  function sendFrame(frame: Frame) {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(frame));
  }
  socket.once("close", cancel);
  socket.on("error", cancel);
  if (busy) return socket.close(1013, "Busy");
  busy = true;
  try {
    await runBot(controller.signal, sendFrame);
    socket.close(1000);
  } catch {
    socket.close(1011, "Fixture failed");
  } finally {
    busy = false;
  }
}
server.on("connection", runSession);
