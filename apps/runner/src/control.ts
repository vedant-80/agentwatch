import { controlCommandSchema, permits, type Ack } from "@agentwatch/contracts";

/**
 * Name: Control
 * Purpose: Hold the runner-owned command version, operator and active clock for one run.
 * Inputs:
 *   - None
 *
 * Output:
 *   - A state machine that applies validated, strictly sequenced commands.
 */
export class Control {
  readonly #runId: string;
  #version = 0;
  #human = false;
  #activeMs = 0;
  #runningSince: number | undefined = performance.now();

  /**
   * Name: constructor
   * Purpose: Start a run under automated control with its active clock running.
   * Inputs:
   *   - runId: UUID string identifying this run.
   *
   * Output:
   *   - A Control instance awaiting command version one.
   */
  constructor(runId: string) {
    this.#runId = runId;
  }

  /**
   * Name: version
   * Purpose: Identify the last accepted command.
   * Inputs:
   *   - None
   *
   * Output:
   *   - A number starting at zero before any command.
   */
  get version(): number {
    return this.#version;
  }

  /**
   * Name: paused
   * Purpose: Report whether input and the clock are suspended.
   * Inputs:
   *   - None
   *
   * Output:
   *   - A boolean true from pause until resume.
   */
  get paused(): boolean {
    return this.#runningSince === undefined;
  }

  /**
   * Name: human
   * Purpose: Report whether control has transferred to the visitor.
   * Inputs:
   *   - None
   *
   * Output:
   *   - A boolean that stays true after takeover.
   */
  get human(): boolean {
    return this.#human;
  }

  /**
   * Name: elapsedMs
   * Purpose: Measure active time across both operators, excluding pauses.
   * Inputs:
   *   - None
   *
   * Output:
   *   - A number of milliseconds since the run started, frozen during pauses.
   */
  get elapsedMs(): number {
    if (this.#runningSince === undefined) return this.#activeMs;
    return this.#activeMs + (performance.now() - this.#runningSince);
  }

  /**
   * Name: handle
   * Purpose: Apply a valid next command for this run without dispatching browser input.
   * Inputs:
   *   - input: An unknown value decoded from the control channel.
   *
   * Output:
   *   - An Ack with the accepted command and resulting state, or undefined on rejection.
   */
  handle(input: unknown): Ack | undefined {
    const parsed = controlCommandSchema.safeParse(input);
    if (!parsed.success) return;
    const message = parsed.data;
    if (message.runId !== this.#runId || message.version !== this.version + 1) return;
    if (!permits(this, message.action)) return;

    const elapsedMs = this.elapsedMs;
    if (message.action === "pause") {
      this.#activeMs = elapsedMs;
      this.#runningSince = undefined;
    } else if (message.action === "resume") {
      this.#runningSince = performance.now();
    } else if (message.action === "takeover") {
      this.#human = true;
    }
    this.#version = message.version;
    return { ...message, paused: this.paused, human: this.human, elapsedMs };
  }
}
