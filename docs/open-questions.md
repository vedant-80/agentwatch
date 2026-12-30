# Open architecture questions

| Decision | Evidence needed | Revisit |
| --- | --- | --- |
| When should frame delivery move off the command socket? | [Local controls](decisions/0004-control-channel.md) use five frames. Measure delay under sustained load before adopting video. | Before 18 |
| How should a user resume after a dropped connection? | Determine whether restoring store state would preserve event ordering and operator identity. Close abandoned browsers during the prototype. | Before hosted trials |
| Which hosting and model options fit the lifetime budget? | Measure browser minutes, transfer and model costs. No paid resources in the local prototype. | 23 and 27 |
| How should research data be retained and predictions released? | Explicit consent, field list, deletion policy and evaluation criteria. | 29 before uploads |
| How should search, sorting and price filters choose variants? | Test a blue $129 and black $159 model against black under $150. Recommend matching all criteria on one variant and preselecting it. | 05 |
| What supplies Chairly imagery? | The fixture has one illustration. Confirm the source and local storage of product photos. | 05 |
| When does the bot move to the full catalog? | Preserve an explicitly labeled, repeatable fixture until both shoppers can use the same objective. | 05 and 19 |
| Should the control clock start at connection or at the first navigation? | The 04 clock starts when the session is created, before Chromium launches, so launch time counts as elapsed. The architecture expects a zero clock at run start. | 11 |
| Should the session own the run lifecycle as explicit states? | 04 ends a bot run with `session.finish()` called from the fixture script. Stop and retry will need running, finished, stopped and failed states with one owner. | 20 |
| Should a closing browser block the next run? | The slot is released only after `browser.close()` resolves, so Back to human followed quickly by Run bot can briefly show "Runner busy". | 20 |
