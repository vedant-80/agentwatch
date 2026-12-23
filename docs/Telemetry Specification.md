# Telemetry Specification
[[Project Spec v2]] · [[Agent Execution Architecture]] · [[Research Data Policy]] · [[Detector Evaluation Protocol]]

Prototype contract for layers 1B–2. Source: [[what does it take to detect an ai agent.pdf|Choudhary et al.]], Appendix B, equations 1–9. Conventions the paper leaves open are proposed here so two implementations can be tested against the same example.

## One recorder per active store

Listen inside the store document. Capture every delivered event once in capture phase, with no polling, throttling or parallel pointer-event listener. Browsers may coalesce physical movements. Count what the document receives. Exclude the welcome dialog, overlay, spectator surface, control shortcuts, replay and scripted UI restoration. Use the same listener for every operator. Do not infer operator identity at capture time.

| Record | Fields beyond sequence and elapsed time | Counts in live total |
| --- | --- | --- |
| mousemove | viewport x, y in CSS pixels | Yes |
| mousedown, mouseup, click | x, y and button | Yes, each separately |
| keydown, keyup | repeat flag only, no key values | Yes |
| scroll | scroll offsets of the store scrolling element | Yes |
| submit | no form values | Yes |
| page | view kind and local replay state reference | No |
| checkpoint | sanitized store state reference and viewport | No |

Use the document as the main scroll surface. Count repeated keydowns. Reserve Escape for pause. Count a click and its resulting submit separately when both fire. Count the starting results page once, then every committed view entry, including Back, Forward and restored views. Query changes, filtering and rerenders within one view add no page. Route changes must not reinstall duplicate listeners.

## Time and storage

- Start at zero when the task is available and the welcome dialog closes, or when the automated run starts on fresh results. End on confirmation, termination or interruption. Duration includes inactivity, hidden tabs and model waits. Product-page duration follows the same rule and describes elapsed time on that view, not attention.
- Use a monotonic clock at the store, subtract explicit pause intervals and preserve fractional milliseconds. Sequence numbers break timestamp ties. Use capture time even when network delivery is late. Keep the store mounted across routes. A hard reload without recoverable state ends the run as interrupted.
- During pause freeze the clock, block input and emit no samples. Keep lifecycle commands in a separate control log. Resume at the frozen time. Reset unfinished button pairs, motion windows and gap histories across discontinuities. Keep accumulated statistics. Private takeover keeps the clock running and changes the segment without resetting totals. Avoid calculating a cursor jump between two different cursors.
- Append JSONL in memory, one UTF-8 JSON object per line. Batch transport freely while preserving capture order. Deduplicate by run and sequence. Flag unresolved sequence gaps as incomplete. Offer an explicit local download. No automatic file persistence or database ingestion. Keep run metadata and operator segments separate.
- Chart refresh and future one-second score refresh read existing statistics. They never create events. Bucket counts by elapsed second using half-open intervals. Retain exact events for features and replay. Reservoir sampling would discard required neighbors.

Example excerpt from one run

```jsonl
{"v":1,"seq":1,"t_ms":0,"type":"page","view":"results"}
{"v":1,"seq":2,"t_ms":100,"type":"mousemove","x":0,"y":0}
{"v":1,"seq":3,"t_ms":200,"type":"mousemove","x":120,"y":0}
{"v":1,"seq":4,"t_ms":300,"type":"mousedown","button":0,"x":120,"y":0}
{"v":1,"seq":5,"t_ms":380,"type":"mouseup","button":0,"x":120,"y":0}
{"v":1,"seq":6,"t_ms":380,"type":"click","button":0,"x":120,"y":0}
```

## Feature dictionary

Use consecutive mousemove positions within uninterrupted runs of the same viewport. Break motion on viewport reset or cursor exit. For pooled motion efficiency sum each continuous path’s displacement and divide by summed lengths. Use base-2 entropy, ignoring empty bins. Use population variance and standard deviation with at least two observations, and null for unavailable statistics or zero denominators. Display a measured zero as zero.

| Appendix feature | Calculation |
| --- | --- |
| B.1 trajectory entropy | Histogram nonzero step headings from atan2 in 20 equal bins around the circle. H = −Σ p log₂ p in bits. Heading rather than turn angle is a provisional interpretation. |
| Movement efficiency | Euclidean endpoint displacement divided by sum of Euclidean step lengths. |
| Mouse teleportation | Count consecutive steps strictly greater than 100 CSS px. |
| Cursor path linearity | Mean efficiency over every overlapping 10-point window with nonzero length, stride one. |
| B.2 click duration mean and std | Pair each mouseup with the latest unmatched mousedown of the same button. Compute elapsed ms. Discard orphaned halves. |
| B.3 mouse event rate | Count mousemove events divided by elapsed seconds. |
| Inter-event entropy | Gaps in ms between adjacent counted events, including ties. Proposed fixed 20 bins with lower bounds 0, 1, 2, 4, …, 262144 ms. Last bin open-ended. Version the boundaries. |
| Inter-action gap variance | Population variance in ms² of successive gaps in the click, keydown and submit subsequence. |
| Gap bimodality and burst ratio | Fractions of all action gaps strictly above and strictly below 1000 ms respectively. Exactly 1000 belongs to neither numerator per equations 7–8. |
| Time to first action | First action time minus first counted event time in ms. The opening page marker is excluded. |
| Typing speed mean and std | Mean and std of successive keydown intervals in ms. Optional typing can leave both null. |
| B.4 teleport-click ratio | Equation 9 gives min(1, jump count / click count). Use actual click events. Null without clicks. |
| Scroll speed variance | Variance of successive scroll-event intervals in ms², as defined on the next page of Appendix B. |

The §9 footnote uses a different click-associated jump definition. Keep equation 9 under its own version, avoid claiming equivalence to the reported benchmark. B.5 normalization belongs to later model fitting. Keep native units now. For the replay velocity chart use step distance divided by positive elapsed seconds. Skip ties for velocity only.

## Acceptance fixture

Start with the six lines above. Enter product at 400 ms. Pause at 500 ms for 3000 wall ms. Inspect the overlay, resume, return to results with Back at recorder time 1200 ms and stop at recorder time 2000 ms. Include an idle or model wait during the final 800 ms.

Expect 5000 wall ms, 2000 recorded ms, 800 product ms, three page entries, five counted events, two movements, 1 Hz, one jump, efficiency 1, velocity 1200 px/s, one click, mean hold 80 ms, first action 280 ms and ratio 1. Click std, linearity and typing statistics are null. Second-by-second counts are [5, 0]. No pause samples.

Boundary tests include a 100 px step, a 1000 ms action gap, no clicks, two equal click durations, ten collinear points and a stationary spectator moving only over the controls. Seek replay before and after Back without producing new samples.
