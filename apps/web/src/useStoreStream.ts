import type { StoreMessage } from "@agentwatch/contracts";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { readStoreMessage } from "./bridge";

/** A consumer of validated messages from the embedded site, such as a counter, task judge or recorder. */
export type StoreListener = (message: StoreMessage) => void;

/**
 * Name: useStoreStream
 * Purpose: Deliver every validated message from the embedded site's window to one listener for the lifetime of
 *   the calling component. Messages from other windows, other origins, other runs or with an invalid shape are
 *   dropped. The window listener is attached before the frame can be painted, and the latest listener is always
 *   called without re-subscribing when it changes between renders.
 * Inputs:
 *   - frame: Ref to the iframe that embeds the site; only its content window is trusted as a sender.
 *   - runId: UUID string of the current shell run, also given to the site in its URL.
 *   - listener: StoreListener called once per accepted message.
 *
 * Output:
 *   - None (void)
 */
export function useStoreStream(frame: RefObject<HTMLIFrameElement | null>, runId: string, listener: StoreListener) {
  const latest = useRef(listener);

  /**
   * Name: keepLatestListener
   * Purpose: Point the subscription at the listener from the most recent render.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function keepLatestListener() {
    latest.current = listener;
  }
  useLayoutEffect(keepLatestListener);

  /**
   * Name: subscribeToStore
   * Purpose: Start receiving messages before the embedded site can be painted.
   * Inputs:
   *   - None
   *
   * Output:
   *   - A cleanup function that detaches the message listener.
   */
  function subscribeToStore() {
    /**
     * Name: receive
     * Purpose: Validate one window message and pass it on if it belongs to this frame and run.
     * Inputs:
     *   - event: MessageEvent carrying an untrusted payload from a window.
     *
     * Output:
     *   - None (void)
     */
    function receive(event: MessageEvent<unknown>) {
      const message = readStoreMessage(event, frame.current?.contentWindow ?? null, runId);
      if (message) latest.current(message);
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
  useLayoutEffect(subscribeToStore, [frame, runId]);
}
