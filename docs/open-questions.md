# Open architecture questions

| Decision | Evidence needed | Revisit |
| --- | --- | --- |
| How should the shell receive a remote view and send commands? | Local frame delay, bytes, spectator isolation, takeover and disconnect behavior. | After 04 |
| How should a user resume after a dropped connection? | Determine whether restoring store state would preserve event ordering and operator identity. Close abandoned browsers during the prototype. | Before hosted trials |
| Which hosting and model options fit the lifetime budget? | Measure browser minutes, transfer and model costs. No paid resources in the local prototype. | 23 and 27 |
| How should research data be retained and predictions released? | Explicit consent, field list, deletion policy and evaluation criteria. | 29 before uploads |
