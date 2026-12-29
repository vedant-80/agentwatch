# 0001 · Local TypeScript workspace
Accepted · 01

The experiment needs a store that can run alone and a shell that observes it. Run them on distinct loopback origins in one pnpm workspace. Separate deployments per feature would add lifecycle and networking work before we need it. One combined React tree would let shell interactions leak into the store recorder.

Keep contracts shared, UI ownership separate and recording in memory. Introduce a Node process when an independent browser needs to run. Revisit process isolation before hosting multiple visitors.

The repository owns implementation decisions and verification evidence. Obsidian holds product planning and research. Record open decisions in [open questions](../open-questions.md) with a trigger for revisiting them.
