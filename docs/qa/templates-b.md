# QA: Templates B

Workflow Builder (`automation-builder`), Coding Agent (`coding-agent`), Team Assistant
(`team-assistant`) and Bot Console (`bot-console`). Each walked as a person would, by real clicks,
typing and keys in Chrome through Playwright, at 1440 and 390 (touch), light and dark, on the
template's full preview (`/blocks/<slug>/preview`) and through its real browser entry (`main.ts`
loaded on a blank page). Scripts kept outside the repo.

## Shared to all four

| Tried | Result | Fix |
| --- | --- | --- |
| Open any template a day after the sample data was written | runs, messages and memories dated "Nov 30" while new ones read today, so the demo looked stale and out of order | sample times written against `sampleNow` go through `fresh()`, which moves them to sit as far before `clockStart` (when the page loaded); roots start their clock at `clockStart` (`shared/clock.ts`) |
| Times in run history and versions | pinned to UTC ("11:26 AM UTC" at 3:26 local) | `timeZone`, the person's zone read once at load, replaces `"UTC"` |
| Screen reader on a sidebar count of 1 | "Run history 1 items" | singular label (`shared/Frame.ts:188`) |
| Browser entry | hand-built Layers; coding agent and bot console mounted the agent confirmation dialog inside the root, the other two not at all | each `main.ts` is `createApp({ routes, auth: false, agent: { allow, tasks }, title, page })`: router, fetch, agent tools, offline notice and one confirmation dialog; the roots no longer mount their own. Checked by loading each `main.ts` on a blank page and following links on the browser router |
| Template page, "Run it" and backend copy | said the root "takes only its route, so a sign-in gate can wrap it later" | says sign-in is off and is turned on in `main.ts` (`www/src/Starters.ts`) |

## Workflow Builder

| Tried | Result | Fix |
| --- | --- | --- |
| All workflows → New workflow | draft opens on its trigger with the picker focused | — |
| Type "new form", Enter; choose form; Find records | three sample records, first chosen | sample day labels follow the clock (`domain/Apps.ts:85`) |
| "+" after the trigger, type "channel message", Enter | opened Team Chat (its description matched) instead of picking the event | when the search names an event and no app by name, events list first (`kit/StepPicker.ts` `groupsOf`) |
| Step with no account (Sheets) | account select drawn blank: its only option was a disabled placeholder | no select when there's nothing to choose: label, "No Sheets account yet. Connect one to use this step." and Connect (`kit/Mapper.ts` account block) |
| Step whose only account is expired (Mail) | select blank, no placeholder | placeholder options carry `selected`, so "Choose an account…" shows (`kit/Mapper.ts` three placeholders) |
| Connect Sheets inline | "Connecting…", then the new account chosen and the fields appear | — |
| Map Message: type, Insert data, type "name", Enter, type, insert Company, Tab | pills in place, "Sample: New lead: Iris Morrow from Halcyon Health" | — |
| Test step; Test again | "Tested", output listed | — |
| Add Filter, rule from data, "is more than", 50, test | passes; canvas title "Only continue if Company size is more than 50" | — |
| Add Paths between the filter and the message step | the message step hung below the branches, joined to neither | steps after a new Paths step move into Path A (`WorkflowPage.ts` `PickedStep`) |
| Publish with Path A empty | dialog lists "Path A · Add a rule"; Open did nothing (it sent a step id) | Open selects the path (`WorkflowPage.ts` publish dialog) |
| Publish and details dialogs | body text and fields flush against the dialog edge | wrapped in `DialogBody` with a stack gap |
| Publish and turn on | "v1 is live", switch on | — |
| Test workflow | run history opens on the new run | — |
| Run detail | "1 tasks"; skipped step drawn with a Done check; "4. 3B.1. Send email" and "1. 1. New form response" in the fix list and replay menu; failed step had no input to inspect | cost says "1 task" (`services/Workflows.ts` `tasks`); Steps shows skipped and refused as themselves (`kit/Runs.ts` `toStep`); titles no longer get a second number (`kit/Runs.ts`); failed steps carry their input |
| Replay from a step → menu → step | new run, reusing earlier steps | — |
| Assistant, Build: "Also add a Task Board task for big companies" | answered "The proposals below cover that" and proposed nothing new | the sample assistant matches a named app step and proposes adding it on the path the request names, or at the end; Accept inserts it with the connected account, Undo removes it; otherwise it asks for an app by name (`services/Workflows.ts` `namedStep`, `ask`, `answer`) |
| Proposal target "Path · Large company" | clicking it did nothing | opens the path (`WorkflowPage.ts` `RequestedOpenTarget`) |
| Workflows list | "Failed Nov 30, 13:42" | "Failed 3 minutes ago", full time on hover; empty list offers New workflow (`pages/WorkflowsPage.ts`) |
| 390, touch, light and dark | editor and setup take turns, Back to steps returns; no page overflow | Versions icon button had no name at narrow widths: labelled |

Not changed: the runs table scrolls sideways at 390 (Run History's own layout, another family).

Tests: `test/step-picker.test.ts` (event-first search), `test/mapper.test.ts` (account placeholder, no
empty select), `test/templates/automation-builder.test.ts` (failed step input, task cost, assistant
add-step proposal accept and undo).

## Coding Agent

| Tried | Result | Fix |
| --- | --- | --- |
| New session, submit empty | "Describe the change you want." under Task | — |
| Pick a suggestion, Start session | timeline streams: plan ticks, messages, tool calls | — |
| Watch the first steps | read "src/index.ts, src/routes.ts" (files not in the repo) and created `src/change.ts` with `export const enabled = true` | the sample runner reads each repository's real files (they open in the editor, unchanged) and edits the first with a believable change plus a new test (`services/seed.ts` `workingCopies`, `sampleEdit`) |
| Approve the gate (Run it) | "Run bun test" then a second "Ran bun test", and two terminal entries ("Done." then the results) | the gated step runs the tests once and carries their summary; one terminal entry (`services/Sessions.ts` `finish`) |
| Editor, Changes, Terminal, Tests, Browser panes | files in tabs, diff per file, output, results, preview | — |
| Header while the agent works | a disabled Approve with no reason | Approve appears once there's a revision; "Approving…" while it records; a tooltip when tests fail (`SessionPage.ts`) |
| Stop a working agent | no way to stop it | Stop in the header; the runner interrupts the work, marks running steps stopped and says so; a note picks it back up from the start (`Sessions.stop`, `StopSession`) |
| Message the agent on a finished revision: "Cap the page size at 100" | the note was stored and nothing happened | a note on a finished change is a request: "Fixing", then revision 2 with the edit, a test run and a reply; mid-work notes get "Noted. I’ll fold that in…" (`Sessions.note`, `revise`) |
| Open review → PR page → Approve revision | diff of both files, "Approved" | — |
| Fix duplicate reminders → Request fix | revision 2, tests pass | — |
| Times | pinned to America/Los_Angeles | the person's zone |
| 390 touch, light and dark | Timeline / Workspace toggle, gate card full width, no overflow | — |

Tests: `test/templates/coding-agent.test.ts` (new: files read and changed, one test run after the gate, a note
starts a revision, Stop and its refusal). Revision 2 landing is checked in the browser only: under the
test runner a watch that stops early keeps its subscription until the test's scope ends.
