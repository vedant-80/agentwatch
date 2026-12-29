# 0002 · Independent event streams
Accepted · 02

The same physical click can produce zero or one cart changes. Capture document clicks independently of committed cart updates. A single counter derived from button handlers would hide clicks elsewhere and confuse behavior with task progress.

Use structured messages with a version and per-run UUID. The shell checks the exact origin and source frame before strict payload validation and run matching. Standalone Chairly remains silent. The UUID identifies a run and is not a credential. Never add operator labels to browser features.

The fixture supports adding only. Before removal ships, distinguish the initial empty cart from a later transition to zero. Verify the latter publishes a store update. See the [browser tests](../../e2e/events.spec.ts).
