import { messageSchema } from "@agentwatch/contracts";
import { storeOrigin } from "../../../local-servers";

/**
 * Name: readStoreMessage
 * Purpose: Validate the sender, message schema and run before accepting an iframe event.
 * Inputs:
 *   - event: MessageEvent fields containing the sender origin, source and untrusted data.
 *   - frame: Window of the embedded store, or null while unavailable.
 *   - runId: UUID string identifying the current shell run.
 *
 * Output:
 *   - A validated StoreMessage, or undefined if any check fails.
 */
export function readStoreMessage(
  event: Pick<MessageEvent<unknown>, "origin" | "source" | "data">,
  frame: Window | null,
  runId: string,
) {
  if (!frame || event.source !== frame || event.origin !== storeOrigin) return;
  const result = messageSchema.safeParse(event.data);
  if (result.success && result.data.runId === runId) return result.data;
}
