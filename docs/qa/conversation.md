# QA log: Conversation and Agents

Driven in Chrome through Playwright against the dev site, at 1440 and 390 (touch) wide, light and
dark, with real clicks, key presses, file pickers, paste and drop events and the clipboard. Each
line: what was tried → what happened → the fix (file:line). Scripts that drove each item are kept
beside the session's scratch notes; the behaviour they checked is covered by the tests named below.

## Agent Tools

- Two components with one `agentId` → the later one failed in its subscription, rendered nothing,
  and broke hydration of the whole page (reproduced in a server-render-then-hydrate browser test).
  Fix: the registry gives the later one `id#2`, `id#3`…, warns once naming the id, and a registry
  error never fails the component (src/agent/Agent.ts:110, src/agent/Agent.ts:452).
- Survey found real clashes on the Thread Pane page (`channel:Thread replies`) → distinct ids in its
  examples.
- A component that moves in the tree (Thread Pane switching to a sheet at 390) mounts again before
  its old self unmounts → it was stuck as `id#2` and warned. Fix: the warning waits for a move to
  finish, and when an id's holder leaves, the next in line takes the plain id back while its
  suffixed id keeps working (src/agent/Agent.ts:127, src/agent/Agent.ts:134).
- `page_snapshot` → lists the ticket with its state and only the allowed action. `page_act` set
  status → before and after returned, the pressed button followed. Same status again → "The ticket
  is already Solved." Delete (not on the allow list) → "SupportTicket.ClickedDelete isn't allowed on
  this page." Status "Escalated" → was `SchemaError(Expected …)`; now "The input doesn't fit:
  Expected …" (src/agent/Agent.ts:239).
- Docs page had no usage or examples → usage (browser entry), "Read and act like a person", "What
  agents can't do" (www/src/examples/agent-tools/).
- Tests: test/agent-registry.test.ts (suffixes, warning once, a move stays quiet, heir takes the id
  back, acting by the old id), test/browser/agent-duplicate-ids.browser.ts (server render, hydrate,
  both counters clickable and reachable by agents).

## Tool Confirmation

- Run as agent → dialog opens with Deny focused; Tab → Allow; Tab → Deny (trapped); Escape and Deny
  refuse; Allow runs; focus returns to the trigger. OK at 1440 and 390.
- Wording said "On Gallery trash (DemoTrash), action ClickedEmpty." → message tags removed; it says
  "On Refund requests. It can't be undone." for an irreversible step.
- Nothing said the step times out after 2 minutes → countdown "Denied in 1:52 without an answer"
  (src/agent/AgentConfirm.ts:220, ticking only while a step waits).
- Allow looked the same for a refund and an archive → danger tone when the step can't be undone.
- Remember checkbox said "Don't ask again this session for ClickedHide on Bin" → "Don't ask again
  for this on Quiet channels until you reload". Checked, Allow, ask again → runs without the dialog.
- The app template and a page both mounting the dialog → two modals at once. Fix: only the oldest
  mounted dialog is shown the step; the next takes over if it unmounts (src/agent/AgentConfirm.ts:105).
- Three steps at once → "2 more steps are waiting.", answered in order; outcome "Closed 2 of 3."
- The gallery demo called WebMCP, which production pages don't have → it calls the page's tools
  directly (www/src/sections/AgentConfirm.ts).
- New `AgentConfirmPreview` draws the dialog at rest for stills (src/agent/AgentConfirm.ts:470).
- Examples: a refund that can't be undone, an archive that can be remembered, several steps.
- Tests: test/agent-confirm.test.ts (time-out closes and refuses, mounted twice asks once and hands
  over), test/browser/agent-confirm.browser.ts (countdown ticks, wording).

## Thread

- Copy did nothing (left to the app) → copies the body, shows a check and "Copied", announces it.
  Clipboard read back: "Support has 12 tickets about it since Friday." (1440 and 390).
- Editing your own message was missing → in-place field; Enter saves (IME-safe), Escape cancels,
  unchanged text closes quietly; `RequestedAction` carries `body`.
- After Save or Escape, focus fell to the page body → it returns to the message row
  (src/kit/Thread.ts:332, src/kit/Thread.ts:491).
- 390 touch: every row showed 28px icon buttons → 40px on coarse pointers; own-message tools show
  when the row is tapped.
- Demo: Stop made the reply vanish → it stays, marked "Stopped", with Retry, which streams again
  (www/src/examples/thread/demo.ts).
- Branches: `branch: { index, count }` shows "‹ 2 / 3 ›" and asks for the previous or next version.
- Tests: test/thread-actions.test.ts, test/browser/thread-body.browser.ts.

## Streaming Text

- Sampled the reply 40 times while it streamed → the code block never turned back into a paragraph
  (an open fence is closed while running), flips: 0. Code blocks show their language and Copy.
- Stop mid-reply → keeps the text, says "Stopped", offers Retry; Retry restarts from "Thinking…".
- Screen readers heard "Writing" on every token → the live region holds only the end state.
- Long threads re-parsed every message per token → parsed Markdown is cached (src/kit/Prose.ts,
  Documents family, minimal change).
- Examples: a reply as it's written, waiting and how a reply ends.

## Steps and Tool Calls

- An Approval placed under a waiting step had zero width and was invisible, leaving a tall blank
  stage → the detail stretches to the step's width (src/kit/Steps.ts:94).
- Failed step → its reason shows without opening it; Retry runs it, shows it running, then passed.
- Open a step → input and result with Copy; a step with no payload is a plain row, not an empty
  disclosure.
- Examples: a coding agent's run (plan beside tool calls), a step that waits for approval.

## Conversation

- While streaming, distance from the bottom stayed 0 across 8 samples (follows). Scrolled to the
  top → stayed there over 2s, Jump to latest showed; Jump → bottom. Send while scrolled back →
  jumps to the bottom (`latest`).
- Example's send button disabled itself and dropped focus to the body → it stays enabled and
  ignores a send with nothing to send.
- 400 messages → opens at the bottom; scrolling up 60 frames, worst frame 18ms.
- Examples: following a reply, a long session.

## Composer

- Grows with Shift+Enter lines (44 → 71px at 1440; 56 → 80px at 390).
- "/te" → "/test Run the test suite"; Enter fills "/test ". "@Gr" → Grace Hopper chip.
- Enter while an IME is composing → draft kept, nothing sent.
- Picked, pasted and dropped files → three cards, and all three reach the app as `File`s, named
  again by `Sent` (they were names only before; picking also replaced earlier files).
- Busy agent → Stop replaces Send; a message sent meanwhile is queued; Escape in an empty field
  stops.
- 390: the 20px remove dot on file cards was a tiny target → 40px hit area
  (src/kit/Composer.ts:327).
- Demo stamped messages with `new Date()` in `update` → fixed times.
- Review found the sent bubble empty after "Draft the release notes", Shift+Enter, "and attach the
  changelog", a .txt and Send. Reproduced here, the bubble showed the text but on one line and
  without the file: messages had no place for attachments. Fix: `ThreadMessage.attachments` show as
  chips (kind, name, size, a link with `href`) under the text; a message with only files shows just
  the chips; a person's single line breaks are kept (src/kit/Thread.ts). The demo passes `Sent.files`.
  Re-run: "Draft the release notes / and attach the changelog" with "TXT CHANGELOG.txt 21 B".
  Test: test/thread-attachments.test.ts.
- A damaged image showed a broken-image icon as its thumbnail → it falls back to the file tile
  ("PNG"); a real image keeps its thumbnail. Test: test/browser/composer-files.browser.ts.
- New example: slash commands, files and a busy agent.
- Tests: test/browser/composer-files.browser.ts (paste, drop, send with files; slash command; IME
  Enter; Escape stops), test/browser/composer-outcome.browser.ts.

## Channel

- Sending after a dismissal blanked the timeline (demo ids repeated) → repeated ids are dropped
  (src/kit/Channel.ts:139) and the demo counts ids.
- Unread: a "New" line before the first unread message from someone else (`lastRead`,
  src/kit/Channel.ts:154). Day separators "Yesterday", "Today".
- Edit your own message: the demo didn't allow it → `can: ["react", "reply", "edit"]`. Enter saves
  ("Payments. Thanks!" with an edited mark), Escape discards. Focus fell to the body after either:
  the row's ref sat in the consumer's markup, out of the Channel's reach → focus goes back to the
  message's Edit button, a part the Channel owns (src/kit/Channel.ts:105, src/kit/Channel.ts:649).
  Test: test/browser/channel-edit.browser.ts.
- React → picker of 12, Escape closes, pick adds the chip.
- 390: every row's toolbar showed at once over names → shows on hover or tap, 40px buttons.
- Channel used `new Date()` in its view when `now` was left out → the newest message's time.

## Thread Pane

- Demo and sheet example shared agent ids → distinct ids.
- Pane width followed the viewport (42vw) → its row (`clamp(280px, 42%, 440px)`).
- A pane open at page load stole focus → moves focus only when something on the page had it.

## Reactions

- Chips and picker cells 26–36px on touch → 36–44px. Large counts read "1.2K"; the label keeps the
  exact number.
- Keyboard: Enter on "Add a reaction" opens the grid with focus on the reader's own reaction (🎉);
  → 👀, → ✅, ↓ 🤔 (six to a row), ← 💯, ↑ 👀, End 👎, Home 👍, ← at the start stays. The grid
  is one Tab stop; Enter on 🎉 took it back (2 → 1), the popover closed and focus returned to the
  trigger. Before, arrows did nothing and every emoji was a Tab stop. Fix: a mount that roves
  focus over the grid (src/kit/Reactions.ts:178). Test: test/browser/reactions-keyboard.browser.ts.

## Question

- Typed "x" in the budget, Enter → "Enter a number, like 250.", aria-invalid, focus stays; "x" in
  the email → "Enter an email address, like name@example.com."; Enter in the long note adds a line.
- Rewritten for answers that must be right: number range, email, URL, date, length and pattern
  checks shown after a try (role=alert, aria-invalid, focus back to the field); several choices;
  "Other" with a typed answer; the app settles each answer through `outcome`, and a refusal keeps
  the draft; numbers are sent without separators ("1,200" → "1200"). Examples: usage, demo,
  checked answers, several choices, states. Test: test/ask.test.ts.

## Approval

- Double click answered twice → buttons hold while the answer is sending ("Approve…"); a refusal
  shows its reason and allows another answer. 40px choices on touch.

## Artifact

- Coding agents had no code view → `Code` content with line numbers, Copy and a focusable scroll
  area. Examples: cards in a reply open the full viewer in a sheet; generating, draft, failed,
  deleted.

## Suggestions

- Examples: issue properties (pending with an alternative, applied with undo, processing) and an
  offer card with a diff. Gallery label "Triage Intelligence" → "Triage assistant".

## Agent Settings

- Edit instructions, insert "Plan" from the field menu → was glued to the word before it
  ("language.{Plan}"); a space is added on either side when needed (src/kit/AgentEditor.ts:903).
- Save → version shows changes; model select (Deep reasoning disabled with its reason); a tool an
  admin turned off is disabled with the reason; Publish → v7.
- Examples: usage, a team's support bot. Test: test/agent-editor.test.ts.

## Computer

- Take over from an offer → "Taking over…" while the app answers, then "I'm done"; hand back;
  "Take control" from a working agent asks first, Escape cancels.
- Connection lost had no way back → `reconnecting` state, `can: ["reconnect"]` and
  `RequestedReconnect`; the first try fails with "Couldn't reach the machine. Check your network
  and try again.", the second gets through. Gallery gained a "Connection lost" scene.
- Examples: taking control, losing the connection. Test: test/computer-shell.test.ts.

## Terminal and Files

- Streaming test run with ANSI colors: 34 colored spans; a `\r` progress bar shows only "100%";
  Copy puts the command and its output on the clipboard.
- 390: "Copied" overflowed the terminal and "~/billing" broke mid-word → the copy area shrinks so
  the status wraps under the button; the working directory doesn't wrap (src/kit/Shell.ts:231).
- Examples: a test run as it streams, before anything runs (loading, empty).

## Memory

- No search and no import → a search box over text, group, source and author ("calendar" → 2
  entries; "zebra" → "Nothing remembered matches “zebra”." with Clear; Escape clears and keeps
  focus), and Import notes behind `can: ["import"]`, which hands the picked files to the app.
  notes.md with two list items → two proposals "Imported from notes.md".
- Correct in place → saved; a stale revision is refused with a reason.
- Examples: a personal assistant's memory, loading/empty/locked. Test: test/memory.test.ts.

## Skills

- Search "test" → only "Fix a flaky test"; Escape clears. Import a SKILL.md → "Bisect a regression"
  as a draft to accept.
- A closed delete dialog titled itself "Delete “”?" → "Delete this skill?".
- Examples: a coding agent's skills. Test: test/skills.test.ts.

## Inline AI, AI Summary, Inbox, Agent Permissions

- Inbox, keyboard only: j and k move between rows; e marks done (6 → 5 rows), focus moves to the
  next row and "Done: Card declined when retrying payment · Undo" shows; z brings it back (6 rows);
  s opens the snooze choices with focus on "Later today"; Escape closes them and focus returns to
  the row. 40px targets on touch. Gallery gained undo of "Marked done".
- Agent Permissions (unit-tested, not re-driven by hand): long tool lists get a filter; a rule just asked for shows at once and a
  refusal reopens the form with the words kept.
- Inline AI (unit-tested, not re-driven by hand): one Keep per answer; Ctrl/Cmd+Enter keeps,
  Escape stops then discards.
- AI Summary (unit-tested, not re-driven by hand): `[n]` markers become chips once the text is
  done; one button through a run.
- Examples for all four. Tests: test/inbox.test.ts, test/rules.test.ts, test/summary.test.ts,
  test/inline-ai.test.ts.

## Not done

- Agent identity in Tool Confirmation (which agent is asking) needs the agent layer to know it.
- A screen for the actions allowed "until you reload" (the queue can list and forget them).
