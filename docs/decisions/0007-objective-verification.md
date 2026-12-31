# 0007 · Objective verification in the shell
Accepted · 07

## Decision

**The shell judges tasks; sites only report what happened (owner decision, 2026-12-30).** When an order is placed, the store sends a versioned `order_placed` record on its existing store stream. The record carries the order number and one site-independent item per line: sku, name, category, color, unit price in cents before tax and shipping, and quantity. The shell validates it with the shared contract and evaluates it against the active task. It shows the verdict and each criterion in its own task panel. The store never learns the task, so it stays a realistic shop that neither a person nor an agent can read the answer from.

This follows the owner's direction that AgentWatch should become an extensible sandbox for any webpage, where a shopping site like Chairly supplies only the task-completion layer. Accordingly:

- `apps/web/src/tasks/purchaseTask.ts` defines a generic `PurchaseTask` as named criteria over purchase records. It knows nothing about Chairly.
- `apps/web/src/tasks/flagship.ts` defines the flagship task ("Find and purchase a black office chair under $150") using Chairly's category and color identifiers.
- Another site can be given tasks by reporting `order_placed` records.
- The shell's human view only composes parts. `useStoreStream` is the single port for validated site messages; it hands each one to listeners such as `useStreamCounts` (the counters) and `tasks/useRunTask` (the judge). Later consumers, such as the 09–14 recorder and overlay, add a listener instead of growing the view. `tasks/format.ts` holds display formatting shared by task definitions and `TaskPanel`, so the generic panel does not depend on the flagship task.

**Rules (owner decision on the mixed-cart rule).**
- An order meets the task when at least one purchased unit satisfies every criterion. Other items are counted ("1 of 3 units qualify") but never fail it.
- Price is judged per unit, strictly below $150.00, before tax and shipping. $149.99 passes and $150.00 fails.
- Checkout always succeeds; the verdict is separate from it. Wrong color, wrong category or a price at the limit reach confirmation, and the shell names the missed criterion and what was bought.
- With no qualifying unit, the item meeting the most criteria is shown, the first one on ties.
- A run is met once any of its orders meets the task. Until then, its latest order decides. Reloading the shell starts a new run.

**Streams.** The shell's "Cart updates" counter now counts only `cart_updated` records, so adding an order record did not change the 02–06 counts. The message union is discriminated by `type` instead of `stream`, so one stream can carry several record kinds. Unknown or extra fields are still rejected.

## Revisit

- Move `tasks/` into a package when a second consumer, such as the bot results in 19 or a browser extension, needs it.
- Guided task selection arrives in 08. Custom prompts without a defined check end unverified (spec).
