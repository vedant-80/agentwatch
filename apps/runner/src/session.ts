import { EventEmitter, once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
import { Control, type Ack } from "./control.ts";

type Click = Extract<Ack, { action: "click" }>;
type Acknowledge = (ack: Ack) => void;

/**
 * Name: Session
 * Purpose: Connect validated control changes to the single task driving the browser.
 * Inputs:
 *   - None
 * Output:
 *   - A session with a unique run identifier and one control clock.
 */
export class Session {
  readonly runId = crypto.randomUUID();
  readonly control = new Control(this.runId);
  readonly #events = new EventEmitter();
  readonly #takeover = new AbortController();
  #pending?: { click: Click; acknowledge?: Acknowledge };

  /**
   * Name: accept
   * Purpose: Admit one command at a time. Defer a click's reply until its frame is available.
   * Inputs:
   *   - data: Unknown decoded command sent by the local shell.
   *   - acknowledge: Optional callback sending an Ack to the shell.
   * Output:
   *   - Ack for an accepted command or undefined for invalid, duplicate or overlapping input.
   */
  accept(data: unknown, acknowledge?: Acknowledge) {
    if (this.#pending) return;
    const ack = this.control.handle(data);
    if (!ack) return;
    if (ack.action === "takeover") this.#takeover.abort();
    if (ack.action === "click") this.#pending = { click: ack, acknowledge };
    else acknowledge?.(ack);
    this.#events.emit("change");
    return ack;
  }

  /**
   * Name: ready
   * Purpose: Block new browser operations during pause until a control change or disconnection.
   * Inputs:
   *   - signal: AbortSignal for the active browser connection.
   * Output:
   *   - Promise<void> resolved when the session can advance.
   */
  async ready(signal: AbortSignal) {
    while (this.control.paused) await once(this.#events, "change", { signal });
    signal.throwIfAborted();
  }

  /**
   * Name: botDelay
   * Purpose: Pace the fixture, skipping the rest of the delay on takeover and respecting pause.
   * Inputs:
   *   - ms: Number of milliseconds before the next automated input.
   *   - signal: AbortSignal for the active browser connection.
   * Output:
   *   - Promise<void> resolved when the runner can check who owns the next input.
   */
  async botDelay(ms: number, signal: AbortSignal) {
    try {
      await wait(ms, undefined, { signal: AbortSignal.any([signal, this.#takeover.signal]) });
    } catch (error) {
      if (!this.control.human) throw error;
    }
    await this.ready(signal);
  }

  /**
   * Name: nextClick
   * Purpose: Wait for a deliberate human input after handing over the viewport.
   * Inputs:
   *   - signal: AbortSignal cancelling the browser session.
   * Output:
   *   - Promise resolving to the next accepted remote click with integer coordinates.
   */
  async nextClick(signal: AbortSignal): Promise<Click> {
    while (!this.#pending) await once(this.#events, "change", { signal });
    signal.throwIfAborted();
    return this.#pending.click;
  }

  /**
   * Name: completeClick
   * Purpose: Release the single input slot before inviting the shell to send its next command.
   * Inputs:
   *   - None
   * Output:
   *   - None (void)
   */
  completeClick() {
    if (!this.#pending) return;
    const { click, acknowledge } = this.#pending;
    this.#pending = undefined;
    acknowledge?.(click);
  }
}
