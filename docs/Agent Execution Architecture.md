# Agent Execution Architecture
[[Project Spec v2]] · [[Telemetry Specification]] · [[Research Data Policy]] · [[Detector Evaluation Protocol]]

Proposed prototype design. The user sees one shopping viewport throughout. The process driving it can change between fresh runs. Validate the following design locally before choosing hosting.

## System boundaries

```text
Visitor browser
  AgentWatch shell     controls, analytics, comparison, replay
    human viewport     interactive isolated store frame
    automated viewport read-only visual stream and cursor
          ↕ commands, acknowledgments, frames, ordered events
Session runner
  controller           clock coordination, operator, command version
  automated browser    isolated store page and identical recorder
  action source        deterministic script OR constrained model planner
          ↕ task and store observation / proposed store action
Model provider         optional, agent runs only
```

Use one store build and one telemetry package. In human mode embed the store from a dedicated origin. Validate the sender window, exact origin, run and message schema. Keep shell controls outside the store. In automated mode run the store in a separate Playwright context. Display a read-only stream in the same rectangle. Start with compressed screenshots on change plus event-driven cursor updates, then measure lag. Do not render a second interactive store over the stream.

[Playwright contexts](https://playwright.dev/docs/browser-contexts) isolate browser state. [Page mouse](https://playwright.dev/docs/api/class-mouse) operates in viewport CSS pixels. Draw the visible agent pointer from store observations using the frame scale and offsets. Hide it until a position exists. Never feed the drawn pointer back into telemetry. A spectator can move their own cursor independently. An iframe alone gives no remote automation channel.

Use a fresh context per automated run. Restrict the runner to the owned store and required assets. Block external destinations, popups, downloads and access to shell or privileged services. Validate each proposed action against a narrow store action interface. Never execute arbitrary generated code. Isolate sessions, restrict network access outside the page and expire abandoned runs. A browser context alone is insufficient for untrusted execution.

## Controls

Dim only the store in automated mode. Use a translucent persistent “Bot in control” or “AI agent in control” status panel, leaving the action visible. Keep the side rail and analytics interactive. Give keyboard users accessible buttons and visible focus. Escape from shell or focused store requests pause and opens the controls. The store consumes that shortcut before recording. Resume requires an explicit action.

| Command         | Required behavior                                                                                                                                                                              |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Start           | Fresh catalog, empty cart, new run ID and zero clock. Show the active operator and live or recorded status.                                                                                    |
| Pause           | Stop dispatch immediately on receipt. Freeze capture and elapsed time at the recorder boundary for all operators. Block store interaction. Telemetry remains inspectable.                      |
| Resume          | Restore the same page and elapsed timestamp. Reobserve current state before planning. Never replay queued commands.                                                                            |
| Return to human | Private live runs only. Revoke automation, preserve store and run, close the old segment and open a human segment. No automatic pause. If explicitly paused, remain paused until Resume.       |
| Stop            | Finalize once, reject late work, close the runner and retain temporary results.                                                                                                                |
| Retry           | Proposed default is a fresh run with the same objective. Keep the previous attempt marked interrupted.                                                                                         |
| Health alert    | After repeated no-progress actions or a stalled request, show the cause and offer retry or stop. Start by testing three identical unsuccessful actions or a 30 s wait. Tune after measurement. |

### Pause races

The UI shows “Pausing” while a remote request travels. Use the recorder’s acknowledgment timestamp as the boundary. Each command carries a run ID and monotonically increasing version. Reject stale actions and late model replies. Already committed effects may settle, such as a cart update after a click. Do not dispatch further input or record samples during pause. Checkpoint the resulting view at resume before accepting new input. If checkout completed, finalize it once. Avoid long uncancellable input batches. Test a pause between down and up and discard incomplete pairs. A pending model call may still incur cost.

### Takeover feasibility test

Proposed first experiment keeps the same remote page on takeover. Enable forwarding of deliberate visitor inputs to that page only after control transfers. No spectator events are forwarded before transfer. Preserve scroll, cart, selected variant and focused field. Use the existing recorder continuously. Mark this as a remote human segment because transport can change timing. It is experimental and excluded from research. If latency is unacceptable, test restoring a local snapshot as a second option.

A recorded demo supports playback only. Disable live takeover and explain why. A new human task starts separately.

## Data flow and operating cost

Run descriptive statistics, comparison templates and replay in the shell. No research database is required. A serverless endpoint can authorize sessions or broker model calls. The automated browser still needs a running process, a control channel and a visual return path. Browser compute continues during inference and can continue while paused.

Start on a developer machine with a deterministic bot. Add the LLM after control isolation passes. For public hosting, compare measured browser minutes, concurrency, frame bandwidth, model requests and idle time against confirmed free allowances. [Cloudflare Browser Run pricing](https://developers.cloudflare.com/browser-run/pricing/) lists 10 browser minutes per day on the free plan at review time. Streaming feasibility and other limits remain unverified.

Keep project spending below $20 total. A possible $10 model credit allocation is a proposal only. No automatic top-ups or metered overflow. Keep project secrets out of the client and store. Support user-funded provider authorization separately. Cap run duration and actions, release idle resources, show a warning before timeout and offer a labeled recorded flagship fallback when live capacity is unavailable. A recording cannot fulfill a new custom prompt.

## First architecture test

1. Load one results view, one product and a cart. Show a local Playwright bot in the shell. Measure view latency and resource use.
2. Move and type over the spectator surface. Verify zero additional shopper events and no focus changes in the remote store.
3. Pause mid-request. Verify frozen time, no samples, no late actions and inspection of existing telemetry. Resume without duplicating a cart item.
4. Take over on the product page. Confirm continuous elapsed time, one segment boundary and no further bot actions. Verify takeover is unavailable in research mode.
5. Simulate capacity exhaustion and disconnection. Verify clear status, cleanup and an explicitly labeled fallback. Repeat once on candidate hosting before promising public capacity.
