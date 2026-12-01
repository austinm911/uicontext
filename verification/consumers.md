# Consumer verification

UiContext releases have two kinds of browser evidence. The [registry fixtures](registry-consumer/cases) exercise source installed into a fresh app. The consumer journeys below exercise UiContext in the apps that use it. Record the consumer revision, UiContext pin, exercised path, and result when qualifying a change.

UiContext `42aa7d5ec3ee3170750fecb355ccb757791d09b2` passed all seven registry fixtures and fresh installs of `all` and `compact-dashboard` with `compact-page-header`. Both installs typechecked every shipped source file and built a production app. Chrome exercised native form controls with compiled StyleX in the full install and heading focus and a native table in the compact install.

UiContext `0ce98fb5069a550f2b0096b7053a62fc97309373` passed all seven registry fixtures and a fresh install of `memory` with `form-controls`. The installed source typechecked and built with compiled StyleX. Chrome exercised the compiled install and separate MemoryViewer and edit outcome regressions. Local Workerd ran the exact request-prefix helper and returned 1,024 distinct prefixes across two requests. [Web Crypto release](https://github.com/checkfu/uicontext/pull/44)

UiContext `46c6f25f666cfc3624489ad3bbac87439d321d38` passed a fresh install of `routine` with `form-controls`, 420 unit tests and 59 Chrome tests. The compiled component gallery verified refusal disables Save and that a valid preview stays with its own card and time zone in both themes. The focused Chrome fixture delivered out-of-order responses and verified that only the current accepted result enables Save. [Routine preview verification](https://github.com/checkfu/uicontext/pull/46)

## Examples

All nine apps use the shared `packages/ui` mirror. The workspace records source pins and app-specific browser evidence in its own notes. [Source pins](https://github.com/andyrewlee/examples/blob/5b04753b534464ea03e9255228b992a701f700b5/packages/ui/notes/uicontext.md) · [Examples handover](https://github.com/andyrewlee/examples/blob/c4882e1a5960bf0d8d393e63f6bd01e8def60b89/docs/handoff.md)

Examples `5b04753b534464ea03e9255228b992a701f700b5` passed a frozen install, all 31 workspace typechecks with no cache hits, the stack typecheck, and repository lint. All nine fresh production web builds emitted JavaScript and StyleX stylesheets. Signed Chrome verified the journeys below on local Workerd. The HTML and referenced JavaScript and CSS matched the built assets byte for byte. Examples revision `f16b992c` has the same shared UI tree and the same web trees for eight apps. The record workspace changed its Automation Editor in `867eafa6`. Signed Chrome verified that editing, moving, removing and adding a supported step preserved the original integration payloads through reload in both themes. [Record workspace receipt](https://github.com/andyrewlee/examples/blob/620119ed/apps/airtable/NOTES.md)

Examples mirrored the exact WorkflowCanvas source from UiContext `42aa7d5e` at `5c24c4d6`. The record workspace adapter landed at `3ead53c2` with the same source as signed candidate `50636e70`. Workerd Chrome in both themes selected a protected step, blocked its drag, and saved each sibling edit, move, removal and addition once. Independent reads confirmed that every integration payload survived reload. The combined mirror passed 381 unit tests, 34 Chrome tests, UI and app typechecks, and both editor Stories. [Source mirror](https://github.com/andyrewlee/examples/commit/5c24c4d6) · [Signed adapter](https://github.com/andyrewlee/examples/commit/3ead53c2)

The automation builder typechecked and built at integrated revision `3ead53c2`. Signed Workerd Chrome matched the production assets and used the default add, keyboard move and confirmed remove controls on scratch draft steps in both themes. It also reopened the same persisted workflow after reload and through its list link.

| Workflow | Representative browser journey |
| --- | --- |
| Record workspace | Open a scoped record table, use the native Calendar link with Enter, and verify one current destination in each navigation group after reload. |
| Personal assistant | Add a plugin through the shared form, read it after reload, and dismiss the removal confirmation with Escape. |
| Team assistant | Open Scheduled work with Enter, verify the signed empty state, and check which link is current through Back, Forward, and reload. |
| Coding agent workspace | Open the service-user dialog with Enter, verify input focus and Escape focus return, and read the single created row after reload. |
| Bot workspace | Create a bot, reopen it after reload, and render the shared connected-app catalog. |
| Issue tracker | Create a team, use Enter on the native Board link, and return to the canonical List destination through Back and reload. |
| Document workspace | Switch saved views by keyboard, keep the same grid mounted, save a filter with focus returning to the same trigger, and create a gallery with the separate Add view action. |
| Starter app | Claim the workspace, invite a member, verify note privacy, edit a note, sign out and back in, and archive the persisted note in dark mode. |
| Automation builder | Create a workflow, open its editor, and verify the same saved draft after reload and reopening it from the workflow list. |

The saved-view Tabs adoption used UiContext `a7a05323` in both themes. Arrow keys moved focus. Enter and Space applied the selected view’s saved filter while keeping the same grid mounted. Saving a filtered view restored focus to the original Save trigger. The separate Add view action created and selected a gallery. A signed read confirmed both new views and the saved filter persisted. [Examples adoption](https://github.com/andyrewlee/examples/pull/24)

Examples `1bdccafd` adopted Search from UiContext `2c53abe4` after signed testing at `3a3e2668` in both themes. A real access revocation cleared the withdrawn option without losing input focus. Native Cmd-click opened an authorized result in a separate tab while the original dialog stayed open. Plain click and Enter opened authorized results in the current tab.

The signed Search check at `73969fd3` repeated revocation, focus, and native link behavior on production assets served by local Workerd. The same dialog computed a `0px 16px 48px 0px` shadow in both themes, with alpha `0.14` in light and `0.6` in dark. [Shadow generation adoption](https://github.com/andyrewlee/examples/pull/25)

Examples mirrored the exact MemoryViewer and request-prefix sources from UiContext `0ce98fb5` at `7a0d98e1`. Its scoped types, 386 unit tests and 38 Chrome tests passed. Examples recorded all 31 workspace typechecks, the stack typecheck, and strict repository lint on integrated `fafcc2c4`. An independent signed run on that revision exercised the team assistant’s read-only memory and Scheduled work navigation through Enter, Back, Forward and reload. This build also typechecked with the updated RoutineCard source. Its signed Scheduled work used the empty state. [Examples handover](https://github.com/andyrewlee/examples/blob/f20766149eed8577566f4f6c907fa40f3888fe9b/docs/handoff.md)

UiContext `4def6208941276a05783fd7a9cd590384b474066` passed 420 unit tests, 61 Chrome tests and all seven registry fixtures. The personal assistant’s pending memory adapter at `996029f8` was rebuilt in isolation with this exact MemoryViewer source and its unchanged request-prefix helper. Signed local Workerd Chrome in both themes returned to the original draft after paging, cancelled from the next page without a write, and moved focus to the memory heading. A real stale-revision refusal preserved the draft and base revision. Both scoped resets cleared the durable memory bodies across pages, and the independent account remained empty. [Memory pagination verification](https://github.com/checkfu/uicontext/pull/47)

## Production dashboard

The dashboard installs the compact dashboard registry source at UiContext `4d31733655306170694a7524b7566782a8272c10`. The app owns branding, routes, and services. [Dashboard source pin](https://github.com/checkfu/checkfu/blob/fb5449b7b5f07fa649325d9590894fa8aa538a8c/packages/ui/src/ui/uicontext/README.md)

Dashboard revision `a411d5e94689236770c0c11be24639a68138904c` passed a frozen install, UI and app typechecks, a production build, and 37 tests across seven suites. Chrome exercised sign-in with draft retention, returning from Session details to a filtered and paged list, new Session admission, Automation preview, and an integration-triggered Automation. It also exercised incoming endpoint destination pagination, duplicate-label selection, retry, and recovery from an uncertain create. The browser suites serve the built dashboard with local API fixtures. The 30 bundle checks cover production screens and entry points. The two new harness labels resolved through the Dashboard adapter. [Destination picker change](https://github.com/checkfu/checkfu/pull/821) · [Endpoint recovery](https://github.com/checkfu/checkfu/pull/819)

Dashboard revision `4f61f60213a27c11f45da2c831e6027b371ed830` kept the same UiContext source tree. A frozen install, UI and app typechecks, and a production build passed. Seven suites passed 37 tests, including all 30 production bundle budgets and the endpoint pagination and recovery journeys. The Session Runtime journey passed separately after two timeouts while focusing its model field. That journey exercised creating an Automation from a Session with an overridden runtime, preserving the pinned Agent and the Session’s uploaded file. [Dashboard revision](https://github.com/checkfu/checkfu/commit/4f61f60213a27c11f45da2c831e6027b371ed830)

Dashboard revision `ca369287` uses the compact page header on the New Session and New Automation screens. Chrome exercised Session admission and the Automation preview, and all 30 bundle checks passed. [Header adoption](https://github.com/checkfu/checkfu/pull/807)
