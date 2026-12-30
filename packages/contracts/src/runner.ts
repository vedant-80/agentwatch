import { z } from "zod";

/** Remote browser viewport in CSS pixels shared by the runner, its clicks and the shell's scaling. */
export const viewport = { width: 1000, height: 700 } as const;

/** WebSocket close codes the runner uses to end a connection and the shell uses to explain it. */
export const runnerCloseCodes = { completed: 1000, failed: 1011, busy: 1013 } as const;

const envelope = { runId: z.uuid(), version: z.int().positive() };

/** A shell command: run-scoped, strictly sequenced, and for clicks bounded to integer viewport pixels. */
export const controlCommandSchema = z.discriminatedUnion("action", [
  z.strictObject({ ...envelope, action: z.enum(["pause", "resume", "takeover"]) }),
  z.strictObject({
    ...envelope,
    action: z.literal("click"),
    x: z.int().min(0).max(viewport.width - 1),
    y: z.int().min(0).max(viewport.height - 1),
  }),
]);

export type ControlCommand = z.infer<typeof controlCommandSchema>;
export type ControlAction = ControlCommand["action"];

/** A command without its envelope, as the shell composes it before sequencing. */
export type ControlRequest = Unsequenced<ControlCommand>;
type Unsequenced<C> = C extends unknown ? Omit<C, "runId" | "version"> : never;

/** Operator state that decides which commands the runner may accept. */
export type ControlState = { paused: boolean; human: boolean };

const ackState = { paused: z.boolean(), human: z.boolean(), elapsedMs: z.number().nonnegative() };

/** The runner's confirmation of an accepted command and the state that resulted from it. */
export const ackSchema = z.discriminatedUnion("action", [
  controlCommandSchema.options[0].extend(ackState),
  controlCommandSchema.options[1].extend(ackState),
]);

export type Ack = z.infer<typeof ackSchema>;

/** One observed snapshot of the fixture document, before the runner tags it with its run. */
export const frameSchema = z.strictObject({
  image: z.string(),
  capturedAt: z.number(),
  cursor: z.strictObject({ x: z.number(), y: z.number() }).nullable(),
  clicks: z.int().nonnegative(),
  moves: z.int().nonnegative(),
  keys: z.int().nonnegative(),
  focus: z.string(),
  cart: z.int().nonnegative(),
  stage: z.enum(["results", "product", "added"]),
  rssBytes: z.number().nonnegative(),
});

export type Frame = z.infer<typeof frameSchema>;

/** A snapshot as sent on the wire, identifying the run that produced it. */
export const frameMessageSchema = frameSchema.extend({ runId: z.uuid() });

export type FrameMessage = z.infer<typeof frameMessageSchema>;

/** Every message the runner may send to the shell. */
export const runnerMessageSchema = z.union([frameMessageSchema, ackSchema]);

export type RunnerMessage = z.infer<typeof runnerMessageSchema>;

/**
 * Name: permits
 * Purpose: Decide whether an action is a valid transition from the current operator state.
 *   Pause and resume toggle, takeover is one-way, and only an unpaused human may click.
 * Inputs:
 *   - state: ControlState with the current pause flag and operator.
 *   - action: ControlAction requested next.
 *
 * Output:
 *   - A boolean true when the action changes state or dispatches input legitimately.
 */
export function permits(state: ControlState, action: ControlAction): boolean {
  switch (action) {
    case "pause": return !state.paused;
    case "resume": return state.paused;
    case "takeover": return !state.human;
    case "click": return state.human && !state.paused;
  }
}

/**
 * Name: isFrameMessage
 * Purpose: Distinguish a snapshot from an acknowledgment in a validated runner message.
 * Inputs:
 *   - message: RunnerMessage already validated by runnerMessageSchema.
 *
 * Output:
 *   - A boolean type guard, true for a FrameMessage.
 */
export function isFrameMessage(message: RunnerMessage): message is FrameMessage {
  return "image" in message;
}
