# QA log: foundations

Items: app-setup, app-bootstrap, themes, controls, layout, button, button-family, form-controls,
status, glyph, callout, states, copy-button, checkbox, switch, radio-group, segmented-control, kbd,
badge, dialog, menu, sheet, toast, popover, picker, command-menu, app-shell, nav, page-header, tabs,
route-nav, account-menu, search, breadcrumbs, compact-dashboard, compact-page-header.

Method: Playwright against the docs pages (Chrome), at 1440 and at 390 with touch, light and dark.
Each entry lists what was tried, what happened, and the fix.

## form-controls (Input, Select, Textarea, FormField)

| Tried | Result | Fix |
| --- | --- | --- |
| Hover an input | Border didn't change | Hover darkens the hairline a step, except while focused, invalid, read-only or disabled. `src/FormControls.ts` control `borderColor` |
| Click into an input | Border to text color, 3px halo at 8% of the text color: hard to see in dark | Halo uses the focus ring color at 24%. `src/FormControls.ts` `boxShadow` |
| Submit empty, then focus the invalid field | Red border and red halo; error announced through `role=status` | — |
| Read-only field | Looked identical to an editable one | Recessed fill (`color.raised`) and a quiet hairline; focus still shows the ring and the text border |
| Disabled field | Only 60% opacity; cursor `default`; hover still changed nothing | Recessed fill, muted text, `not-allowed` cursor, no hover |
| 390px with touch | Fields 36px tall | 40px on coarse pointers, 16px text so phones don't zoom |
| Tab order: name → select → textarea → submit | Correct | — |

## controls (Control Styles)

| Tried | Result | Fix |
| --- | --- | --- |
| `field.input` states | Same gaps as Input (no hover, read-only, disabled) | Same states as Input. `src/Controls.ts` `field.input` |
| Primary button hover | `brightness(1.1)` on a near-black or near-white accent: no visible change | Mixes toward the page color, so it shows in both themes. `src/Controls.ts` `button.primary` |
| Secondary and ghost hover while disabled | Hovered anyway | `:hover:not(:disabled)` |
| Focus ring | Accent color, unlike every other control | `color.focusRing` |
| Touch | 28–32px targets | 40px on coarse pointers |

## checkbox, switch, radio-group, segmented-control

| Tried | Result | Fix |
| --- | --- | --- |
| Read-only (a setting only an admin can change) | Not supported: the kit's `readOnly` wasn't passed through | `readOnly` option on all four; default cursor and no hover halo while read-only. `src/Checkbox.ts`, `src/Switch.ts`, `src/RadioGroup.ts`, `src/SegmentedControl.ts` |
| Press just beside a 16px box | Missed | An invisible 8px margin around the box (`::after`) takes the press |
| 390px with touch | Rows 28px, segments 32px | Rows 40px and segments 40px on coarse pointers |
| A long segment label in a narrow control | Cut with an ellipsis, no way to read it | `title` on each segment |

## command-menu

| Tried | Result | Fix |
| --- | --- | --- |
| Type “gtr” for Go to roadmap, “chst” for Change status | Nothing: only whole substrings matched | Loose matching: each letter starts a word or follows the last match. Scores: start of label > word start > inside a word > letters in order. `fuzzyMatch` in `src/kit/CommandMenu.ts` |
| Type “ana” | Would have matched chANge stAtus with plain subsequence matching | Letters must start words or continue a run, so it doesn't |
| Which letters matched | Not shown | Matched letters render in `<mark>`, bold |
| Search across groups | Groups kept their declared order, so the best match could sit at the bottom | While searching, the group with the best match leads; within a group, best first; ties keep the app's order |
| Reopen after running a command | No memory of what ran | `recent` prop: ids, latest first, shown under “Recent” and not repeated below; disabled, missing and page-opening ids skipped |
| App results arrive and push the highlighted row out | Enter ran a command no longer listed | The highlighted row falls back to the first runnable one still listed (`activeIn`) |
| PageDown / PageUp | Did nothing | Move 8 rows, stopping at the ends |
| `loading` with results listed | No sign more were coming | A sweeping bar under the input, `aria-busy` on the list, “Searching for more…” under the rows |
| No matches | “No commands match “zzzq”” | Adds “Try fewer letters.” |
| `shortcut: false` with a trigger | The trigger still showed Ctrl K / ⌘K, which did nothing | Hints and `aria-keyshortcuts` only when the shortcut is on |
| Phone | Dialog 12vh down, key hints in the footer | 8px from the top under 640px; key hints hidden on coarse pointers |
| Escape on a page, Backspace in an empty query, focus return on close | Correct | — |
| Example “With search results” | Results appeared instantly and synchronously from the Model | Rewritten with a debounced `Query` that answers after 600ms, driving `loading` |

Tests: `test/command-menu.test.ts` “K-CMD matching”.

Choice controls, re-tested in Chrome after the fixes: a click and Space on a read-only checkbox leave
it ticked and keep focus; a click 5px beside a box toggles it; the parent box goes mixed → all on;
submitting the terms form shows the error and marks the box invalid; the “Share to the web” switch
moves at once, is read-only while saving, and moves back with the server's reason; Enter flips a
switch; arrows in a radio group skip the disabled plan and wrap; arrows in a read-only group move
focus without picking; a segmented control skips the disabled Year and wraps. Dark at 390px checked.
Examples added: `checkbox/`, `switch/`, `radio-group/`, `segmented-control/` (usage, demo and two
or three named examples each).

## dialog

| Tried | Result | Fix |
| --- | --- | --- |
| Open, Tab ×4, Escape, press outside | Focus starts on Cancel, Tab cycles Archive ↔ Cancel, Escape and outside press close, focus returns to the trigger; the page doesn't scroll under it | — |
| Alert dialog: press on the dimmed page | Stayed open (right) but focus jumped to the dialog's frame | Tried preventing the backdrop's mousedown; reverted (see “Regression” below). Left as the kit does it |
| 390px | A centered card far from the thumb | Under 640px the dialog is a full-width sheet at the bottom, rounded on top, rising in, with the safe-area inset. `src/Dialog.ts` styles |
| Form dialog | Focus starts in the email field | — |

## sheet

| Tried | Result | Fix |
| --- | --- | --- |
| Open, Tab ×12, Escape, at 1440 and 390 | Focus on Close, stays inside, page doesn't scroll, Escape returns focus to Filters | — |
| Drag a bottom sheet down 300px | Closes, focus back on its trigger | — |

## menu

| Tried | Result | Fix |
| --- | --- | --- |
| Trigger 40px from the bottom of a short window | Opens above | — |
| Trigger at the right edge | Stays on screen | — |
| Arrows, typeahead “d”, Escape | Moves, jumps to Duplicate, focus back on the trigger | — |
| Rows on a touch screen | 32px | 40px on coarse pointers; the `xs` trigger too. `src/Menu.ts` |

## popover

| Tried | Result | Fix |
| --- | --- | --- |
| Gallery preview's “Copy link” | Did nothing | Examples rewritten around a working Copy Button; `popover/` folder added with a still |
| Tab to Copy, Enter | Clipboard holds the link; popover stays open | — |
| Escape, press outside, open a second popover | Each closes the open one; focus returns to the trigger | — |
| Near the bottom edge | Flips above its trigger | — |

## picker (Combobox)

| Tried | Result | Fix |
| --- | --- | --- |
| Type “rev”, Enter | Status becomes In review, focus back on the trigger | — |
| Type “qqq” | “No matches” | “No priority matches “qqq”” |
| A property someone else owns | No way to show it locked | `readOnly` opens the list but ignores picks; `disabled` doesn't open (`aria-disabled`); agents can't pick either. `src/Picker.ts` |
| Touch | 32px trigger and rows | 40px on coarse pointers |
| Docs | Gallery only | `picker/` folder: properties panel, compact rows in a list, read-only and disabled |

## toast

| Tried | Result | Fix |
| --- | --- | --- |
| Three variants, then the same id again | Stack of three; the same id replaces, not duplicates | — |
| Swipe sideways | Not supported | Swipe past 56px or flick to dismiss; a short drag springs back; vertical drags scroll. A mount on the toast's text moves the toast through a CSS variable, then presses its close button so the provider hears an ordinary dismissal. `SwipeToDismiss`, `src/Toast.ts` |
| Undo action | Closes the toast and the app restores (“Restored 1 issue”) | — |
| Close button at 390px | 28px | Buttons are 40px tall on coarse pointers (all sizes). `src/Button.ts`, `registry/button.ts` |
| F6 on the docs page | Didn't enter the stack: the page holds several Toasters | Works with one Toaster (as in an app); covered by a browser test |

Tests: `test/browser/overlays.browser.ts` (swipe dismisses, short drag springs back, F6 in and out).

## copy-button

| Tried | Result | Fix |
| --- | --- | --- |
| Click with clipboard permission | Clipboard held the value; “Copied” appeared beside the button and pushed the row | The button's label turns into a check and “Copied” in place, at a fixed width; a hidden status announces it; it reverts after 1.6s |
| Clipboard refused | “Select the text to copy it.” | “Couldn't copy. Select the text and copy it.” in the danger color |

## tabs

| Tried | Result | Fix |
| --- | --- | --- |
| Eight tabs in a 22rem box at 390px | Tabs wrapped onto two or three rows | One row that scrolls sideways (scrollbar hidden) and fades at whichever edge hides more tabs. `src/kit/Tabs.ts` `scroller` |
| Open on a tab past the edge (“Secrets”) | Would sit off screen | `FollowSelected` mount scrolls the selected tab into view on mount and whenever the value changes |
| End / Home / arrows | Focus moves; the focused tab scrolls into view; Enter selects | — |
| Focus ring on a tab inside the scroller | Clipped top and bottom | 3px padding inside the scroller, offset by a negative margin |
| Touch | 32px tabs | 40px on coarse pointers |
| `keepMounted` Settings tab: type a name, switch, come back | Name kept, Overview shows it | — |

Tests: `test/browser/tabs-overflow.browser.ts`. Example: `tabs/overflow.ts`.

## app-shell

| Tried | Result | Fix |
| --- | --- | --- |
| Docs preview at 1440 (a 753px frame) | Shown as a phone: the sidebar hidden in a drawer, because the narrow breakpoint was 768px of frame | Drawer below 640px of frame (`NARROW`); a 753px frame keeps its sidebar. `src/kit/AppShell.ts` |
| Open the agent panel in a 753px frame | Would squeeze the page to a sliver beside sidebar and panel | Between 640 and 1023px the panel floats over the page with a large shadow (`MEDIUM`), so the page keeps its width |
| Drag the resize edge +80px; ←← on the focused edge; Home; End | 244 → 320 → 288 → 200 → 420 (limits) | — |
| Press “Hide workspace” | Sidebar hid and focus fell to the page body | Focus moves to the rail's “Show workspace”, and back to “Hide” when shown again (`ClickedSidebarToggle`) |
| Mod+\ from elsewhere | Toggles without moving focus | — |
| 390px: open the drawer, Escape | Drawer opens over a dimmed page; Escape closes it and focus returns to the Show button | — |
| Toggle buttons on touch | 28px | 40px on coarse pointers |

Tests: `test/browser/app-shell.browser.ts` (“moves focus to the button that brings the sidebar back”).

## nav (Sidebar)

| Tried | Result | Fix |
| --- | --- | --- |
| Docs preview | The sidebar stretched to 800px, so counts and badges sat far from their labels | `nav/` folder: a 260px sidebar on the app background, with teams, a five-level page tree and a status line |
| Keyboard: ↓ → → ↓ ← ← End Home, typing “d” | Moves, opens, goes to the parent, jumps, typeahead lands on Design | — |
| Alt+↑ on the last page | Moved before Meeting notes; focus follows the row | Demo note said “to the top level” for a reorder; it now names the sibling (“before Meeting notes”) |
| Alt+→ then Alt+← | Into Handbook, then back out | — |
| Drag Meeting notes onto the middle of Engineering | Nested under Engineering, at level 3 | — |
| Shift+F10 on a page, ↓, Enter | Actions menu opens on Rename, Move to trash runs, focus back on the row | — |
| Five levels deep in 260px | Every label fits; indentation stops growing after level 5, so deeper pages stay readable and `aria-level` still says the depth | — |

## account-menu

| Tried | Result | Fix |
| --- | --- | --- |
| Gallery: pick “Acme Labs” | Only a note; both workspaces showed the same “A” mark, so they looked alike | `account-menu/` folder: the demo really switches (trigger, check and status update), with distinct marks |
| Telling similar workspaces apart | Name only | `detail` on a workspace: a quiet line under its name (“Team plan · 12 members”). `src/kit/AccountMenu.ts` |
| Many workspaces | The menu grew past the screen | The menu scrolls inside `--available-height` |
| ↓↓ Enter on Halcyon Health | Switched; trigger reads “Halcyon Health, account menu”; focus back on it | — |
| 390px | Menu flips above the trigger and fits | Rows and trigger 40px on coarse pointers |
| No workspace (a personal assistant) | Button shows the person; no Workspaces group | Example `person-only.ts` |

## search

| Tried | Result | Fix |
| --- | --- | --- |
| Catalog promises “recent searches” | Not built: an empty field showed only a hint | `recent` prop: up to five, blanks and repeats dropped, listed as combobox options before anything is typed. ↓/↑ move, Enter or a click searches again (`ClickedRecent`). `src/kit/Search.ts` |
| Type “sign”, ↓↓, ↑ | Active row follows; `aria-activedescendant` set | — |
| Enter on a result | `RequestedOpen`; demo says “Opened “Onboarding emails go out twice”” | — |
| “zzqq” | “No results for “zzqq”. Search only shows what you can open. Try other words, or every source.” | — |
| Escape | Clears the field, focus stays | — |
| Ask AI, then Stop | Busy while streaming; stopped answer keeps its text with “Stopped before the end.” | — |
| Clear the field after searching | Recent list showed an empty row | Demo only records searches with words; the component drops blanks too |
| Docs | Gallery only | `search/` folder: demo with recent searches kept by the app, and usage |

Tests: `test/search.test.ts` (“lists recent searches in an empty field…”).

## themes, app-setup, app-bootstrap (switching light and dark)

| Tried | Result | Fix |
| --- | --- | --- |
| Pin dark with `<html data-scheme="dark">` (base.css) in a `createApp` app | No effect: the app's root set `color-scheme: light dark` itself, and the nearest scheme wins. A person's pick couldn't stick without re-rendering the root | The root sets no scheme unless the theme pins one; `createAppTheme({ scheme: "system" })` leaves it out too. `src/app/createApp.ts`, `src/AppTheme.ts` |
| Reload with a saved pick | Nothing restored it before paint | `schemeScript`: a one-line head script that applies the saved pick from localStorage before the first paint; ignores junk values |
| Switch while controls have color transitions | Borders and fills would fade between schemes | `ChangeScheme` sets the pick, saves it, and holds transitions for two frames (`data-scheme-changing` in base.css) |
| Pick System again | — | Removes the pin and the saved value |
| Docs | usage showed only `createAppTheme` | Themes usage adds the appearance picker and `ChangeScheme`; App Setup usage says where `schemeScript` goes |

Tests: `test/browser/scheme.browser.ts`, `test/app-theme.test.ts`. Migration noted in `docs/migration.md` (“Foundations pass”).

## states (Empty State, Skeleton, Error Banner)

| Tried | Result | Fix |
| --- | --- | --- |
| Error banner at 300px | Sentence squeezed into a narrow column beside its button | The banner wraps: the actions drop under the sentence, aligned to the end. `src/kit/States.ts` |
| Failed → Try again | Skeleton while retrying (`aria-busy`), then the banner again; announced as an alert | — |
| No access → Request access | Announced politely (status), neutral tone, says who to ask | — |
| Empty → Run now | Empty state names the next action | — |
| Docs | Gallery only | `states/` folder: one panel cycling loading, empty, failed and no access, with working actions |
| App Bootstrap sign-in: submit empty, then a bad email | The browser's own bubble, no inline error | Not fixed here: the sign-in form belongs to the Sign-in item (another family) |

## button, button-family

| Tried | Result | Fix |
| --- | --- | --- |
| Tone grid at 390px | The 5-column grid ran off the stage | A row per emphasis that wraps under its label. `button-family/demo.ts` |
| Buttons on touch | 28–32px | 40px on coarse pointers (44px for `lg`), both Button and the registry button |
| Loading example | Disabled, `aria-busy`, says “Publishing…” | — |

## badge, kbd, callout (Alert), glyph, status

| Tried | Result | Fix |
| --- | --- | --- |
| Docs | Gallery only, no Usage | Folders with usage and examples: badge tones, counts (99+ with an `aria-label`), dots; a shortcut list with sequences and chords, Mac and other platforms; information and a failure; issue glyphs; run statuses and notices |
| Kbd on Windows | `mac` is true by default, so other platforms see ⌘ | Not changed (it would change every caller's output); the platforms example shows passing `mac` from `isMac()` |
| Notices | Danger is an alert, the rest polite | — |

## breadcrumbs

| Tried | Result | Fix |
| --- | --- | --- |
| Five visible steps at 390px | Ran off the right edge: every step kept at least 64px | Steps shrink to `min(64px, 12vw)` on narrow screens. `src/kit/Breadcrumbs.ts` |
| Steps on touch | 26px | 36px on coarse pointers |

## route-nav (Route Tabs)

| Tried | Result | Fix |
| --- | --- | --- |
| Five links in 18rem | Wrapped to two rows | One row that scrolls; the current page scrolls into view on mount and when it changes (`RevealCurrent`). `src/kit/RouteNav.ts` |
| Links on touch | 32px | 40px on coarse pointers |

## page-header, compact-page-header, compact-dashboard, layout

| Tried | Result | Fix |
| --- | --- | --- |
| Long title in a 26rem column | Wraps in balanced lines; actions move under it | — |
| Compact table | No accessible name | `label` on `DataTable` (`aria-label`). `src/compact-dashboard/collection.ts` |
| Filter by Failed, Reset | One row, then all three; Reset is disabled while showing All | — |
| Docs | Gallery only | Folders: a workflow header with breadcrumb, status, facts and actions; an environment header; a production runs dashboard; a small app frame |

## Not fixed

- **Sign-in form validation** (seen through App Bootstrap): an empty or malformed email gets the browser's bubble, not an inline error. The form belongs to the Sign-in item.
- **Kbd's `mac` default** is true, so other platforms see ⌘ unless the caller passes `isMac()`. Changing the default changes every caller's server output; left for a decision.
- **Popover on phones** stays anchored (at most 92vw wide) rather than becoming a sheet; Dialog and Command Menu adapt.
- **Overlays on route change**: Dialog, Sheet and Popover are controlled, so the app closes them when its route changes (clear the open flag in `ChangedRoute`, or in `restore` for Back).
- **Sidebar indentation** stops growing after level 5; deeper pages read by `aria-level`.
- Per the owner's load rules, typecheck, the full browser suite, registry generation, consumer, build and previews were left to CI. Lint and the unit and browser test files for each touched component pass locally.

## command-menu, second pass (review)

| Tried | Result | Fix |
| --- | --- | --- |
| “With search results”: type “om”, “platform” | “No commands match”: people came only from the pretend server, so its delay (or a failed fetch) left the hint untrue | People live on “Assign to…”’s page with their team as a keyword; from the top a search reaches them with their path: “om” → “Assign to › Omar Haddad” first, “platform” → the runbook, then Omar and Tomás. The server now searches documents (“roadmap” → Roadmap 2027 after the loading bar). Hint: “type “om”, “platform” or “roadmap”” |
| Enter on “Assign to › Omar Haddad” | “Ran “Omar Haddad”” | — |
| “asgn” | Nothing: only word starts matched | Letters in order inside words match too (`loose` in `src/kit/CommandMenu.ts`), highlighted (“[As]si[gn] to…”), ranked below every word-start match (which never scores under 15; loose ones top out at 14). Letters spread past three places each don't match |
| “chst” after the change | Change status… still first, with its page's commands under it | — |

Tests: `test/browser/command-menu.browser.ts` (“finds commands on inner pages from the top, and letters inside words”), `test/command-menu.test.ts` (asgn ranges, ranking).

## Regression: canvas step removal (review)

`test/browser/canvas-step-controls.browser.ts`, “keeps a protected step selectable and a sibling movable”, failed on this branch in most runs at “the sibling can still be removed”.

| Checked | Result |
| --- | --- |
| Which step the confirmation held, and its button | “Delete “4. Write record”?”, confirm enabled, one dialog open, focus on it: the right step, not the protected one |
| Did Enter click it | No click reached the button on failing runs; Menu sizing and ConfirmDialog weren't involved |
| Bisect, 4–6 runs each | main's Dialog: 4/4 pass. This branch's Dialog: 2 of 4 runs failed. Only the backdrop mousedown handler and `data-dialog-backdrop`: 1 of 4 failed. Only the phone-sheet styles: 6/6 pass, then 3/3 more |
| Cause | The `mousedown` handler `KeepLayerEscape` added to keep focus off the dialog's frame. Cancelling a mousedown on the backdrop fights the kit's own press and focus tracking, and the following Enter didn't activate the button. Adding any event listener to trace it made it pass, so the timing was this fragile |
| Fix | Removed the handler and the attribute; the dialog keeps its phone-sheet styles. `src/Dialog.ts` |

The test keeps the reviewer's change: it looks the confirm button up after focus enters the dialog and checks its text is “Delete”.
