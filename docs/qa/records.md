# Records: interaction log

Checked on the dev site (`/docs/components/<slug>`) with Playwright in Chrome at 1440, 390 and
320 px, light and dark, plus Story and browser tests. Each line: what was tried, what happened, the
fix with file:line. Line numbers are as of this branch.

## Data Grid (`table`)

- Click a cell, arrows, Enter on a select, Escape: worked; focus came back to the cell.
- ArrowRight into Assignee and Labels: the grid scrolled 560 px and the focused cell sat under the
  sticky title, so it looked blank. Fixed: the viewport's scroll padding clears the frozen columns
  and the header (`src/kit/Table.ts:970`). Re-checked: the last column's cell ends inside the viewport.
- Shift+Arrow and Shift+click: nothing; no cell ranges. Added ranges with a tinted fill, mouse drag
  across cells, and a footer that counts cells and sums numbers (`Table.ts:480`, `:548`). Re-checked:
  "3 cells", "4 cells · Sum 11 · Average 2.75"; a 3×3 drag copies three lines of TSV.
- Mod+C copied one formatted cell ("Dec 4"). Now copies the range as TSV that pastes back: labels for
  choices, ISO dates, raw numbers. Clipboard read back `2026-12-04\n2026-12-11\n2026-12-03`.
- One value pasted over a range changed only the first cell. Now fills the range; a value that isn't
  valid for a column (a number into a date) is skipped (`Table.ts:2009`). Mod+X cuts.
- Fill down: missing. Mod+D fills from the range's top row, or from the row above (`Table.ts:1767`).
  Re-checked: Dec 6 became Dec 3.
- Bulk edit: Enter on a three-row Status range, type "Done", Enter: all three became Done. Selected
  rows work the same way with every editor, not only shortcut fields (`Table.ts:1511`).
- Undo: missing. Mod+Z and Mod+Shift+Z (and Undo and Redo in the footer) send batches again as new
  requests; a cell changed since is left alone (`Table.ts:1485`). Re-checked paste, undo, redo.
- Moving columns: missing. Drag a header, or Alt+Shift+Arrow on one; asks with `RequestedView`
  `order` (`Table.ts:2082`). Re-checked: Priority dropped before Status; Status moved right.
- Freezing: the title only. `freezable` adds "Freeze up to here" and "Unfreeze columns"; `frozen` is
  part of the domain's View. Frozen fields stop sticking in a container under 560 px
  (`Table.ts:2074`, `:2285`). Re-checked at 1440 (Status stays) and 390 (it scrolls).
- 390 and 320 px: the title column narrows to 45% of the grid (`titleWidth`).
- 5,000 rows (`www/src/examples/table/large.ts`): scrolling, sorting and keys stay responsive.
- Refusal: the CRM example refuses lowering ARR; the old value came back with a toast.
- Tests: `test/table.test.ts` "Table ranges, fill, undo and columns" (6 tests);
  `test/browser/grid-ranges.browser.ts`.

## Table (`data-table`)

- Loaded at 1440 and 390: caption, row headers and empty state render, no console errors. No change.

## List (`list`) and Peek (`peek`)

- Loaded at 390 with no console errors. j/k, Space and Escape are covered by
  `test/browser/list-triage.browser.ts` and the Peek tests. No change in this pass.

## Record Detail (`detail`)

- No way to step to the next record. Added `position` (index, count, neighbours) with ↑ and ↓
  buttons (40 px on touch) and j/k outside text fields, each emitting `RequestedOpen`
  (`src/kit/Detail.ts:687`). Re-checked: 3 of 12, then 4, 5, and back to 2; the buttons disable at
  the ends.
- Activity had no place of its own. Added an `activity` slot under the body, hidden when empty
  (`Detail.ts:898`). New example `www/src/examples/detail/stepping.ts` with an Activity feed.
- Breaking: every `Detail` caller adds `RequestedOpen`; templates, blocks and tests are updated.
- Test: `test/detail.test.ts` "Detail stepping".

## Fields (`property`)

- The item promised editing, but it's the value display; editing lives in Record Detail and the
  Data Grid. Description corrected in `scripts/catalog.ts`; new examples for every kind and for
  empty values.

## Gallery (`gallery`)

- New examples: covers drawn inline (no image files), small cards, empty. A card without a cover
  shows its initial. Clicking a card opened it ("Opened Halcyon Health"); Tab moves card to card.
  390 dark: one card per row, no overflow.

## Calendar (`calendar`)

- Dragged "Bulk move" from the 9th to the 16th: moved. Alt+Right on a chip: moved a day, focus
  stayed on it. 390 px: a dot per record and an agenda below.

## Timeline (`timeline`)

- Alt+Right moved the end a day; Shift+Right moved the bar a week. Earlier, Today and Later work.
  Pushing a target past March was refused and the bar stayed at Mar 26.
- Bars ignored their choice's tone. Now tinted with a stripe (`src/kit/Timeline.ts:370`).
- New example `www/src/examples/timeline/demo.ts`: a roadmap with a milestone and a dependency.
- `test/timeline.test.ts` follows the new "no dates. Press an arrow key to schedule it" label.

## View Toolbar, Field Editor and Form View: browser pass

- View Toolbar: double-clicked the active view, typed "Hot pipeline", Enter: renamed, focus back on the tab. Sort opened the stack panel (field, direction, move, remove, Then by, Clear sort). The filter-groups example shows "Owner is Ana Ruiz" and a dashed "Any of (Stage is Won, Amount >= $50,000)" group: 2 of 8 records. 390 px: the bar wraps, no overflow.
- Field Editor: Enter in the last choice added a new one and focused it; Backspace on it removed it.
- Form View: choosing "Something's broken" revealed "Steps to reproduce" and "Which browser?". Submitting empty listed 3 errors and focused the first. Two fixes: "Something's broken" overflowed its 124 px card, now cards are at least 168 px and labels wrap (`src/kit/FormView.ts:684`); the summary read "What do you need help with?: Choose an answer", now a question keeps its own mark (`FormView.ts:332`).

## Notes from the Board, Calendar, Gallery and Timeline pass

### Board (src/kit/Board.ts)

Tried in Chrome via Playwright (scripts in scratchpad/rq/board/board1-4.mjs), 1440px, demo page:
- Mouse drag Todo card -> In Review (real pointer moves): moves, count updates. OK. (Playwright `dragTo` is too fast to start an HTML5 drag; not a bug.)
- Mod+ArrowRight on focused card: card moves to next column, focus follows. OK.
- Alt+ArrowDown in demo: nothing. The demo lacked `reorderable`. Fixed: demo sets `reorderable` and applies `RequestedReorder` (www/src/examples/board/demo.ts).
- Drag within a column (onto the third card): lands before it. OK after demo fix.
- Second drag in the same Playwright session: dragstart then dragend at once with no drop (headless drag session left over after the first drop removed its source node). Not reproduced by hand; not verified further because the dev server stalled under machine load (load avg 82).
- Missing: column collapse, WIP limits, quick add, phone layout, 40px touch targets. Added:
  - fold button on each column header (shows on hover/focus, always on touch), folded column = 44px strip with vertical label and count, still a drop target, press to open; keyboard moves into a folded column open it; Left/Right skip folded columns (Board.ts `ToggledColumn`, `columnCollapsed`/`strip` styles, `collapsed` in the model).
  - `limits` prop: header reads "4 / 3" with a warning tint over the limit; aria-label "4 of 3 cards, over the limit".
  - `quickAdd` prop: "+" opens a title field at the top of the column; Enter emits `RequestedCreate { group, title }` and keeps the field for the next one; empty Enter or Escape closes; blur keeps a typed title.
  - an empty column with `create` shows a "+ New issue" button instead of plain text.
  - root is an inline-size container; under 560px columns are `100cqi - 56px` wide with x scroll snap; add/peek buttons 40px on coarse pointers.
  - Verified in browser before the server stalled: quick add of two titles (ENG-145, ENG-146 appeared in Todo, field stayed focused), fold and unfold Done, limit label "3 of 3 cards".
- Refusal: demo now refuses closing an unassigned issue ("Assign someone before closing it."). The drag of ENG-128 to Done did not start in that run (same headless drag issue), so the rollback was not re-verified by hand; the rollback path itself is unchanged and covered by test/board.test.ts.

### Calendar (src/kit/Calendar.ts) — rewritten, not yet re-verified in the browser

Before: read-only month; no reschedule, no create, no "more" for busy days, no outcomes.
Added:
- reschedule by HTML5 drag of a chip onto a day, or Alt+Arrow on a focused chip (Left/Right a day, Up/Down a week); keeps the time of day (`onDay`); moving into another month asks for that month so the chip stays in view; focus follows the chip.
- optimistic move with `outcomes`: pending chips dim, refused chips get a red ring, a refusal line with Dismiss, an aria-live sentence and a Toast.
- `create`: each day's number is a button "New task on <full date>" emitting `RequestedCreate { values: { [dateKey]: day } }`; "+" shows on hover, always on touch; 40px day head on phones.
- `perDay` (3): extra chips fold behind "N more" / "Show less".
- `readOnly`, locked records (not draggable; reason in the tooltip), agent action `MovedRecord`, snapshot `refused`.
- Examples: calendar/usage.ts, demo.ts (due dates, weekend refused), close-dates.ts (CRM, Monday weeks, filter, busy day), read-only.ts.

### Gallery (src/kit/Gallery.ts) — rewritten, not yet re-verified in the browser

- whole card opens the record (title's ::after covers the card; link fields stay clickable above it); card focus ring via :has(:focus-visible).
- cards without a cover, or whose image fails (`error` -> `FailedCover`), show the title's initial on a tint, so rows line up.
- `size` (small/medium/large), `fit` (cover/contain), `create` (last dashed card emitting `RequestedCreate`), empty fields left off cards, title clamps to two lines, grid columns `minmax(min(100%, Wpx), 1fr)` so 320px never overflows.
- No examples folder written yet.

### Timeline (src/kit/Timeline.ts) — changed, not yet re-verified in the browser

- toolbar (`controls`, default on): range label, Earlier / Today / Later, Days/Weeks/Months; new events `RequestedRange`, `RequestedScale` (www/src/sections/Timeline.ts handles them; its own scale select removed).
- Today centers today's line (mount `RevealToday`, also on first render); outside the range it asks for a range around today.
- rows with no dates: "No dates · Schedule" (click, or an arrow key) gives a first span from today, one column long.
- Escape during a drag puts the bar back (only taken while dragging, so Escape still reaches a surrounding dialog).
- resize edges 16px on coarse pointers.
- No examples folder written yet.

### Domain
- src/domain/Record.ts: `RecordViewEvents.RequestedCreate` gains optional `title` and `values` (additive).

## Notes from the View Toolbar, Field Editor and Form View pass

### View Toolbar (filter) — src/kit/Filter.ts

Verified with Story tests (test/filter.test.ts, test/view-toolbar.test.ts: 22/22 toolbar and filter tests pass). Not re-verified in a browser: the dev server at :5461 timed out under load, then stopped (exit 143) before the new UI could be clicked through.

| Tried | Result before | Fix |
| --- | --- | --- |
| Rename a saved view | Not possible: the view menu had only Delete | View menu: Rename, Duplicate, Share/Make private, Delete. Rename turns the tab into a name field: Enter or blur keeps the name, Escape keeps the old one, empty or unchanged names emit nothing, and focus goes back to the tab. Double-clicking the active tab also renames it. `RequestedRenameView` (Filter.ts, ViewToolbar update `ClickedRenameView`/`SubmittedRename`/`CancelledRename`) |
| Duplicate a view | Not possible | `ClickedDuplicateView` → `RequestedSaveView({ view: null, label: "X copy" })`. A free name comes from `copyName` ("X copy 2"). The active view copies with its unsaved changes; any other copies as saved |
| Share or unshare a view | Not possible | `RequestedShareView({ view, shared })`, shown only with `can: ["shareViews"]` |
| Delete a view from the menu | Deleted at once, with no undo | The menu (`PickedDeleteView`) shows an inline "Delete “X”?" with Keep and Delete view, plus "for everyone" when the view is shared. `ClickedDeleteView` still deletes directly, for agents a person approved |
| Locked views: rename, duplicate, share, delete | n/a | All refused while `locked` (test) |
| Filter (A and (B or C)) | Impossible: one flat all/any list | Additive `Filter.groups` (domain Record.ts `FilterGroup`). `matches` counts each group as one condition, and an empty group filters nothing. The bar draws each group as a dashed tray with its own All of/Any of, its own "+" picker, and a × to remove it. "Add a group" sits at the end of the Filter picker. Removing a group's last condition removes the group. `isEmptyFilter`, `allConditions` and `describeFilter` are exported. The agent contract gains `AddedGroup` and `RemovedGroup`, and `group` on condition actions |
| Sort by several fields | The Sort menu set only the primary key, so later levels couldn't be seen or changed | Sort opens a panel: one row per level (field, direction with kind-aware words such as "A → Z", "1 → 9", "Old → new", move up, remove), "+ Add a sort / Then by…", and Clear sort. Picking a field already in the stack moves it to that level |
| Count wording with only groups | Said "48 records" instead of "12 of 48" | Uses `isEmptyFilter` |
| Touch | Small icon buttons | Group and sort icon buttons are 40px on coarse pointers |

### Field Editor — src/kit/FieldEditor.ts

| Tried | Result before | Fix |
| --- | --- | --- |
| Enter while typing a choice | Submitted the whole field | Enter adds the next choice below and focuses it. Backspace on an empty choice removes it and focuses the one above. Alt+↑/↓ moves the choice, and focus follows (`PressedChoiceKey`) |
| Reorder choices with the mouse | Only ↑/↓ buttons | Drag handle ⠿ with a drop target per row (`DroppedChoice`, before or after by pointer half). The handle is hidden on coarse pointers, which keep 40px ↑/↓ buttons |
| Change kind on an existing field; remove a used choice; change a relation's target or multiple; lower a rating's max | Nothing warned about data loss | `conversionNotes(draft, field)` lists what saving does ("Values that aren't numbers are cleared.", "Records set to Won will have that choice cleared.", …) in a "When you save" panel |
| Touch | Swatch and ↑/↓/× buttons were 28px | 40px on coarse pointers |

### Form View — src/kit/FormView.ts

| Tried | Result before | Fix |
| --- | --- | --- |
| Conditional questions | Not supported | Additive `FormField.when: Condition`. `shownFields(props, values)` reads the questions in order, so a question that depends on a hidden one hides too. Hidden questions aren't validated, take no answer and aren't submitted. A revealed question eases in (no motion with reduced motion). Tested |
| Phone layout | Viewport `@media (max-width: 600px)` | The root is an inline-size container; all seven queries are `@container` |
| Choice card tone dot | Inline `style="background:…"` | StyleX `toneDot` map |
| Touch targets | Chips 34px, link remove 26px, relation rows 36px | 40/40/44px on coarse pointers |

### Examples

- filter: demo (saved views wired for rename/duplicate/share/delete, `stage: "fill"`), filter-groups (new: CRM deals, a group and a 2-level sort), filter-bar (order 3), locked (new: guest view), deals.ts (new data).
- field-editor: choices (new: an inline Stage editor with colored choices).
- form-view: conditional (new: a support request whose questions depend on the kind).

### Outside my files

- src/templates/tables/pages/tables/TablePage.ts and src/templates/issue-tracker/pages/IssuesPage.ts: `RequestedRenameView` maps to their existing SaveView with the saved config; `RequestedShareView` is ignored, since they don't grant shareViews.
- www/src/sections/ViewToolbar.ts: handles rename and share.
- docs/migration.md: not yet written. New required `onEmit` handlers `RequestedRenameView` and `RequestedShareView` on ViewToolbar are a breaking change to note.

## Full-suite follow-ups

- `test/browser/calendar.browser.ts`: PageDown on a focused record did nothing, because the record's own key handler kept the key from the calendar. The record now pages the month itself (`src/kit/Calendar.ts:678`).
- `test/browser/filter.browser.ts`: Sort is a panel now; the test adds a level from "Add a sort".

## Data Grid: second pass, from review

Reproduced each from a fresh load of `/docs/components/table`, first row's Estimate cell (value 3).

1. Type 5, Enter, click the cell again, Mod+Z: the cell went empty. A second click on a focused
   text or number cell opened its editor, and Mod+Z undid the editor's text. Now a second click only
   opens pickers and toggles; text, numbers and dates edit on double-click, Enter or typing. Mod+Z in
   an editor with nothing typed closes it and undoes the grid's last change. Re-checked: 5, then
   undo to 3, redo to 5; a pasted block and a fill each undo in one step.
2. Mod+V did nothing: the grid's key handler prevented the browser's paste. Mod+V now reaches the
   browser, which fires the paste the grid reads. Re-checked: "8" into one cell; "1\n2\n4" down a
   column.
3. "not a number" pasted silently did nothing. Now the grid keeps the old value and says
   "Estimate takes a number. ENG-142 kept its estimate." in the bar, the live region and a toast;
   with several cells it applies the valid ones and counts the rest. A typed value the field can't
   take keeps the editor open with the same sentence.
4. Enter now saves and moves down a row (the last row stays), out of the editor, so Shift+Arrow
   stretches a range at once. Re-checked: "2 cells · Sum 7". The range tint is now blue, so it
   no longer reads as a hover or a selected text.
5. Slivers at the frozen edge: the frozen title and the last frozen field now draw a line and a
   soft shadow, so what scrolls beneath reads as beneath. A column partly scrolled under the edge
   still shows its visible part; snapping columns to the edge was tried and dropped, because it
   pulled the scroll position away from where code and people put it.
6. The editing example's "Try an estimate of 13" sat in a status region from page load. It's now a
   plain hint ("Estimates above 8, and closing an unassigned issue, are refused in this example."),
   and the status region speaks only after an edit.
7. Rows are 40 px on a touch screen (measured once on the client), 32 px otherwise; `rowHeight`
   still wins. Re-checked at 390 px with touch: rows measure 40.
8. Clicking a row number put focus on the scroll container. It now focuses the row's first cell;
   the checkbox beside it selects.

Tests: `test/browser/grid-ranges.browser.ts` reproduces 1 to 5 with real keys and the real
clipboard; `test/table.test.ts` covers Enter moving down, the second click, the row number and
Mod+Z from an editor. `test/browser/grid-triage.browser.ts` follows Enter moving down.
