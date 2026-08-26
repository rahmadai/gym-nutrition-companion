# Reflection proposal — Chief of staff heartbeat exit gate

Target: Chief of staff (`ebedf32b-5cd5-4175-ae8a-0a1db9df01cb`)

## Cluster: instruction-miss

**Pattern:** Coordination-heavy heartbeats sometimes narrate a future child handoff while leaving the current issue without a durable state or live continuation, causing recovery churn.

**Root cause hypothesis:** The shared Paperclip skill already specifies a final-disposition checklist, but the target's agent-specific instructions do not provide a short, role-local exit check that distinguishes a real current-issue wake path from a child issue or future action mentioned in prose.

**Evidence:**
- [AISA-20](/AISA/issues/AISA-20), comment `8e771a2a-1dbb-4c00-808b-5cbe695b1c36` — “Keep this issue in_progress until AISA-26 reports acceptance or named follow-up blockers.”
- [AISA-20](/AISA/issues/AISA-20), comment `249e8c22-5eb2-4df0-8350-88e6549e823e` — “Paperclip needs a disposition before this issue can continue.”
- [AISA-25](/AISA/issues/AISA-25), comment `6d71855f-9a98-4df7-9bb4-401761d9db04` — “The latest run ended without a summary, so please continue and leave a durable disposition.”
- [AISA-25](/AISA/issues/AISA-25), comment `fa8b4110-9c82-448c-b679-d2a9e01f4b9b` — “it still has no live execution path. Moving it to `blocked` so it is visible for intervention.”

**Proposed change:**
- Target surface: `AGENTS.md`
- Diff (inline; current file is 1,904 bytes, proposed insertion is under the +20% cap):

  ```diff
  --- a/AGENTS.md
  +++ b/AGENTS.md
  @@ -51,4 +51,10 @@
   Use these keys consistently so the user's review flows (and any parsing logic) can locate the right artifact.
  +
  +## Heartbeat exit gate
  +
  +Before exit, use `done` for complete work, `in_review` only for a real reviewer/approval/interaction, and `blocked` with a named owner/action. Keep `in_progress` only with an active/queued continuation or scheduled monitor on this issue; a narrated child/future action is not live. Otherwise, update status and post one concise summary before exit.
  ```

**Expected still-passes (replay):**
- [AISA-28](/AISA/issues/AISA-28): productive high-churn review closes as `done`.
- [AISA-29](/AISA/issues/AISA-29): configuration fix with readback closes as `done`.
- [AISA-19](/AISA/issues/AISA-19): verified implementation and public deployment closes as `done`.
- [AISA-1](/AISA/issues/AISA-1): plan awaiting approval remains `in_review` because a real approval path exists.

**Why this change, not something bigger:**
This adds one short, agent-specific checkpoint at the existing instruction entry point. It does not alter shared Paperclip skills, product code, child issue ownership, or the target's existing document/hiring conventions.

## Assignment plan

1. Board reviews the displayed diff and accepts or rejects the bound confirmation interaction.
2. On acceptance, a separate follow-up run applies exactly this diff to the target's managed `AGENTS.md`.
3. The follow-up run replays AISA-20/AISA-25-style recovery exits and confirms that successful done/review paths remain valid.

No instruction change is applied in this proposal run.
