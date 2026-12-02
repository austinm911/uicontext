# QA: Automation

Workflow Canvas, Step Configurator, Step Picker (new), Run History and Routines, and the Workflow
Builder template that puts them together. Tried in Chrome through Playwright at 1440, 1280 and 390
(touch), light and dark, by pointer and by keyboard alone. Scripts: `editor.mjs`, `phone.mjs`,
`mapper.mjs`, `canvas.mjs` (kept outside the repo).

## Starting point

| Tried | Result |
| --- | --- |
| Workflow Builder: "+" between steps | added an empty step; no way to choose an app or event |
| Step setup | two native selects for app and event; one text field per step; `{{form.email}}` typed raw into a textarea, chips below it; "Insert data" a native select |
| Filters, paths, loops, delays, formatters | not in the template; Canvas drew paths but nothing could add, configure or select a path |
| Accounts | the template ignored `RequestedConnect`; no expired state |
| Test a step | a fixed `{ "sample": true }` |
| Publish, versions, on and off, rename | none; status was seed data |
| Run history | replay from failed step or start; no filter, no fix, no replay from a chosen step |
| 390px | canvas then setup stacked below it in one long scroll; 28px handles and a 22px "+" |

## Step Picker (new: `src/kit/StepPicker.ts`)

| Tried | Result | Fix |
| --- | --- | --- |
| Type "send dir", Enter | picks Team Chat › Send direct message | search matches app, event and description words (`StepPicker.ts` `groupsOf`) |
| Arrow keys, Home, End, hover | active option follows; scrolled into view | `PressedKey` (`StepPicker.ts:443`) |
| Escape with text, inside an app, at the top | clears, goes back, then `RequestedClose` | same |
| Open an app with one usable event | picks it at once | `openApp` (`StepPicker.ts:406`) |
| Blocked app, blocked event | listed, greyed, with the reason; not pickable by click, key or agent | `disabled` on app and event |
| Trigger vs action | first step offers triggers only | `for` |
| 26rem frame | category chips were squashed by the flex column | `flexShrink: 0` on the search row, chips and app header |
| Loading | skeleton rows | `status: "loading"` |
| Screen reader | combobox + grouped listbox + live count | — |

## Step Configurator (`src/kit/Mapper.ts`)

| Tried | Result | Fix |
| --- | --- | --- |
| Choose what a step does | catalog in the Setup group; once chosen, a summary row with Change | `catalog`, `RequestedAppEvent` (`Mapper.ts:1578`) |
| Insert data by mouse | popover with search, data grouped by step, type and sample per row | `dataPicker` (`Mapper.ts:1186`) |
| Insert data by keyboard: type, ↓, Enter | pill inserted at the caret, focus back in the field after it | caret kept as an offset in the whole value |
| Escape in the data list | closes it | native popover |
| Type before a pill, Tab away | text kept, pill kept, one `RequestedField` | pill editor (`Mapper.ts:1281`) |
| Backspace at the start of the text after a pill; Delete before one | removes the pill | `PressedSegmentKey` (`Mapper.ts:1025`) |
| ← / → at a run's edge | steps over the pill | same |
| Pill whose step was removed | red "Missing data" pill, field error, test disabled with the reason | `broken` |
| Email data in a number field | warning under the field | `fits` |
| Text around pills | "Sample: …" with samples in place; a lone pill doesn't repeat it | `Mapper.ts:1420` |
| Select or yes/no from data | "Use custom value" ↔ "Choose from list"; leaving clears the pills | `mappable`, `ClickedCustom` |
| Filter or path rules | data, comparison, value; + And / + Or; unary comparisons hide the value; narrow panes stack each rule | `kind: "conditions"` (`Mapper.ts:1430`) |
| Expired account | warning and Reconnect; test off until it's fixed | `account.reconnect` (`Mapper.ts:1653`) |
| Trigger test | records to choose a sample from | `test.samples` (`Mapper.ts:1728`) |
| Edit after a test | "Changed since test" | `test.stale` |
| Rename, Enter / Escape / blur | saves, cancels, saves | `RequestedRename` |
| Choices that load from the account fail | "Couldn’t load the choices" with Load again | `optionsStatus`, `RequestedOptions` |

## Workflow Canvas (`src/kit/Canvas.ts`)

| Tried | Result | Fix |
| --- | --- | --- |
| Open next (bar) | walks steps and paths that need setup, skips steps turned off, unfolds folded paths | `ClickedNextProblem` (`Canvas.ts:811`) |
| ↓ ↑ Home End on a step | focus moves through visible steps | `PressedStepKey` (`Canvas.ts:758`) |
| Step menu by keyboard | Duplicate, Turn off/on, Move up/down, Delete; the trigger has none | `menuOf` (`Canvas.ts:868`) |
| Delete, Escape | confirm closes, nothing removed | — |
| Turn off | dashed card, "Off", dotted connector; label says "turned off" without its setup | `disabled` |
| Path label | opens the path's rules; shows the rule in words; amber when it has none | `RequestedSelectPath` |
| + Path | adds a path before the fallback | `RequestedAddPath` |
| Hide paths / Show 2 paths, 3 steps | folds and unfolds | `ClickedCollapse` (`Canvas.ts:829`) |
| Zoom −, 100%, + | 50, 75, 100%; buttons disable at the ends | `zoom` (`Canvas.ts:477`) |
| Needs setup at a glance | amber or red left edge as well as the badge | `cardAttention`, `cardError` |
| 390px | paths stack under each other with a left rule; cards fill the width; handles hide (the menu moves steps) | container `canvas` (`Canvas.ts:427`) |
| Touch | "+" has a 40px hit area; menu and zoom 40px | `Canvas.ts:596`, `Menu.ts` `xs` |
| Pseudo-element connectors can't take container queries in StyleX | replaced with spans | `joiner`, `stem` (`Canvas.ts:621`) |

## Run History and Run Detail (`src/kit/Runs.ts`)

| Tried | Result | Fix |
| --- | --- | --- |
| Filter chips with counts | All, Failed, Succeeded, In progress, Stopped or skipped; Select all ticks only what's shown | `RunFilter` (`Runs.ts:111`, view `Runs.ts:656`) |
| Load older runs | `RequestedMore`; busy while loading | `Runs.ts:701` |
| Failed step | its reason and its fix as a button, plus Replay from here | `fix`, `RequestedFix` (`Runs.ts:995`) |
| Replay from a step menu | with side effects asks first, naming the step | `RequestedReplayFromStep` |

## Routines (`src/kit/Routine.ts`)

| Tried | Result | Fix |
| --- | --- | --- |
| Pause, resume, edit schedule, Escape, Save waits for the preview | worked | none needed |
| 390 dark | card, results and actions wrap cleanly | — |
| Docs | no examples | `www/src/examples/routine/` (schedules, an agent's proposal) |

## Workflow Builder template

| Tried | Result | Fix |
| --- | --- | --- |
| "+" after step 2 | empty step selected, catalog open, focus in search | `Added` (`WorkflowPage.ts:490`) |
| Pick Team Chat › Send direct message | step titled, account chosen (first connected), fields shown | `PickedStep` |
| Insert Work email, type message, Test | sample input, output rows, raw JSON | `TestStep`, `Workflows.testStep` |
| Duplicate, Turn off from the menu | copy with "(copy)" after it; off step skipped in runs | `Duplicated`, `Disabled` |
| Publish with a problem | dialog lists "5B.1. Send email · Reconnect the account" with Open | `ClickedPublish` (`WorkflowPage.ts:598`) |
| Open from that list | dialog closed, step's setup open | `Selected` closes the dialog |
| Reconnect | account fixed, problem gone | `ConnectAccount` |
| Publish and turn on | v1 live, switch On, "Unpublished changes" after the next edit | `PublishWorkflow`, `Workflows.publish` |
| Switch before first publish | disabled, "Off until published" | `ToggledOn` (`WorkflowPage.ts:611`) |
| Versions | sheet with Live, publisher, time, note; Edit from here asks before replacing a changed draft | `Sheet` (`WorkflowPage.ts:860`) |
| Name or description | the title opens a details dialog | `ClickedDetails` |
| Test workflow | run opens with each step's input and output | `TestWorkflow` |
| Run history: Fix on an expired account | reconnects; otherwise opens the editor at `?step=` | `RequestedFix` (`RunsPage.ts`), `stepRoute` |
| Email me when a run fails | switch beside the tabs | `SetAlerts` |
| Filter step on the canvas | named by its rule: "Only continue if Email exists" | `canvasTitle` (`WorkflowPage.ts:322`) |
| 1440: "Back to steps" showed beside the setup | the setup panel is a container, so the query asked it | named container `editor` (`WorkflowPage.ts:202`) |
| 390 | canvas, then tapping a step shows only its setup with Back to steps; no page overflow | `detail`, `canvasAway` |
| Agent tools | add step, choose what it does, set a field, test, publish (opens the dialog), turn on or off | `agent.ts` |

## Not done

- The page bar's `sm` buttons are 32px on touch: Button belongs to the primitives family.
- Canvas zoom is three steps, not free zoom or a minimap.
- Loops run their body once against the sample, not once per item.

## End-to-end journey (`journey.mjs`, 1440, keyboard and clicks)

New workflow → trigger by typing "form response", Enter → choose the form → Find records → choose
Tomas Reyes as the sample → + after step 1, "filter", Enter → insert Company size, "is more than",
type 10 → + after step 2, "split into paths" → Path A: Work email exists → + in Path A, "add row" →
Connect Sheets inline → choose the sheet → type "Lead: " and insert Full name → Test step → + in the
fallback, "send channel" → channel, message with Company → Test step → bar says "5 steps, all set
up" → rename to "Route new leads" → Publish and turn on (v1, On) → Test workflow → the run opens,
Succeeded, each step's input and output.

| Found | Fix |
| --- | --- |
| A trigger's test button said "Test step" before its first test, and its records only appeared after | the sample list is passed from the start, empty until tested, so the button reads "Find records" (`WorkflowPage.ts` `setupOf`) |
| The chosen sample record was ignored: data pills and runs used whatever the last test found | the chosen record wins over the test's output (`domain/Workflow.ts` `outputOf`) |
