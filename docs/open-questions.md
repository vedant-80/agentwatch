# Open architecture questions

| Decision | Evidence needed | Revisit |
| --- | --- | --- |
| When should frame delivery move off the command socket? | [Local controls](decisions/0004-control-channel.md) use five frames. Measure delay under sustained load before adopting video. | Before 18 |
| How should a user resume after a dropped connection? | Determine whether restoring store state would preserve event ordering and operator identity. Close abandoned browsers during the prototype. | Before hosted trials |
| Which hosting and model options fit the lifetime budget? | Measure browser minutes, transfer and model costs. No paid resources in the local prototype. | 23 and 27 |
| How should research data be retained and predictions released? | Explicit consent, field list, deletion policy and evaluation criteria. | 29 before uploads |
| Should the control clock start at connection or at the first navigation? | The 04 clock starts when the session is created, before Chromium launches, so launch time counts as elapsed. The architecture expects a zero clock at run start. | 11 |
| Should the session own the run lifecycle as explicit states? | 04 ends a bot run with `session.finish()` called from the fixture script. Stop and retry will need running, finished, stopped and failed states with one owner. | 20 |
| Should a closing browser block the next run? | The slot is released only after `browser.close()` resolves, so Back to human followed quickly by Run bot can briefly show "Runner busy". | 20 |
| Should `Shop` announce an order placement itself? | 07 needs an order-placed store event for the shell's objective check. Emitting from the app's placeOrder handler works; a Shop event would let a 12 store adapter subscribe directly. | 07 and 12 |
| How will AgentWatch observe arbitrary webpages? | Owner direction (2026-12-30): an extensible sandbox for any site, with live telemetry and graphs, Chairly being one task layer. Candidates: a browser extension with activeTab and content scripts, a proxied iframe, or the runner's browser. Telemetry (09–13) is being built site-agnostic so any of these can reuse it. | After 14, before 29 |
| Should purchase records require category and color? | `PurchasedItem` requires both, which suits shops but not arbitrary sites in the sandbox direction. Options: keep them, make them optional, or use a generic attributes map. | Before a second site reports orders |
| Should task criteria become serializable data? | 07 criteria are closures. Bot results (19), task selection (08) and a browser extension could need tasks as declarative data. | 08 |
| Should order records carry a run-unique key? | A self-reloading store restarts order numbers at CH-1001 within one shell run. Verdicts are unaffected, but telemetry should not key on order ID alone. | 10 |
