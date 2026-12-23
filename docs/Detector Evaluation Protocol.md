# Detector Evaluation Protocol
[[Project Spec v2]] · [[Telemetry Specification]] · [[Research Data Policy]]

**Deferred until after the prototype.** This covers future model training, validation and the decision to release predictions.

## Preserve these boundaries now

Maintain one observable feature pipeline for human, scripted bot and LLM agent. The controller stores actual operator, segment times, condition, live or recorded status and task outcome separately. Use these for display and later scoring. Only allowlisted numerical behavior features reach a future classifier. Exclude mode, run identifiers, transport, planner logs, UI labels, catalog IDs and task answers.

Use descriptive statistics and deterministic explanations now. No fabricated confidence scores. A human-like agent remains an agent. Mark illustrative traces separately. Mixed private sessions can compare labeled segments and cannot enter research datasets.

## Revisit later

- Define trustworthy labels, minimum usable sessions and exclusions. Separate participants, repeated runs and related task variants between training and evaluation.
- Test whether browser environment or transport explains apparent differences. Compare humans and scripts under matched conditions before claiming generalization.
- Fit any Appendix B.5 normalization on training data only. Evaluate complete and partial sessions separately before enabling one-second updates.
- Decide precision, recall, macro-F1, calibration, abstention and time-to-estimate criteria. Define when the UI must say “Insufficient evidence.”
- Report task completion separately from classification and distinguish controlled benchmark results from evidence on unseen sites.

Prototype check: changing only the operator label for an identical input trace must leave every behavior feature and summary count unchanged.
