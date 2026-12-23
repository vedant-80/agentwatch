# AgentWatch
*Can a website tell you're human?*

Product spec v2 · Draft based on [[Project Spec]] · Desktop first

## The five-minute experience

Visitors should leave able to name something a website measured about them and describe one difference between their own behavior and an AI agent’s. The main question is whether the detector correctly identified each shopper. This is a personal research project and a public demonstration of end-to-end product engineering.

### Confirmed four-step workflow

1. **Complete the human shopping task.** A short welcome modal opens over a light, realistic storefront. Offer a private session by default and an unchecked research contribution option. Give one easy objective, **Find and purchase a black office chair under $150.** Start timing when the visitor dismisses the modal.
2. **Review personal results.** Show objective success, event count, a behavioral highlight and, once validated, the detector’s estimate. Keep task success separate from classification correctness.
3. **Watch the standard AI agent.** Reset the store to the same starting state in the same viewport. Use the identical objective. Show the actions, time spent and live telemetry as the run advances.
4. **Compare human and agent behavior.** Show both results together and highlight measured differences.

The guided experience ends after step 4. Test the five-minute goal with first-time visitors.

From the first agent release, visitors can optionally add a scripted bot or human-like agent example to the comparison. Run one shopper at a time.

Keep **Human · Bot · AI Agent · Compare** accessible throughout. Offer guided shopping, free exploration and custom shopping prompts. Visitors can skip straight to a demo. If a comparison lacks a session, offer to run it. Label unmatched tasks so visitors know when a comparison is exploratory.

## Store and overlay

Start on results for “chairs” with 20–30 fictional products. Include multiple qualifying chairs, photos, prices, colors, materials, adjustable features, ratings, reviews and delivery estimates. Support search, sorting, filters, product details, cart, fictional checkout and confirmation. Visitors can finish without typing. Provide fictional checkout details. No accounts, payments or real shipping information.

Allow every valid checkout. Evaluate the chosen variant against the task independently. Proposed rule for the flagship task requires a purchased black office chair to have a unit price below $150 before tax and shipping. Show which criteria were missed. A $149.99 qualifying chair passes and a $150 chair fails. Custom prompts without a defined success check can end with an unverified outcome.

The dark analytics overlay starts at top left. Keep it clear of essential store controls.

| State | What visitors see |
| --- | --- |
| Collapsed | Total store events, sparkline of events per second and a first-use tooltip inviting expansion |
| Docked | Live metric table and one selected chart alongside the store |
| Expanded | Overview, Behavior, Timeline and Technical tabs with graphs, replay and explanations |

Lead with plain language. Opening a metric reveals units, how it is measured, limitations and a paper reference where relevant. Exclude overlay, playback and spectator input from shopper metrics.

## Comparison and replay

Use deterministic templates and measured values. No LLM calls for summaries. Start with three fixed comparisons in order.

| Measure | Example template |
| --- | --- |
| Pointer movement | You generated {humanMoves} mouse movements. The agent generated {agentMoves}. |
| Product inspection | You spent {humanSeconds} seconds on product pages. The agent spent {agentSeconds}. |
| Navigation | You opened {humanViews} pages. The agent opened {agentViews}, including repeat visits. |

Count page entries consistently across runs. Sum active time on product pages, excluding explicit pauses. Show zero when measured and omit unavailable comparisons. Avoid claims about intention or attention. Show completed, failed, interrupted and mixed-control outcomes alongside the numbers.

**Replay level B.** Record elapsed timestamps, cursor positions, scroll offsets and store state changes against a shared session clock. Clicking a velocity peak seeks to that timestamp, restores the page and cursor, and highlights the corresponding event and available score history. Play and scrub update all views together. Reconstruct from local state without resubmitting purchases, calling the model or recording new events. Verify by seeking backward from confirmation to a product review. Simultaneous side-by-side playback can wait.

## Execution and controls

- Start every new run with the same catalog, results and empty cart. Keep the agent confined to the store. Exclude the analytics UI, credentials, predictions and controller state from model observations.
- Show observable steps such as inspecting results, choosing a product, acting and checking the updated page. The planner may select a structured action. Generating a new script each turn is unnecessary.
- Support pause, resume, stop, retry and take over. A takeover keeps the current page and session, closes the agent segment and opens a labeled human segment. Keep mixed sessions out of pure-class evaluation.
- Flag repeated unsuccessful actions or prolonged lack of progress. Explain the observable issue and offer retry, takeover or termination. Test with a deliberately unavailable product.
- Use a deterministic Playwright or Selenium bot for the same task. Show actual measurements even if they overlap with human values.
- Offer a standard LLM run and a human-like condition from the first agent release. Both have agent ground truth. Clearly distinguish live, illustrative and recorded runs. Keep illustrative data separate from measured research results.

## Telemetry, privacy and detection

Keep the reusable event collector and feature calculations independent of store components. The store supplies page milestones and replay state. A separate controller owns operator labels, controls and outcomes. The classifier receives only observations available to the site. Exclude mode, product IDs, task answers and agent logs from inputs.

Start with mouse event rate, velocity, click duration and its variability, scroll activity, keyboard timing and gaps between actions. Keep missing values distinct from zero. Calculate statistics incrementally before downsampling charts. Use time buckets for charts and ordered events for replay. Treat network and TLS measurements as a later infrastructure experiment.

| Session | Live measurements | Detector estimate when available | Research retention |
| --- | --- | --- | --- |
| Private | Visible | Live | None |
| Research opt-in | Visible | Reveal after completion | Consented statistics only |

Proposed privacy defaults keep replay local and temporary. Exclude typed content, credentials, custom prompt text and raw replay data from research uploads. Explain what the chosen model provider receives before a live run. Define retention duration and deletion procedure before enabling research uploads.

Begin with descriptive statistics. Once sufficient labeled data exists, test Human, LLM Agent and Scripted Bot scores on held-out participants and runs. Evaluate partial sessions before displaying estimates every second. Show “Insufficient evidence” when needed. Measure per-class precision and recall, macro-F1, calibration and time to a reliable estimate. Test unseen environments before claiming cross-site generalization.

## Delivery sequence

| Slice | Acceptance check |
| --- | --- |
| 1A · Store | A visitor can complete both a qualifying and a nonqualifying purchase without typing. |
| 1B · Live table | Store activity updates the counter and table. Overlay interaction alone adds zero shopper events. |
| 1C · Graphs and replay | A chart selection restores the matching store state and cursor. |
| 1D · Scripted bot | A fresh automated purchase produces a labeled session and deterministic comparisons without model calls. |
| 2 · Agent experience | A visitor can watch, pause, take over, compare and access the human-like example. Exhausted capacity offers a labeled recording. |
| 3 · Detector and robustness | Publish measured results and limitations for held-out sessions and controlled research examples. |

**Budget target below $20 total.** Test free model access and browser hosting together. Support user-funded model access. Cap project-funded usage and disable paid fallback. If live capacity runs out, offer a clearly labeled recorded flagship run. Never imply it executed a visitor’s custom prompt.

**Publication.** Include a How it works tab and a companion write-up on the personal site. Cover the architecture, feature definitions, measured results, limitations, source code and both papers. Later directions include harder tasks, additional sites, a user-initiated analytics extension and deeper robustness evaluation.

## Research references

- [[what does it take to detect an ai agent.pdf|What Does It Take to Detect an AI Agent?]] — §9 and Appendix B. Treat the Playwright results as a benchmark. The three-class study used synthetic bots.
- [[darkagent.pdf|Are Web Agents Still Detectable?]] — §§3, 5–7. Distinguish task completion from detector outcomes. Browsium and Behavium are the paper’s component names.


--------------------

1) Use features outlined in wdittcaaa apendix b:
   B Feature Definitions B.1 Trajectory Features Trajectory Entropy. We quantize cursor direction angles into 𝐾 = 20 equal-width bins and compute Shannon entropy: 𝐻traj = − ∑︁𝐾 𝑘=1 𝑝𝑘 log2 𝑝𝑘 (1) where 𝑝𝑘 is the fraction of direction changes falling in bin 𝑘. Higher entropy indicates more varied movement directions, characteristic of human cursor behavior [44]. Movement Efficiency. The ratio of straight-line displacement to total path length: 𝜂 = ∥p𝑁 − p0 ∥ Í𝑁 𝑖=1 ∥p𝑖 − p𝑖−1 ∥ (2) Values near 1.0 indicate direct paths (typical of automated movement); lower values indicate the indirect, corrective paths characteristic of human motor control [45]. Mouse Teleportation. The count of instantaneous cursor jumps exceeding a threshold: 𝜏 =  {𝑖 : ∥p𝑖 − p𝑖−1 ∥ > 𝛿tp}   , 𝛿tp = 100 px (3) Teleportation occurs when browser automation APIs set cursor position directly rather than generating intermediate movement events. Cursor Path Linearity. Average linearity over sliding windows of 𝑤 = 10 points: ℓ = 1 |W| ∑︁ (𝑎,𝑏) ∈W ∥p𝑏 − p𝑎 ∥ Í𝑏 𝑖=𝑎+1 ∥p𝑖 − p𝑖−1 ∥ (4) where W is the set of all consecutive 𝑤-point windows. B.2 Click Features Click Duration Mean and Std. Statistics of the time between matched mousedown and mouseup events: ¯𝑑click = 1 𝑛𝑐 ∑︁𝑛𝑐 𝑗=1 (𝑡 up 𝑗 − 𝑡 down 𝑗 ), 𝜎click = std({𝑡 up 𝑗 − 𝑡 down 𝑗 } 𝑛𝑐 𝑗=1 ) (5) Automation APIs produce unnaturally fast (<10 ms) and uniform click durations, while human clicks show wider variance (𝜎 ≈ 30 ms) centered around 100–120 ms [46]. B.3 Timing Features Mouse Event Rate. The frequency of mousemove events: 𝑟 = |mousemove|/𝑇session, measured in Hz. Human interaction produces dense event streams (10–50 Hz), while automation APIs generate sparse, programmatic events [47]. Inter-Event Entropy. Shannon entropy of the distribution of interevent time gaps across all event types: 𝐻evt = − ∑︁𝐾 𝑘=1 𝑝𝑘 log2 𝑝𝑘 (6) computed over 𝐾 = 20 bins of inter-event gaps. Higher entropy indicates more varied timing, characteristic of human interaction. Inter-Action Gap Variance and Bimodality. The variance of gaps between action events (click, keydown, submit) captures timing regularity. Bimodality is measured as the fraction of gaps exceeding a burst threshold: 𝛽 = |{Δ𝑡𝑖 > 𝛿burst}| |{Δ𝑡𝑖 }| , 𝛿burst = 1000 ms (7) Action Burst Ratio. The complement of bimodality: the fraction of inter-action gaps below the burst threshold: 𝑟burst = |{Δ𝑡𝑖 < 𝛿burst}| |{Δ𝑡𝑖 }| (8) Agents exhibit high burst ratios due to rapid-fire actions during the “act” phase of their pause-think-act cycle. Time to First Action. The delay 𝑡first_action −𝑡first_event captures the “page read time” before the first interaction. Typing Speed Mean and Std. Statistics of inter-keydown intervals. Human typing shows high variance (𝜎 ≈ 55 ms) reflecting natural motor variability, while automation produces uniform timing. B.4 Agent-Specific Features Teleport-Click Ratio. The fraction of clicks preceded by cursor teleportation: 𝑟_tc = min 1, 𝜏/𝑛_clicks)
   - would likely do event driven sampling instead of polling (similar to choudhary). stream all events in a jsonl type of file
   - browser backing counts as an additional page count
   - inactive time counts towards session time
   - agent inference time is part of session
   - a paused session can occur for all human, agent, and bot sessions. it stops the recording timer and doesn't allow for any webpage interaction, but the user can view the telemetry. no samples can be taken at this time. when the user resumes a session, event driven samples are taken again from the recorder's timestamp. this is different from agents handing off to humans; this is an experimental session and cannot be used as research data, so this mode should be allowed only in private sessions. there is still continuous telemetry sampling whenever an agent hands off to the human, so that the human can observe the differences. 

2) I would like the UI to appear darker whenever the current mode is not human mode for the webpage itself, with a translucent modal stating that the current session is in bot/agent mode. it would be good if the webpage was sandboxed into its own environment and the user could click a stop/pause/return to human button. the agent/bot will need its own mouse, and i'm not sure if that is technically feasible to have one sandboxed webpage embedded within the main webpage where only the agent and bot can react to just the sandbox, and one main webpage where the human can decide the control flow.
   
   There should be a row or column of options to the side that state all the control flow options and can select it. Another idea is that if the user presses the Escape button, they pause the webpage shopping state and enter a state that allows them to change the control flow. 
   
   I'm not entirely sure how spectator movements will be unaccounted, but if we can create separate cursors and keyboard generated events by ourself (without the user), then maybe we can store event data in 3 separate profiles: human, agent, and bot. although, i imagine if we did it like this, then there would be no point of the classifier. i guess we could potentially separate data into the 3 profiles and aggregate accordingly to the classifier (for example, in bot mode only take data that the bot generated and no data/artifacts from the human or agent, but don't explicitly reveal to the classifier that this was a bot's data). I'm not sure if this fully makes sense, so it'll probably need some clarifying.
   
   pausing prohibits further actions from taking place. all actions that have already taken place by the time the pause event registered will finish to completion, but no new events can take place.
   
   i am not sure if this will work with $20 budget; hopefully if we can use an openrouter API key for $10 and then some serverless function between the frontend and DB it can operate pretty cheaply.
3) let's table this for now and worry about data collection once our prototype is built out
4) is this section about how we use data to train the ML model we use to classify who is using the website? if so, let's table this for now
