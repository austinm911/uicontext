# Consumer verification

UiContext releases have two kinds of browser evidence. The [registry fixtures](registry-consumer/cases) exercise source installed into a fresh app. The consumer journeys below exercise UiContext in the apps that use it. Record the consumer revision, UiContext pin, exercised path, and result when qualifying a change.

## Examples

All nine apps use the shared `packages/ui` mirror. The workspace records source pins and app-specific browser evidence in its own notes. [Source pins](https://github.com/andyrewlee/examples/blob/1bdccafd92b5ad0d48b7e8243e1cf824f2e0229a/packages/ui/notes/uicontext.md) · [Examples handover](https://github.com/andyrewlee/examples/blob/1bdccafd92b5ad0d48b7e8243e1cf824f2e0229a/docs/handoff.md)

At Examples `beab070bd6b78ac537b614e24e1418d62bb05958`, all nine production web builds ran and emitted JavaScript and StyleX stylesheets. The workspace typecheck passed using 31 cached package tasks and a fresh stack check. The app handovers document the earlier browser runs and their exact revisions.

| Workflow | Representative browser journey |
| --- | --- |
| Record workspace | Navigate Tables and Layouts with RouteNav, then open a record’s compact Activity history. |
| Personal assistant | Open a morning brief in Thread and verify the Summary and conversation after reload. |
| Team assistant | Navigate account activity and scheduled work with native links. |
| Coding agent workspace | Open service-user settings and verify the read-only detail dialog and focus return. |
| Bot workspace | Open Skills and exercise its signed reads and writes. |
| Issue tracker | Navigate native team-view links with modified click, history, and reload. |
| Document workspace | Add a property by keyboard, restore focus to the original Table control, and reload the saved property. |
| Starter app | Sign in and use the notes workflow with the production stylesheet. |
| Automation builder | Open the automation editor and exercise signed workflow controls on the production build. |

The saved-view Tabs pilot at `4b17d297` used UiContext `a7a05323` in both themes. Arrow keys moved focus. Enter and Space applied the selected view’s saved filter while keeping the same grid mounted. Saving a filtered view restored focus to the original Save trigger. The separate Add view action created and selected a gallery. [Examples adoption](https://github.com/andyrewlee/examples/pull/24)

Examples `1bdccafd` adopted Search from UiContext `2c53abe4` after signed testing at `3a3e2668` in both themes. A real access revocation cleared the withdrawn option without losing input focus. Native Cmd-click opened an authorized result in a separate tab while the original dialog stayed open. Plain click and Enter opened authorized results in the current tab.

## Production dashboard

The dashboard installs the compact dashboard registry source at UiContext `4d31733655306170694a7524b7566782a8272c10`. The app owns branding, routes, and services. [Dashboard source pin](https://github.com/checkfu/checkfu/blob/fb5449b7b5f07fa649325d9590894fa8aa538a8c/packages/ui/src/ui/uicontext/README.md)

At dashboard revision `fb5449b7b5f07fa649325d9590894fa8aa538a8c`, a frozen install in a clean worktree, UI and app typechecks, and the production build passed. Chrome exercised sign-in with draft retention and return from Session details to a filtered, paged Session list. All 30 bundle checks passed. The browser fixtures serve the built dashboard with local API fixtures.

Dashboard revision `ca369287` uses the compact page header on the New Session and New Automation screens. Chrome exercised Session admission and the Automation preview, and all 30 bundle checks passed. [Header adoption](https://github.com/checkfu/checkfu/pull/807)
