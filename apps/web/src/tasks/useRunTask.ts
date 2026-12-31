import type { StoreMessage } from "@agentwatch/contracts";
import { useState } from "react";
import { decideRun, evaluateOrder, type OrderOutcome, type PurchaseTask } from "./purchaseTask";

/** The active task's state for one run, with the listener that judges placed orders. */
export type RunTask = {
  /** The run's deciding order outcome, or null before any order. */
  outcome: OrderOutcome | null;
  judge: (message: StoreMessage) => void;
};

/**
 * Name: useRunTask
 * Purpose: Judge every order placed during the calling component's lifetime against one task and keep the run's
 *   deciding outcome. Only order_placed records are judged; the site that sent them never learns the task.
 * Inputs:
 *   - task: The active purchase task.
 *
 * Output:
 *   - RunTask with the deciding outcome and a judge listener to feed accepted messages to.
 */
export function useRunTask(task: PurchaseTask): RunTask {
  const [outcomes, setOutcomes] = useState<OrderOutcome[]>([]);

  /**
   * Name: judge
   * Purpose: Evaluate a placed order against the task and keep its outcome after the run's earlier ones.
   *   Other message types are ignored.
   * Inputs:
   *   - message: A validated StoreMessage for the current run.
   *
   * Output:
   *   - None (void)
   */
  function judge(message: StoreMessage) {
    if (message.type !== "order_placed") return;
    const outcome = evaluateOrder(task, message.orderId, message.items);
    setOutcomes(
      /**
       * Name: appendOutcome
       * Purpose: Keep this order's judgment after the run's earlier ones.
       * Inputs:
       *   - previous: Outcomes of orders placed earlier in the run.
       *
       * Output:
       *   - A new array ending with this outcome.
       */
      function appendOutcome(previous) {
        return [...previous, outcome];
      },
    );
  }
  return { outcome: decideRun(outcomes), judge };
}
