import { messageSchema } from "@agentwatch/contracts";
import { storeOrigin } from "../../../local-servers";

export function readStoreMessage(
  event: Pick<MessageEvent<unknown>, "origin" | "source" | "data">,
  frame: Window | null,
  runId: string,
) {
  if (!frame || event.source !== frame || event.origin !== storeOrigin) return;
  const result = messageSchema.safeParse(event.data);
  if (result.success && result.data.runId === runId) return result.data;
}
