# Consumer verification

UiContext releases have two kinds of browser evidence. The [registry fixtures](registry-consumer/cases) exercise source installed into a fresh app. The consumer journeys below exercise UiContext in the apps that use it. Record the consumer revision, UiContext pin, exercised path, and result when qualifying a change.

## Examples

All eight apps and Starter use the shared `packages/ui` mirror. The workspace records the base and individual source pins in its [UiContext integration notes](https://github.com/andyrewlee/examples/blob/beab070bd6b78ac537b614e24e1418d62bb05958/packages/ui/notes/uicontext.md).

At Examples `beab070bd6b78ac537b614e24e1418d62bb05958`, all nine production web builds ran and emitted JavaScript and StyleX stylesheets. The workspace typecheck passed using 31 cached package tasks and a fresh stack check. The app handovers document the earlier browser runs and their exact revisions.

| App | Representative shared journey | Browser evidence |
| --- | --- | --- |
| Airtable | Navigate Tables and Layouts with RouteNav, then open a record’s compact Activity history | [Airtable handover](https://github.com/andyrewlee/examples/blob/beab070bd6b78ac537b614e24e1418d62bb05958/apps/airtable/NOTES.md#handover-2026-11-30-tables-and-layouts-navigation) |
| Claude Duet | Open a morning brief in the shared Thread and verify the Summary and conversation after reload | [Claude Duet handover](https://github.com/andyrewlee/examples/blob/beab070bd6b78ac537b614e24e1418d62bb05958/apps/claude-duet/NOTES.md) |
| Claude Tag | Navigate account activity and scheduled work with native links | [Claude Tag handover](https://github.com/andyrewlee/examples/blob/beab070bd6b78ac537b614e24e1418d62bb05958/apps/claude-tag/NOTES.md) |
| Devin | Open service-user settings and verify the read-only detail dialog and focus return | [Devin handover](https://github.com/andyrewlee/examples/blob/beab070bd6b78ac537b614e24e1418d62bb05958/apps/devin/NOTES.md) |
| Grok Bot | Exercise the signed Skills screen and its read and mutation contracts | [Grok Bot handover](https://github.com/andyrewlee/examples/blob/beab070bd6b78ac537b614e24e1418d62bb05958/apps/grok-bot/NOTES.md) |
| Linear | Navigate native team-view links, including modified click, history, and reload | [Linear handover](https://github.com/andyrewlee/examples/blob/beab070bd6b78ac537b614e24e1418d62bb05958/apps/linear/NOTES.md#handover-shared-team-route-navigation-2026-11-30) |
| Notion | Add a property by keyboard, restore focus to the original Table control, and reload the saved property | [Notion handover](https://github.com/andyrewlee/examples/blob/beab070bd6b78ac537b614e24e1418d62bb05958/apps/notion/NOTES.md) |
| Starter | Sign in and use the notes workflow with the production stylesheet | [Starter handover](https://github.com/andyrewlee/examples/blob/beab070bd6b78ac537b614e24e1418d62bb05958/apps/starter/NOTES.md) |
| Zapier | Open the automation editor and exercise the signed workflow controls on the production build | [Zapier handover](https://github.com/andyrewlee/examples/blob/beab070bd6b78ac537b614e24e1418d62bb05958/apps/zapier/NOTES.md) |

Notion’s saved-view picker is a candidate for the upstream Tabs pattern. Qualify it against the original grid element, keyboard focus, saved-view creation and filtering, and the separate Add view controls before publishing a shared Tabs API.

Signed Notion at `3a3e2668` qualified Search from UiContext `2c53abe4` in both themes. A real access revocation cleared the withdrawn option without losing input focus, and native Cmd-click opened an authorized result in a separate tab while the original dialog stayed open. Plain click and Enter continued to open authorized results.

## Checkfu

The dashboard installs the compact dashboard registry source at UiContext `4d31733655306170694a7524b7566782a8272c10`. The app owns branding, routes, and services. [Checkfu’s source pin](https://github.com/checkfu/checkfu/blob/fb5449b7b5f07fa649325d9590894fa8aa538a8c/packages/ui/src/ui/uicontext/README.md)

At Checkfu `fb5449b7b5f07fa649325d9590894fa8aa538a8c`, a frozen install in a clean worktree, UI and app typechecks, and the production dashboard build passed. Chrome exercised dashboard sign-in with draft retention and return from Session details to a filtered, paged Session list. All 30 bundle-budget checks passed. The browser fixtures serve the built dashboard with local API fixtures.
