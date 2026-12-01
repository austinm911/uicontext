# Consumer verification

UiContext releases have two kinds of browser evidence. The [registry fixtures](registry-consumer/cases) exercise source installed into a fresh app. The consumer journeys below exercise UiContext in the apps that use it. Record the consumer revision, UiContext pin, exercised path, and result when qualifying a change.

UiContext `42aa7d5ec3ee3170750fecb355ccb757791d09b2` passed all seven registry fixtures and fresh installs of `all` and `compact-dashboard` with `compact-page-header`. Both installs typechecked every shipped source file and built a production app. Chrome exercised native form controls with compiled StyleX in the full install and heading focus and a native table in the compact install.

## Examples

All nine apps use the shared `packages/ui` mirror. The workspace records source pins and app-specific browser evidence in its own notes. [Source pins](https://github.com/andyrewlee/examples/blob/5b04753b534464ea03e9255228b992a701f700b5/packages/ui/notes/uicontext.md) · [Examples handover](https://github.com/andyrewlee/examples/blob/2d3cd059a03faac5cb7cc1947fdf3181e98e5c9f/docs/handoff.md)

Examples `5b04753b534464ea03e9255228b992a701f700b5` passed a frozen install, all 31 workspace typechecks with no cache hits, the stack typecheck, and repository lint. All nine fresh production web builds emitted JavaScript and StyleX stylesheets. Signed Chrome verified the journeys below on local Workerd. The HTML and referenced JavaScript and CSS matched the built assets byte for byte. Subsequent Examples revision `2d3cd059` has the same shared UI and app web source trees.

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

## Production dashboard

The dashboard installs the compact dashboard registry source at UiContext `4d31733655306170694a7524b7566782a8272c10`. The app owns branding, routes, and services. [Dashboard source pin](https://github.com/checkfu/checkfu/blob/fb5449b7b5f07fa649325d9590894fa8aa538a8c/packages/ui/src/ui/uicontext/README.md)

Dashboard revision `5551cbdffdef9468d39f01925e411bd6dfca2007` passed a frozen install, UI and app typechecks, production build, and 35 tests across six suites. Chrome exercised sign-in with draft retention, returning from Session details to a filtered and paged list, new Session admission, Automation preview, and an integration-triggered Automation. The browser suites serve the built dashboard with local API fixtures. The 30 bundle checks cover production screens and entry points. Subsequent dashboard revision `0e1a04f23` has the same app and UI source trees.

Dashboard revision `ca369287` uses the compact page header on the New Session and New Automation screens. Chrome exercised Session admission and the Automation preview, and all 30 bundle checks passed. [Header adoption](https://github.com/checkfu/checkfu/pull/807)
