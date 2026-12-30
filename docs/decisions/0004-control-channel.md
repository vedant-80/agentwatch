# 0004 · Controls for a local browser
Experimental · 04

## Decision

Keep one loopback WebSocket for commands, acknowledgments and the five fixture snapshots. Use one browser slot. In this experiment sparse JPEGs are sufficient. A separate video channel would add negotiation and encoding work. HTTP plus server-sent events would require an extra request path and coordination between connections for interactive input.

The runner owns the clock and the current operator. Every accepted command advances a strictly sequential version within a UUID run. Acknowledgments return both values and the resulting state. Escape requests pause. The shell only changes control state after a matching acknowledgment. It sends no store input during spectating.

The command, acknowledgment and frame shapes, close codes and permitted transitions live in `packages/contracts`. The runner validates commands and the shell validates runner messages with the same schemas. The WebSocket server only encodes and decodes. The session decides which commands are accepted, including refusing them after an uninterrupted run ends.

The runner schemas stay strict, like the iframe contracts: an unknown field rejects the message. The runner and shell ship from one workspace, so there is no version skew to tolerate. Tests import protocol types from `@agentwatch/contracts` and never from runner internals.

## Semantics and limits

- Pause blocks further dispatch. Operations already dispatched may settle. The runner clock excludes pauses. This is a control experiment, not the full recording clock scheduled for 11.
- Taking over keeps the existing browser and observer alive. The user can send clicks in the displayed image. No arbitrary URLs, scripts, keyboard forwarding or return to automated operation. A paused takeover remains paused.
- Back to human disconnects and opens a fresh store. Closing the connection releases the single slot. A second connection displays a capacity placeholder. Playback is deferred to 25.
- An uninterrupted bot run closes after adding once. The shell retains its final image. The last snapshot and Node memory on their own cannot establish a latency target for continuous video.

## Revisit

Compare frame backlog and input delay on larger pages before public hosting. Preserve these checks when implementing broader controls and telemetry. Revisit reconnect policy before supporting long sessions. No infrastructure purchase follows from this experiment.

## Verification boundaries

Browser acceptance tests use built assets when the ports are free. A run against the development server timed out while fetching modules and exposed a race with the Vite reload socket. Match the exact runner URL when watching commands. Keep the development-server smoke tests as a separate check.

Verify the control protocol with deliberately delayed and mismatched replies as well as a real browser. Confirm that manual clicks are acknowledged after their updated frame, with no new command accepted while a click is pending. Test the busy response with an actual second visitor.
