# AgentWatch · Development milestones

**Next up → 08, guided entry.** Read top to bottom. Change ☐ to ☑ when the check passes and link the test or demo beside it. Each phase ends in something a visitor or developer can try.

[[Project Spec v2]] · [[Telemetry Specification]] · [[Agent Execution Architecture]] · [[Research Data Policy]] · [[Detector Evaluation Protocol]]

**Build rule.** Use private sessions only through phase 7. Start locally in one TypeScript monorepo. Add packages and dependencies when a feature first uses them. Keep browser events and store events independent. Telemetry runs in the store and reaches the UI through an adapter. No telemetry API, research storage or model training in the prototype.

## 1 · Set up locally and test the riskiest interaction

For 02–04 use a one-product fixture with a minimal event counter, clock and control buttons. Keep the first runner local, restrict it to the fixture and close its context on exit. Full recording, controls and playback come later.

| Done | Milestone | What to build | Completion check |
| --- | --- | --- | --- |
| ☑ | 01 · [Repository](../tests/workspace.test.mjs) | Node.js, pnpm workspace, strict TypeScript, React and Vite. Start with the shell and a tiny standalone store. | A clean checkout can install, type-check, build and run both apps on distinct local origins using documented commands. |
| ☑ | 02 · [Two event streams](../e2e/events.spec.ts) | Define versioned browser and store messages. Connect the embedded store to the shell through a validated adapter. | A click produces a browser record and a cart change produces a separate store record. Invalid origins, windows, runs and payloads are rejected. Run contract tests in Vitest and add CI for tests, type checks and builds. |
| ☑ | 03 · [Local browser experiment](../e2e/bot.spec.ts) | Introduce a Node.js runner and Playwright for one product and cart. Show browser frames and a scaled cursor in the existing viewport. | A script opens a product and adds it once. Measure display lag and resource use. Spectator typing and pointer movement add zero browser events, leave store state unchanged and never move store focus. |
| ☑ | 04 · [Control experiment](../e2e/controls.spec.ts) | Test pause, one-way takeover and disconnect before committing to a transport. | Match acknowledgments by run and command version. Pause an in-flight operation, resume without duplication and transfer the same page to a human. Disconnect releases the browser. Simulated capacity exhaustion shows a labeled placeholder. Record transport choice and any limitations. |

## 2 · Ship the human shopping task (1A)

| Done | Milestone | What to build | Completion check |
| --- | --- | --- | --- |
| ☑ | 05 · [Storefront](../e2e/storefront.spec.ts) | Light desktop store with 20–30 fictional chairs, photos, variants, prices, ratings, delivery details and reviews. | Open on chair results. Find multiple qualifying products both through filters and through search (typing stays optional for shoppers), sort results, inspect reviews and return via Back. |
| ☑ | 06 · [Cart and checkout](../e2e/checkout.spec.ts) | Select variants, edit the cart and complete fictional checkout without real credentials or payment. | Test adding, changing quantity, removing and purchasing. Confirmation appears once and the entire path works without typing. |
| ☑ | 07 · [Objective verification](../e2e/objective.spec.ts) | Evaluate the purchased variant independently of whether checkout succeeded. | A black office chair at $149.99 passes and one at $150 fails. Wrong color or category still reaches confirmation with missed criteria. Proposed mixed-cart rule accepts any one qualifying unit before tax and shipping. |
| ☐ | 08 · Guided entry | Welcome modal, easy task, free exploration and persistent Human, Bot, AI Agent and Compare navigation. Enable modes as they ship. | A first-time visitor can start “Find and purchase a black office chair under $150,” explore freely or skip to an available demo. New runs reset the cart and results while preserving earlier sessions. No research prompt. |

## 3 · Make behavior visible (1B)

| Done | Milestone | What to build | Completion check |
| --- | --- | --- | --- |
| ☐ | 09 · Event recorder | Framework-independent capture of mouse, keyboard, scroll and submit events. Keep sequence, elapsed time and JSON-compatible records in memory. | Attach the collector to plain HTML without React. Capture each delivered event once, excluding controls and typed values. No polling or per-event HTTP calls. |
| ☐ | 10 · Event delivery | Preserve store capture timestamps across the adapter and runner. Store operator labels separately. | Replay delayed, duplicate and out-of-order batches. Deduplicate by run and sequence, retain timestamp ties in capture order and mark unresolved gaps incomplete. |
| ☐ | 11 · Session clock and pause | Start on task entry. Count idle, hidden-tab and inference time. Escape or Pause blocks shopping while analytics stay usable. | The [[Telemetry Specification#Acceptance fixture]] gives 5000 ms wall time and 2000 ms recorded. Escape works from shell and focused store. No samples during pause. Resume continues the same clock. Stop finalizes once. |
| ☐ | 12 · Store milestones | Track committed views, time on products, cart state and task outcomes through the store adapter. | Initial results → product → Back yields three page entries and 800 ms on product in the fixture. Filters and rerenders add no view. Store events never raise the browser counter. |
| ☐ | 13 · Feature calculations | Implement Appendix B trajectory, click, timing, teleport-click and scroll statistics plus velocity. Use raw events before chart aggregation. | Unit fixtures exercise every row in [[Telemetry Specification#Feature dictionary]], including zero vs missing, 100 px and 1000 ms boundaries. Check five counted events, 1 Hz, 1200 px/s and an 80 ms hold in the fixture. Incremental results match recomputation. Relabeling an identical trace leaves every feature unchanged. |
| ☐ | 14 · Overlay and live table | Dark expandable top-left panel with collapsed count and tooltip, docked live table and expanded detail. | Start collapsed. Expand without adding shopper events. Inspect values, units, plain-language explanations, formulas, limitations and sources. Store controls remain reachable. |

## 4 · Explain and replay a session (1C)

| Done | Milestone | What to build | Completion check |
| --- | --- | --- | --- |
| ☐ | 15 · Live charts | Sparkline of events per second, one default metric chart and selectable detail graphs. | The fixture produces [5, 0]. Changing charts preserves raw samples and counts. Pausing freezes all series. |
| ☐ | 16 · Temporary history and export | Keep runs for the current experiment in memory. Provide explicit local JSONL export. | Two runs remain available for comparison. Each exported line parses, ordering survives and no typed text, prompts or secrets appear. Experiment reset or refresh clears history. Warn that downloaded files persist. No automatic uploads. Keep page markers and checkpoints distinguishable from counted browser events. |
| ☐ | 17 · Synchronized replay | Reconstruct sanitized store state, cursor, scroll and timeline from checkpoints and ordered events. | Click a velocity peak to sync chart, highlighted event, page, scroll and pointer. Seek backward from confirmation to reviews and play through Back without new events, purchases or model calls. |
| ☐ | 18 · Personal results | Show task outcome, counts, duration and a measured highlight after shopping. | Successful and failed purchases both show accurate results and replay. Missing metrics stay unavailable. No invented classification percentages. |

## 5 · Run and compare a scripted bot (1D)

| Done | Milestone | What to build | Completion check |
| --- | --- | --- | --- |
| ☐ | 19 · Bot shopper | Run a deterministic Playwright shopper against the complete store with the same recorder and objective. | Fresh context completes checkout without model calls. Show dimmed store, translucent operator label, cursor, accessible controls, live action log and analytics. Spectator input remains excluded. |
| ☐ | 20 · Reliable controls | Implement acknowledged pause, resume, stop, retry and progress alerts across automated runs. | Pause between down and up and discard the incomplete pair. No samples during pause. Reobserve on resume, reject stale work and finalize pending checkout exactly once. |
| ☐ | 21 · Stalls and recovery | Detect repeated actions and stalled requests, with retry, private takeover or stop. | Test an unavailable product loop and a timed-out request separately. Retry starts fresh and retains interrupted results. Warn before idle expiry and release resources on termination. |
| ☐ | 22 · Private takeover | Allow one switch from live automation to human control per private run. | Preserve page, variant, cart, focus, scroll and clock. Record two segments including a labeled remote human segment, no artificial cursor jump and no further automated actions. Paused takeover stays paused. Block reverse transfer and replay takeover. |
| ☐ | 23 · Comparison | Overview, Behavior, Timeline and Technical views with fixed templates for movements, product time and page entries. | Compare private segments separately. Verify all three statements against two known traces without an LLM. Omit missing values, preserve zero, label mixed, interrupted or unmatched runs and offer to fill a missing session. |

## 6 · Complete the local agent experience (2)

| Done | Milestone | What to build | Completion check |
| --- | --- | --- | --- |
| ☐ | 24 · Store-only execution | Restrict runner access to the store and required assets. Allow only validated shopping actions before connecting a model. | Test blocked external navigation, popups, downloads and invalid commands. Model observations exclude analytics, credentials and privileged state. Isolated sessions cannot see each other. |
| ☐ | 25 · Model access and limits | Add a free model option and user-funded provider authorization. Disclose browser location and provider inputs before a live run. | Demonstrate both paths. No project keys in browser bundles and no credentials, event payloads, prompts or screenshots in logs. Enforce step, duration and spending limits before paid calls. No automatic top-ups or paid fallback. |
| ☐ | 26 · Standard AI shopper | Observe, decide, execute and reobserve on fresh results in the same viewport. Accept the flagship objective and custom shopping prompts. | Complete one live flagship run and compare it with the human run. Show decisions as observable actions. Label unverifiable custom outcomes. Repeat pause, recovery and takeover tests including a late model reply. |
| ☐ | 27 · Optional and fallback demos | Include a labeled human-like agent example and a recorded flagship run in the first agent release. | Visitors can add bot and human-like comparisons sequentially. Exhausted quota offers explicit playback. Never claim a recording executed a custom prompt. Enforce one active shopper. Label human-like runs as agents. Exclude illustrative traces from evaluation. Disable takeover during playback. |
| ☐ | 28 · Guided walkthrough | Connect human task → personal results → standard agent → comparison. | A first-time visitor can finish in about five minutes, name a measured behavior and explain one observed difference. Time the trial. Neither extra run is mandatory. Verify keyboard controls and direct mode entry. |

## 7 · Validate the public portfolio release

| Done | Milestone | What to build | Completion check |
| --- | --- | --- | --- |
| ☐ | 29 · Hosted feasibility | Test candidate hosting only after local success. Measure browser minutes, bandwidth, model calls and idle costs. | Run through takeover, disconnect and quota exhaustion on candidate hosting. Verify cleanup and a hard spending ceiling below $20 total. Keep live execution local if costs cannot be bounded. |
| ☐ | 30 · Publish and explain | Publish the desktop demo, How it works tab and companion personal-site write-up. | A fresh visitor can access the walkthrough without a key, using labeled playback if necessary. Include feature definitions, measured results and limitations in both write-ups. Check links to code and papers. State which capabilities are live. |

## 8 · Deferred research (3)

Reopen after the prototype. These rows do not block the portfolio demo. Define evaluation requirements before collecting data so partial-session studies remain possible.

| Done | Milestone | What to build | Completion check |
| --- | --- | --- | --- |
| ☐ | 31 · Study design | Resolve [[Detector Evaluation Protocol]] and [[Research Data Policy]]. | Document labels, allowed fields, participant splits, retention, deletion, partial snapshots, minimum evidence and release thresholds before accepting uploads. |
| ☐ | 32 · Consent and contributions | Add explicit opt-in and a research-only collection path. | Confirm private and mixed runs never upload. Research mode blocks takeover, withholds predictions until completion and passes deletion and payload tests. |
| ☐ | 33 · Three-class detector | Train and evaluate human, scripted bot and LLM agent predictions using observable behavior only. | Hold out participants, related tasks and sessions. Fit normalization only on training data. Check for environment leakage. Report per-class precision and recall, macro-F1, calibration, time to a reliable estimate and partial-session performance against predefined thresholds. |
| ☐ | 34 · Prediction display | Release validated estimates in results, replay and private live sessions. | Scores refresh roughly once per second, abstain with insufficient evidence and respect consent mode. Verify changing the operator label alone leaves input features unchanged. |
| ☐ | 35 · Robustness study | Evaluate controlled research traces and report classification separately from task completion. | Document false positives, errors by condition and limitations. Update both technical write-ups. Make no cross-site claims without unseen-site tests. |

**Outside this sequence** · Harder tasks, simultaneous replay, repeated handoffs, additional sites, TLS analysis and a browser extension remain future ideas.
