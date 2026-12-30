import { expect, test, vi } from "vitest";
import { setTimeout as wait } from "node:timers/promises";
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

/**
 * Name: settlesWithin
 * Purpose: Report whether a promise settles before a real-time deadline without consuming its outcome.
 * Inputs:
 *   - promise: Promise<unknown> under observation.
 *   - ms: Number of milliseconds to wait before declaring it pending.
 *
 * Output:
 *   - Promise resolving to "resolved", "rejected" or "pending".
 */
async function settlesWithin(promise: Promise<unknown>, ms: number) {
  /**
   * Name: resolved
   * Purpose: Label a fulfilled observation.
   * Inputs:
   *   - None
   *
   * Output:
   *   - The string "resolved".
   */
  function resolved() {
    return "resolved" as const;
  }
  /**
   * Name: rejected
   * Purpose: Label a rejected observation.
   * Inputs:
   *   - None
   *
   * Output:
   *   - The string "rejected".
   */
  function rejected() {
    return "rejected" as const;
  }
  return Promise.race([promise.then(resolved, rejected), wait(ms, "pending" as const)]);
}

test("only accepted non-click commands are acknowledged, synchronously and once",
  /**
   * Name: verifyAcknowledgeCalls
   * Purpose: Ensure invalid, foreign, stale and disallowed commands never reach the acknowledgment callback.
   * Inputs:
   *   - None
   * Output:
   *   - None (void)
   */
  function verifyAcknowledgeCalls() {
    const session = new Session();
    const { runId } = session;
    const acknowledge = vi.fn();
    for (const input of [
      null, { runId, version: 1, action: "resume" }, { runId, version: 2, action: "pause" },
      { runId: "b5377275-4e01-4b13-88f6-00644cba45b5", version: 1, action: "pause" },
      { runId, version: 1, action: "click", x: 1, y: 1 },
    ]) {
      expect(session.accept(input, acknowledge)).toBeUndefined();
    }
    expect(acknowledge).not.toHaveBeenCalled();
    const pause = { runId, version: 1, action: "pause" };
    const ack = session.accept(pause, acknowledge);
    expect(ack).toMatchObject({ ...pause, paused: true, human: false });
    expect(acknowledge).toHaveBeenCalledExactlyOnceWith(ack);
    expect(session.accept(pause, acknowledge)).toBeUndefined();
    expect(acknowledge).toHaveBeenCalledOnce();
  },
);

test("a pause during the bot delay holds the next input until an explicit resume",
  /**
   * Name: verifyPausedDelay
   * Purpose: Ensure an elapsed delay cannot dispatch input while paused and that takeover does not release a pause.
   * Inputs:
   *   - None
   * Output:
   *   - Promise<void> resolving after the delay is released by resume.
   */
  async function verifyPausedDelay() {
    const session = new Session();
    const { runId } = session;
    const signal = new AbortController().signal;
    const delay = session.botDelay(10, signal);
    session.accept({ runId, version: 1, action: "pause" });
    expect(await settlesWithin(delay, 200)).toBe("pending");
    session.accept({ runId, version: 2, action: "takeover" });
    expect(await settlesWithin(delay, 100)).toBe("pending");
    const ready = session.ready(signal);
    expect(await settlesWithin(ready, 50)).toBe("pending");
    session.accept({ runId, version: 3, action: "resume" });
    expect(await settlesWithin(delay, 100)).toBe("resolved");
    expect(await settlesWithin(ready, 100)).toBe("resolved");
  },
);

test("takeover ends the bot delay early while disconnect rejects it",
  /**
   * Name: verifyDelayExits
   * Purpose: Ensure the bot yields promptly to a human and a disconnected bot cannot continue after its delay.
   * Inputs:
   *   - None
   * Output:
   *   - Promise<void> resolving after both delays settle.
   */
  async function verifyDelayExits() {
    const session = new Session();
    const signal = new AbortController().signal;
    const delay = session.botDelay(60_000, signal);
    expect(await settlesWithin(delay, 50)).toBe("pending");
    session.accept({ runId: session.runId, version: 1, action: "takeover" });
    expect(await settlesWithin(delay, 500)).toBe("resolved");

    const abort = new AbortController();
    const abandoned = new Session().botDelay(60_000, abort.signal);
    abort.abort();
    await expect(abandoned).rejects.toMatchObject({ name: "AbortError" });
  },
);
