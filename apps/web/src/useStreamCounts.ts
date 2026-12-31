import type { StoreMessage } from "@agentwatch/contracts";
import { useState } from "react";

/** Running totals of accepted messages for one run, with the listener that updates them. */
export type StreamCounts = {
  /** Messages on the browser stream, which carries raw input such as clicks. */
  clicks: number;
  /** cart_updated records on the store stream; other store records such as order_placed are not counted. */
  updates: number;
  count: (message: StoreMessage) => void;
};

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
 * Name: useStreamCounts
 * Purpose: Count accepted clicks and cart updates separately for the lifetime of the calling component.
 * Inputs:
 *   - None
 *
 * Output:
 *   - StreamCounts with both totals and a count listener to feed accepted messages to.
 */
export function useStreamCounts(): StreamCounts {
  const [clicks, setClicks] = useState(0);
  const [updates, setUpdates] = useState(0);

  /**
   * Name: count
   * Purpose: Add one accepted message to the total for its stream or record type.
   * Inputs:
   *   - message: A validated StoreMessage for the current run.
   *
   * Output:
   *   - None (void)
   */
  function count(message: StoreMessage) {
    if (message.stream === "browser") setClicks(increment);
    if (message.type === "cart_updated") setUpdates(increment);
  }
  return { clicks, updates, count };
}
