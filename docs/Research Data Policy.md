# Research Data Policy
[[Project Spec v2]] · [[Telemetry Specification]] · [[Agent Execution Architecture]]

**Deferred until after the prototype.** This note defines the prototype boundary and records questions for later review.

## Prototype

- Private sessions only. No contribution prompt, upload endpoint, research database or persistent participant identifier. Keep event history, segment labels and sanitized replay state temporary. Discard on reset of the experiment or closing the tab. Preserve prior runs while comparing within the same experiment.
- Local JSONL export requires explicit user action. Explain that a downloaded file remains on the device. Exclude typed content, credentials, prompts and raw form values. Use fictional checkout data.
- Live remote automation requires temporary processing by the runner. Disclose where the browser runs and which task and store observations reach the model provider. Do not promise that all computation is local. Keep event payloads, secrets, screenshots and prompts out of application logs.
- Private handoff runs are experimental. Never contribute them. Labeled playback uses separately prepared demo material.

## Revisit before research collection

Decide the opt-in wording, permitted fields, retention period, deletion process, treatment of repeat participants and whether intermediate feature summaries are necessary. Keep raw traces outside the default contribution scope. Document provider handling separately from research retention.

If introduced, request consent before recording for research, hide predictions until completion and disable takeover. Verify by inspecting outbound requests that private runs never reach a research endpoint. No collection decision is implied by this placeholder.
