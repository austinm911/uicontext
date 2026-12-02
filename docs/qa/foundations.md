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
