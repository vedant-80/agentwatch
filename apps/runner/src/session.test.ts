import { expect, test, vi } from "vitest";
import { Session } from "./session.ts";

test("manual input is acknowledged exactly once after its result and frees the next command",
  /**
   * Name: verifyClickOrder
   * Purpose: Exercise back-to-back commands without allowing a pending click to be overwritten.
   * Inputs:
   *   - None
   * Output:
   *   - Promise<void> resolving after the next pause is admitted.
   */
  async function verifyClickOrder() {
    const session = new Session();
    const { runId } = session;
    const signal = new AbortController().signal;
    const acknowledge = vi.fn();
    const pause = { action: "pause", version: 3, runId };
    session.accept({ action: "takeover", version: 1, runId });
    const click = { action: "click", x: 40, y: 16, version: 2, runId };
    const pending = session.nextClick(signal);
    session.accept(click, acknowledge);
    await expect(pending).resolves.toMatchObject(click);
    expect(acknowledge).not.toHaveBeenCalled();
    expect(session.accept(pause)).toBeUndefined();
    session.completeClick();
    session.completeClick();
    expect(acknowledge).toHaveBeenCalledExactlyOnceWith(expect.objectContaining(click));
    expect(session.accept(pause)).toMatchObject({ ...pause, paused: true });
  },
);

test("a disconnect interrupts a pending pause and a human input wait",
  /**
   * Name: verifyDisconnect
   * Purpose: Ensure an abandoned session cannot keep a browser slot waiting indefinitely.
   * Inputs:
   *   - None
   * Output:
   *   - Promise<void> resolving after both suspended commands reject on cancellation.
   */
  async function verifyDisconnect() {
    const session = new Session();
    const { runId } = session;
    session.accept({ runId, action: "takeover", version: 1 });
    const abort = new AbortController();
    const click = session.nextClick(abort.signal);
    session.accept({ runId, action: "pause", version: 2 });
    const ready = session.ready(abort.signal);
    abort.abort();
    await Promise.all([
      expect(click).rejects.toMatchObject({ name: "AbortError" }),
      expect(ready).rejects.toMatchObject({ name: "AbortError" }),
    ]);
  },
);
