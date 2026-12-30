import type { ReactElement } from "react";
import { dollars } from "./flagship";
import type { OrderOutcome, PurchaseTask } from "./purchaseTask";

/**
 * Name: TaskPanel
 * Purpose: Show the active task and, once an order is placed, whether it met the task and which criteria were
 *   met or missed for the judged item. Checkout always succeeds; this verdict is independent of it.
 * Inputs:
 *   - task: The active purchase task.
 *   - outcome: The run's deciding order outcome, or null before any order.
 *
 * Output:
 *   - A section element labeled "Task".
 */
export function TaskPanel({ task, outcome }: { task: PurchaseTask; outcome: OrderOutcome | null }) {
  const criteria: ReactElement[] = [];
  if (outcome) {
    for (const criterion of outcome.criteria) {
      criteria.push(
        <li key={criterion.id} data-met={criterion.met}>
          {criterion.met ? "✓" : "✗"} {criterion.label}
          {!criterion.met && ` (bought ${criterion.observed})`}
        </li>,
      );
    }
  }
  return (
    <section className="task" aria-label="Task">
      <p className="task-title">Task: {task.title}</p>
      <div aria-live="polite">
        {outcome === null ? <p className="task-status">Not purchased yet</p> : (
          <>
            <p className="task-status" data-met={outcome.met}>
              {outcome.met ? "Task met" : "Task missed"} · {outcome.orderId} · {outcome.judged.name} ({outcome.judged.color}, {dollars(outcome.judged.unitPrice)})
              {outcome.totalUnits > 1 && ` · ${outcome.qualifyingUnits} of ${outcome.totalUnits} units qualify`}
            </p>
            <ul className="task-criteria" aria-label="Criteria">{criteria}</ul>
          </>
        )}
      </div>
    </section>
  );
}
