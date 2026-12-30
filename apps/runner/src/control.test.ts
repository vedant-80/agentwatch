import { expect, test, vi } from "vitest";
import { Control } from "./control.ts";

const runId = "7598346a-85d9-40e1-b836-b1c6c63c828e";

test("only the next valid command for this run changes state",
  /**
   * Name: checkSequence
   * Purpose: Reject invalid envelopes, replays and skipped versions without consuming a version.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function checkSequence() {
    const control = new Control(runId);
    const pause = { runId, version: 1, action: "pause" };
    for (const input of [
      null, [], "pause", {}, { ...pause, runId: "b5377275-4e01-4b13-88f6-00644cba45b5" },
      { ...pause, version: "1" }, { ...pause, version: 0 }, { ...pause, version: 1.5 },
      { ...pause, version: 2 }, { ...pause, x: 0 }, { ...pause, y: 0 },
      { ...pause, human: true }, { ...pause, action: "resume" }, { ...pause, action: "stop" },
    ]) {
      expect(control.handle(input)).toBeUndefined();
    }
    expect(control.version).toBe(0);
    expect(control.paused).toBe(false);
    expect(control.human).toBe(false);
    expect(control.handle(pause)).toBeDefined();
    expect(control.handle({ ...pause, action: "resume" })).toBeUndefined();
    expect(control.handle({ ...pause, version: 2 })).toBeUndefined();
    expect(control.paused).toBe(true);
    expect(control.handle({ runId, version: 2, action: "resume" })).toBeDefined();
    expect(control.handle(pause)).toBeUndefined();
    expect(control.version).toBe(2);
    expect(control.paused).toBe(false);
  },
);

test("paused takeover preserves active time until explicit resume across multiple pauses",
  /**
   * Name: checkClock
   * Purpose: Verify exact acknowledgment boundaries and fractional active time using a controlled clock.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function checkClock() {
    const clock = vi.spyOn(performance, "now").mockReturnValue(10);
    try {
      const control = new Control(runId);
      clock.mockReturnValue(35.25);
      const pause = { runId, version: 1, action: "pause" };
      expect(control.handle(pause)).toStrictEqual({ ...pause, paused: true, human: false, elapsedMs: 25.25 });
      clock.mockReturnValue(100);
      const takeover = { runId, version: 2, action: "takeover" };
      expect(control.handle(takeover)).toStrictEqual({ ...takeover, paused: true, human: true, elapsedMs: 25.25 });
      expect(control.handle({ runId, version: 3, action: "click", x: 1, y: 1 })).toBeUndefined();
      clock.mockReturnValue(400);
      expect(control.elapsedMs).toBe(25.25);
      const resume = { runId, version: 3, action: "resume" };
      expect(control.handle(resume)).toStrictEqual({ ...resume, paused: false, human: true, elapsedMs: 25.25 });
      clock.mockReturnValue(420);
      expect(control.handle({ ...pause, version: 4 })?.elapsedMs).toBe(45.25);
      clock.mockReturnValue(530);
      expect(control.handle({ ...resume, version: 5 })?.elapsedMs).toBe(45.25);
      clock.mockReturnValue(540);
      expect(control.elapsedMs).toBe(55.25);
    } finally {
      clock.mockRestore();
    }
  },
);

test("only a human can click and only at integer coordinates inside the viewport",
  /**
   * Name: checkClicks
   * Purpose: Verify one-way takeover, strict click validation and acceptance of opposite viewport corners.
   * Inputs:
   *   - None
   *
   * Output:
   *   - None (void)
   */
  function checkClicks() {
    const control = new Control(runId);
    const click = { runId, version: 2, action: "click" };
    expect(control.handle({ ...click, version: 1, x: 0, y: 0 })).toBeUndefined();
    expect(control.handle({ runId, version: 1, action: "takeover" })).toMatchObject({ human: true, paused: false });
    expect(control.handle({ runId, version: 2, action: "takeover" })).toBeUndefined();
    for (const point of [
      {}, { x: 1 }, { y: 1 }, { x: "1", y: 1 }, { x: 1, y: 1, button: "right" },
      { x: -1, y: 0 }, { x: 0, y: -1 }, { x: 1000, y: 0 }, { x: 0, y: 700 },
      { x: 0.5, y: 1 }, { x: 1, y: 0.5 },
    ]) {
      expect(control.handle({ ...click, ...point })).toBeUndefined();
    }
    for (const input of [{ ...click, x: 0, y: 0 }, { ...click, version: 3, x: 999, y: 699 }]) {
      expect(control.handle(input)).toStrictEqual({ ...input, paused: false, human: true, elapsedMs: expect.any(Number) });
      expect(control.handle(input)).toBeUndefined();
    }
  },
);
