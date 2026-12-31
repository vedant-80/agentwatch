import type { PurchasedItem } from "@agentwatch/contracts";

/** One condition a purchased unit must satisfy, with plain-language text for the result display. */
export type Criterion = {
  id: string;
  /** What the task asks for, such as "Black". */
  label: string;
  test: (item: PurchasedItem) => boolean;
  /** What the shopper actually bought for this criterion, such as "Blue". */
  observe: (item: PurchasedItem) => string;
};

/**
 * A shopping task the shell can judge from site-independent purchase records. Any embedded site that reports
 * order_placed messages can be given tasks; the site never learns what the task is.
 */
export type PurchaseTask = {
  id: string;
  title: string;
  criteria: readonly Criterion[];
};

export type CriterionResult = { id: string; label: string; met: boolean; observed: string };

/** The judgment of one order against a task. */
export type OrderOutcome = {
  orderId: string;
  met: boolean;
  /** The item the criteria are reported for: the first qualifying item, or else the closest miss. */
  judged: PurchasedItem;
  criteria: CriterionResult[];
  /** Units across the order that satisfy every criterion. */
  qualifyingUnits: number;
  totalUnits: number;
};

/**
 * Name: judgeItem
 * Purpose: Test one purchased item against every criterion of a task.
 * Inputs:
 *   - task: The task to judge against.
 *   - item: One purchased item.
 *
 * Output:
 *   - An array of CriterionResult in the task's criterion order.
 */
function judgeItem(task: PurchaseTask, item: PurchasedItem): CriterionResult[] {
  const results: CriterionResult[] = [];
  for (const criterion of task.criteria) {
    results.push({ id: criterion.id, label: criterion.label, met: criterion.test(item), observed: criterion.observe(item) });
  }
  return results;
}

/**
 * Name: metCount
 * Purpose: Count satisfied criteria.
 * Inputs:
 *   - results: Criterion results for one item.
 *
 * Output:
 *   - The number of results with met set.
 */
function metCount(results: CriterionResult[]): number {
  let count = 0;
  for (const result of results) if (result.met) count += 1;
  return count;
}

/**
 * Name: evaluateOrder
 * Purpose: Judge an order with the mixed-cart rule: the task is met when at least one purchased unit satisfies
 *   every criterion, judged on unit prices before tax and shipping. Other items are counted but never fail it.
 *   When nothing qualifies, the item meeting the most criteria (the first such item on ties) shows what was missed.
 * Inputs:
 *   - task: The task to judge against.
 *   - orderId: The order's identifier from the site.
 *   - items: The order's purchased items; at least one.
 *
 * Output:
 *   - The OrderOutcome. Throws a RangeError for an order with no items.
 */
export function evaluateOrder(task: PurchaseTask, orderId: string, items: readonly PurchasedItem[]): OrderOutcome {
  if (items.length === 0) throw new RangeError("Cannot judge an order with no items");
  let qualifyingUnits = 0;
  let totalUnits = 0;
  let firstQualifying: { item: PurchasedItem; criteria: CriterionResult[] } | null = null;
  let closest: { item: PurchasedItem; criteria: CriterionResult[] } | null = null;
  for (const item of items) {
    const criteria = judgeItem(task, item);
    totalUnits += item.quantity;
    const met = metCount(criteria);
    if (met === criteria.length) {
      qualifyingUnits += item.quantity;
      firstQualifying ??= { item, criteria };
    }
    if (!closest || met > metCount(closest.criteria)) closest = { item, criteria };
  }
  const shown = firstQualifying ?? closest!;
  return { orderId, met: firstQualifying !== null, judged: shown.item, criteria: shown.criteria, qualifyingUnits, totalUnits };
}

/**
 * Name: decideRun
 * Purpose: Combine the outcomes of every order placed in one run: the task is met if any order met it.
 * Inputs:
 *   - outcomes: Order outcomes in the order they were placed.
 *
 * Output:
 *   - The deciding outcome (the first order that met the task, or else the latest order), or null before any order.
 */
export function decideRun(outcomes: readonly OrderOutcome[]): OrderOutcome | null {
  for (const outcome of outcomes) if (outcome.met) return outcome;
  return outcomes.at(-1) ?? null;
}
