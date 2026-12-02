# QA log: Documents and Collaboration

Every item was driven in Chrome through Playwright scripts (real key presses, clipboard events,
file inputs, taps at 390px with touch, dark theme), with the app's blocks or events printed beside
the component so each result is a value, not a screenshot. Widths tried: 390, 768, 900–1280.

## Editor (`src/kit/Editor.ts`, `EditorMount.ts`, `EditorBlocks.ts`, `Blocks.ts`)

| Interaction | Result before | Fix |
| --- | --- | --- |
| Type, Enter, `# `, `- `, `1. `, `[] `, `> `, `---`, ```` ``` ```` | all convert; Enter continues lists, ends headings and quotes | — |
| Tab / Shift+Tab on a list item; empty item Enter (outdent, then text) | correct | — |
| Backspace at start of `b` in `1. a / 1. b` | becomes text, second Backspace joins | — |
| `**bold**`, `` `code` ``, `_it_`, `~~gone~~` typed inline | marks applied, markers removed | — |
| Undo ×5, redo ×3 across block operations | walks back and forth | — |
| Select text, Mod+K, type `example.com/spec`, Enter | **nothing linked**: the `type=url` form's own validation blocked submit | `novalidate`; the editor checks with `safeHref` (Editor.ts link form) |
| Mod+K, `javascript:alert(1)`, Enter | silently dropped | form stays open, input `aria-invalid`, "Enter a web or email address, like example.com." (`SubmittedLink`, `linkError`) |
| Caret inside a link | no way to see, edit or remove the link without reselecting it | link card under the caret: open (emits `OpenedLink`), Edit, Remove; Mod+K edits the whole link (`linkAt` in Blocks.ts, `caretLink` in Editor.ts, below-caret placement in EditorMount `place`) |
| Selected text while the link form has focus | selection disappears | the range stays marked (`held` while `toolbar === "link"`) |
| Remove after Escape from the link form | removed the stale range | `linkRange` cleared on submit and Escape |
| Code block: choose a language | impossible (label only) | language list in the block's corner (`codeLanguages`, `change` handler in EditorMount) |
| Enter, Enter, Enter at the end of code | added blank lines forever: no way out by keyboard | Enter after two empty lines at the end leaves the code onto a paragraph (`pressEnter`) |
| Tab in code | inserts two spaces | — |
| Paste rich HTML copied from a doc app (`<b style="font-weight:normal">` wrapper) | **everything bold** | wrapper ignored (`unbolded` in `fromHtml`) |
| Select all, Backspace, paste Markdown | first pasted line took the leftover heading's type; last line took a leftover to-do's type | pasting onto an empty line keeps the pasted blocks' types (`replaceRange`) |
| Paste HTML checklist, table, Markdown lists/quote/fence, plain lines | checklist → to-dos, table rows → tab-separated lines, Markdown → blocks | — |
| Paste a URL over selected text | links it | — |
| Paste or drop an image file | **ignored** | image block with a local preview, "Uploading…", and `RequestedUpload` for the app (`addImages` in EditorMount) |
| `/image` | not offered | "Image" block: "Choose an image" file input, "or paste or drop one" |
| Caption: type, Enter, Backspace at its start, Backspace on an empty caption, Backspace at the start of the line below | Enter would have turned the picture into text | Enter starts a paragraph; Backspace keeps a captioned picture, removes an empty one, and the line below doesn't merge into the caption (`pressEnter`, `backspaceAtStart`, `deleteAtEnd`, `setType`) |
| Paste `<img>` from a web page | alt text only | image block for `https`, app paths, `blob:` and inline images; scripts refused (`imageSrc`) |
| Slash menu: open, filter `tog`, Enter; Enter in toggle → child | correct | — |
| `@an` mention, `[[road` page link, Backspace into a mention | inserts chips; Backspace removes the whole chip | — |
| Comment on a selection | highlight and bubble appear | — |
| Escape → choose block, Alt+Shift+Down, Mod+D (with toggle children), Backspace, undo | correct | — |
| Hover "Four", drag its handle above "Hello" with the mouse, undo | the drop line shows above "Hello"; order becomes Four, Hello, Two, Three; undo restores | — |
| IME: composition steps, commit, Enter during composition, undo | composed text stays one edit; Enter confirms instead of splitting | — |
| 1,000 pasted blocks: paste, type, Enter, undo | paste 203 ms; typing 17 ms median, 20 ms p90 per key on a loaded machine | — |
| 390px touch: tap, `/` menu, select text | menu fits; toolbar 2px past the screen edge, tools 28px tall | popovers capped at `100vw - 16px`, toolbar scrolls sideways, tools 40px on coarse pointers |
| Drop line under the last block at rest | a 3px dot always visible | hidden until a drag (`styles.drop`, `display` set by the mount) |
| Dark theme, images example at 390px | readable | — |

Tests: `test/blocks-writing.test.ts` (links, code exit, language, paste onto empty lines, bold
wrapper, images, read-only toggles), `test/browser/editor.browser.ts` (Mod+K with a bare domain,
refused address, link card remove; pasted picture).

Future work: a table block (the block model has none; a pasted table becomes tab-separated
lines), resizing pictures, and embedding a picture by link.

### Second pass: the editor on a page with a command menu

| Interaction | Result before | Fix |
| --- | --- | --- |
| On `/docs/components/editor`: caret at the end, type " see the brief", Shift+ArrowLeft ×5, ⌘K | **the site's command palette opened** and took what was typed next | the editor claims Mod+K (`preventDefault`) when it links a selection or the link at the caret (EditorMount keydown); the Command Menu's ⌘K skips a claimed key (`defaultPrevented`, CommandMenu.ts subscription); after: link form focused, palette shut, `https://example.com/brief` linked |
| ⌘K with no selection in the editor, and outside it | — | the page's ⌘K, as before: the palette opens |
| `/head` Enter `Plan` typed at speed | **"/headPlan"**: the letters after Enter reached the line before the menu's edit landed | text typed between a menu pick and its edit is held and typed at the new caret (`picking` in EditorMount) |
| The same journey by real typing in a browser test (`test/browser/editor-journey.browser.ts`): link with Mod+K, a fence into code and out, `/head` to a heading, rich HTML pasted without bold, undo | passes | — |
| Global shortcuts in the kit | App Shell's skipped claimed keys; the Command Menu's and the block drag's Escape didn't | all skip a `defaultPrevented` key |

Stopping the key's propagation as well was tried: it also stopped the runtime's own handling and the
link form never opened, so the editor claims the key with `preventDefault` and listeners respect it.

## Document Blocks (`BlocksView` in `src/kit/EditorBlocks.ts`)

| Interaction | Result before | Fix |
| --- | --- | --- |
| Read-only page with a collapsed toggle: click, Enter, Tab + Space | **could not be opened**: an `aria-hidden` arrow and hidden siblings | toggles render as `details`/`summary` with their nested blocks inside; the arrow turns when open |
| Image blocks | — | `figure` with `img` (lazy, sized) and `figcaption` |
| Code block language | raw id ("ts") | language name ("TypeScript") |

## Page Tree (`src/kit/PageTree.ts`)

| Interaction | Result before | Fix |
| --- | --- | --- |
| Arrow keys, Home, End, typeahead `r`, ArrowRight opens, ArrowLeft closes then goes to parent | correct within each section | — |
| F2, select all, type, Enter | renames | — |
| F2, clear the title, Enter | **sent an empty title** | refused: the page keeps its title (`BlurredRename`/`PressedRenameKey`) |
| Drag a page onto a closed page's middle and wait | nothing opened, so its subpages couldn't take the drop | opens after 600 ms (`WaitBeforeExpand`, `CompletedHoverWait`) |
| Drag a page onto itself or into its own subpage | drop line shown, then a refused move | no drop place shown (`DraggedOver` checks `moveProblem`) |
| Drag before a sibling, inside a closed page | moves; auto-expands | — |
| 2,000-page workspace: 20 ArrowDown, expand | 15 ms a key, 66 ms to expand; menus built from one index | `childrenIndex` pushes in place, `descendantsOf`, ancestors from a shared map (was quadratic) |
| 390px, touch | rows 26px, actions only on hover | rows 40px, actions always shown without hover, 32px buttons |
| Back and forward | a half-done rename or drag came back | `restore` clears `drop`, `dragging`, `renaming` |
| Dark theme at 390px | readable | — |

Tests: `test/page-tree.test.ts` (empty title, drop refusal, hover-open and its cancel, linear menus
on a large tree).

## Page Title (`src/kit/PageTitle.ts`)

| Interaction | Result before | Fix |
| --- | --- | --- |
| Click the title, End, type, Enter | title edits; Enter goes into the body's first block (in the spec page) | — |
| Change icon, type `rock`, ArrowDown, Enter | **typing went nowhere**: focus stayed on the trigger | focus moves into the filter as the picker opens (`FocusPicker`) |
| Picker: ArrowDown into the grid, Enter; Remove; Random; Escape | picks, focus returns to the icon button | — |
| Change cover: arrow through gradients, paste an image link, refused link | swatches focusable; a non-https link is refused with a reason | focus starts on the cover in use |
| 390px: Change cover | **picker ran off the left edge** | under 480px both pickers sit as a sheet along the bottom (`styles.picker`) |
| Image cover: Reposition, ArrowDown ×2 (70→60), drag 60px (→30), Enter | moves and saves, but **focus fell to the page** | focus returns to Reposition after Enter, Escape, Save or Cancel |
| Back and forward with a picker open | picker came back open | `restore` clears `picker` and `reposition` |
| Read-only, dark theme | no controls; readable | — |

| ArrowUp on the body's first line (spec page, doc workspace) | **stayed in the body** | goes into the title, caret at its end: Editor's new `pageTitle` prop names the PageTitle, which marks its field `data-page-title`; ArrowUp from the second block only moves up a line (browser test) |

## Inline Database (`src/kit/InlineDatabase.ts`)

| Interaction | Result before | Fix |
| --- | --- | --- |
| Tab to the views, ArrowRight ×2, End, Home | switches views as focus moves; wraps | — |
| Click the title, type, Enter | **the field reopened at once**: Enter went on to click the title button that took focus back | Enter and Escape are cancelled in the field's keydown |
| Enter on the title button, type `X`, Enter; Escape | renames, focus back on the title; Escape keeps the old name | — |
| Six views in a 416px column | views fold into one menu (container query) | — |
| 390px, tap the views menu, tap "By stage" | the shown view was marked by a "✓" typed into its label | a radio group: `menuitemradio` with `aria-checked` |
| 390px touch sizes | title 30px | title 40px on coarse pointers |
| Loading and empty views | the last view stays dimmed while loading; an empty view says so and offers New ticket | — |

| 390px touch: the views menu button | 28px tall | 40px: Menu buttons with words are 40px on coarse pointers (`styles.touchTarget` in `src/Menu.ts`, a shared change) |

## Citations (`src/kit/Cite.ts`)

| Interaction | Result before | Fix |
| --- | --- | --- |
| Hover chip 2, focus it by Tab | source card shows title, where it lives and the quoted snippet; the chip's name is "Source 2: Customer interviews: onboarding (Research)", the snippet its description | — |
| 390px: tap a chip near the right edge | **card ran 135px off the screen** | under 480px the card is a strip along the bottom of the screen |
| 390px touch target | 18px chip | hit area grows to 40px on coarse pointers (`::before`), the chip doesn't |
| Unavailable source | plain named marker, "No longer available" on the card | — |
| `[n]` markers in Markdown (`CitedProse`) | become chips; markers naming no citation stay text | — |

| Hover a chip, Escape; focus it, Escape; Tab away and back | **Escape did nothing** | Escape hides the card while the pointer or focus stays; leaving and coming back shows it again (`DismissCard` mount, `:not([data-dismissed])`; `test/browser/cite.browser.ts`) |

Not fixed: a chip at the very top of a scroller shows its card clipped above. Anchor positioning
with fallbacks would fix it, but every chip shares one anchor name and `anchor-scope` isn't
available to StyleX yet.

## Markdown (`src/kit/Prose.ts`)

| Interaction | Result before | Fix |
| --- | --- | --- |
| 390px: table with four columns, long code line, long URL | table and code scroll inside their boxes; URLs wrap anywhere | (saved work) tables in a scroller, `overflowWrap: anywhere` |
| Raw HTML, `javascript:` links in pasted text | shown as text; nothing runs | — |
| Images, lists, quotes, headings in dark theme | readable | — |

## Diff (`src/kit/Diff.ts`)

The saved work added a file tree with comment counts, line comments (a `+` per line, a roving
cursor moved with arrow keys, markers with counts, a `thread` slot), paging for long files and a
collapsed "Load the diff" for huge ones, split and unified per file, and word-level changes.

| Interaction | Result before | Fix |
| --- | --- | --- |
| Three files at 760px (tree folded behind "Show files") | **every file squeezed into a 240px column**: the container query was on the container itself, so the grid never changed | the container and the grid are two elements (`fileStyles.frame`, `fileStyles.grid`) |
| Split at 1200px: word changes, `<del>`/`<ins>`, filler on the side without a line | correct | — |
| ↓ 20 more, ↑ 20 more, Show all unchanged lines | opens context; focus stays on the next "Show" button | — |
| Click a file in the tree | scrolls to it and focuses its card | — |
| Tab to a line's `+`, ArrowDown ×2, Enter | a comment box opens under the line, **focus stayed on the `+`** | the thread row takes focus as it appears (`FocusThread`) |
| `+` names | "Comment on removed line 2" on an unchanged line | "Comment on line 2", or "… of the old version" for the left side |
| Click a comment marker (2) | opens that thread, focus in its reply box | — |
| 390px | Split still pressed while every file showed one column; a solid blue `+` on every line hid the `-`/`+` signs | the layout switch hides when the files are too narrow for side by side; touch `+` marks are faint (0.3) |
| 4,800-line file; 900-line file | the first is collapsed behind "Load the diff"; the second shows 500 lines then "Show 400 more" (292 ms) | — |
| Dark theme, 390px split example | readable tints | — |

## Pull Request (`src/kit/PullRequest.ts`)

The saved work added required checks, re-run, reviewers with their state, a merge section that
lists what blocks merging, and `RequestedMerge`/`RequestedRerun` answered through `outcome`.

| Interaction | Result before | Fix |
| --- | --- | --- |
| Open PR, failing required check: read the card | "1 of 4 checks failed", failing check first, "1 thing blocks merging: The lint check failed.", merge disabled | — |
| Re-run the failed check, wait | "Running…", "1 check is still running", then "All 3 checks passed, 1 skipped" and "Ready to merge" | — |
| Squash and merge | "Merging…" (disabled), then "Merged into main just now." | — |
| Check rows | names started at different places after "Failed", "Passed" and "Skipped"; a failing check's link was gray | statuses share one width; check links are text-colored, underlined on hover |
| 390px | Re-run wrapped under the status | a grid row: status, name, then Required and Re-run |
| A draft with one check | "All 1 checks passed" | "1 check passed", "1 check failed", "1 check running", "No checks ran" |
| Draft, opening, merged, closed states | each says what happened and who did it; draft offers "Mark ready for review" | — |

| Re-run by keyboard, then the check runs | **focus fell back to the card**, and the checks folded shut once nothing failed | focus moves to the check's row, which stays and shows "Running…"; the checks stay open after a re-run (`CheckRow`, `reran`; `test/browser/pull-request.browser.ts`) |

Tests: `test/pull-request.test.ts` (singular counts).

## Comments (`src/kit/Comments.ts`)

The saved work added reactions (through Reactions), edit and delete of one's own comments with a
confirmation, refusals kept beside the box with Edit and Retry, folded long threads, and a
read-only state.

| Interaction | Result before | Fix |
| --- | --- | --- |
| Reply: type, `@mi`, Enter picks Mira Patel, ⌘↵ | posts at once (dimmed while pending), box empties, settles | — |
| Post "the password is hunter2" (the pretend server refuses it) | "Not posted: Comments can't hold passwords…" with the text, Edit and Retry | — |
| Reactions: click 👀 2 | 3, "including you", pressed | — |
| A comment with no reactions | an invisible "Add a reaction" row left a 40px gap under every comment | the button sits with the comment's tools in its header |
| Edit own comment, Escape | **focus fell to the page** | focus returns to Edit (`EditButton`); same for an unchanged save |
| Delete, Escape on "Delete this comment?" | Escape did nothing; Keep left focus on the page | Escape cancels; focus returns to Delete (`DeleteButton`) |
| Resolve the only open thread | **focus fell to the page**, and the empty state said "No comments yet" over a resolved thread | focus moves to "Show 2 resolved"; the empty state says "Every discussion is resolved" |
| Show resolved, Reopen | reopens; focus on its Resolve button | — |
| 390px, long thread | middle replies fold ("Show 7 more replies"); tools always shown without hover | — |

Not fixed: the reaction picker opens without moving focus into it (Reactions, another family);
Tab reaches the emoji.

Tests: `test/comments.test.ts` (focus after resolve and after a called-off delete).

## Activity Feed (`src/kit/Activity.ts`)

The saved work groups entries by day, folds a run of changes by one actor after three ("Show 22
more changes by Inventory sync"), shows a long history 25 at a time ("Show 25 earlier · 2,375
more"), and names agents acting for a person and the channel they came through.

| Interaction | Result before | Fix |
| --- | --- | --- |
| Day headings, one actor's consecutive entries, an agent for a person "via team chat", Restore this version | grouped and readable at 900px and 390px | — |
| Show 22 more changes by Inventory sync | opens; **focus fell to the page** as the button went | focus moves to the first entry it showed (`EntryRef`, `ClickedShowGroup.reveal`) |
| Open a group, then Show 25 earlier (×6) | **the open group folded again**: earlier entries by the same actor joined it and changed its key | a group stays open while any of its entries was opened |
| Show 25 earlier on 2,400 entries | 350 ms; focus stays on the button with the new count | — |
| Dark theme | readable | — |

## Attribution (`src/kit/Attribution.ts`)

| Interaction | Result before | Fix |
| --- | --- | --- |
| A person; an agent for a person, approved by another; a routine via the issue tracker; an integration via the API; an AI-set value | each reads as a sentence with the agent's name in the agent color | — |
| A 70-character agent name at 390px | wraps by phrase; the name truncates with its full text in `title` and in the accessible text | (saved work) |

## Sharing (`src/kit/Share.ts`)

The saved work added typed and pasted email invites as chips, suggestions from `candidates`,
roles, general access with a confirmation before widening, Copy link with "Link copied", removal
with a confirmation, inherited and locked entries, a read-only view, and a dialog.

| Interaction | Result before | Fix |
| --- | --- | --- |
| Type `not-an-email`, Enter | "“not-an-email” isn't an email address." | — |
| Type two emails separated by a comma, Enter; Invite | two chips; "Inviting 2 people…"; both join the list as "Invited" with the chosen role | — |
| Paste `lena@…; omar@…` and a line `bad@@x` with ⌘V | the two become chips; `bad@@x` stays in the field and is flagged on Enter | — |
| Type `mi`, ArrowDown, Enter; Backspace | picks Mira Patel; Backspace removes the chip | — |
| Change Ben's role | settles to "Can view" | — |
| Remove Ben, then Escape | Escape did nothing; after Keep, focus fell to the page | Escape keeps him; focus returns to his Remove button (`RemoveButton`) |
| General access → Anyone with the link | the question read "…no sign-in needed.. Continue?" | "Change to “Anyone with the link”? Anyone who has the link can open it, no sign-in needed."; Escape cancels |
| Copy link | copies the address; "Link copied" | — |
| Dialog at 390px: open, Escape | opens with focus in the search field, fits the screen; Escape returns focus to Share | — |
