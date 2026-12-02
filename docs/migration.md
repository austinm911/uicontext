# Migrating to the shared domain

Components now import one schema per noun from the `domain` item (`src/domain/`) instead of
defining their own. If you vendored an older version, rename these props, events and types.

## Shared rules

- **Actor.** Anything authored or performed carries `actor: Actor` (`{ id, name, kind, href? }`,
  `kind` is `person`, `agent`, `routine`, `integration` or `system`). `onBehalfOf` is always an
  `Actor`. Shapes with `agent?: boolean` become `kind`.
- **Message.** Message text is `body`. Timestamps are ISO strings; components format them with
  their `locale` and `timeZone` props.
- **Run status.** `queued`, `running`, `waiting`, `succeeded`, `failed`, `stopped`, `skipped`,
  `refused`. `done` and `passed` become `succeeded` wherever they meant an execution.
- **Outcome.** `{ request, refused: null }` becomes `{ _tag: "Accepted", request }`;
  `{ request, refused: "why" }` becomes `{ _tag: "Refused", request, reason: "why" }`;
  `{ _tag: "Pending", request }` is new. `pending` + `refusal`/`error` pairs become one `outcome`.
  Where a component allows one request per action, the action's id is the request id.
- **Permissions.** Boolean `canX` props become `can: [...]`. Where a boolean defaulted to allowed,
  leaving `can` out still allows it.

## Renames

| Component | Old | New |
| --- | --- | --- |
| Attribution | `Actor`, `ActorKind` defined here | from `domain/Actor.ts` (still re-exported) |
| Attribution | `AttributionData.by` | `actor` |
| Comments | `Comment.by` | `actor` (Comment is `Message` + `mine`, `streaming`) |
| Comments | `PostOutcome` | `Outcome` |
| Comments | snapshot `comments[].by` | `actor` |
| Activity | `ActivityEntry.by` | `actor`; new `timeZone` prop |
| Inbox | `InboxItem.by` | `actor`; new `timeZone` prop |
| Audit | `AuditActorKind`, inline actor | `Actor` |
| Audit | `onBehalfOf: string` | `onBehalfOf: Actor` |
| Audit | `outcome: { kind }` | `result: { status }` (`done` → `succeeded`, `held` → `waiting`, `info` kept) |
| Audit | filter field `"outcome"`; snapshot `outcome` | `"status"`; `result` |
| Artifact | `by` (an attribution line) | `attribution` |
| InlineAi | `by` | `attribution` |
| InlineAi | `canRun: false` | `can: []` |
| InlineAi | status `"done"` | `"succeeded"` |
| InlineAi | `generatedAt` (display text) | ISO, with `locale`, `timeZone` |
| Thread | `ThreadAuthor` | `Actor` |
| Thread | `ThreadMessage.author`, `text` | `actor`, `body` (ThreadMessage is `Message` + `actions`) |
| Thread | `onBehalfOf: string` | `onBehalfOf: Actor` |
| Thread | `at` (display text) | ISO, with `locale`, `timeZone` |
| Thread | `pending.author`, `pendingAuthor` | `pending.actor`, `pendingActor` |
| Thread | snapshot `latest[].author`, `text` | `actor`, `body` |
| Approval | `requester` | `actor: Actor` |
| Approval | `canAnswer: boolean` | `can: ["answer"]` |
| Approval | `Answered.by: string`, `Answered.at` (display text) | `Answered.actor: Actor`, ISO `at` |
| Ask | `canAnswer`; `answer.by: string` | `can: ["answer"]`; `answer.actor: Actor` |
| Composer | `submissionOutcome`, `ComposerSubmissionOutcome` | `outcome`, `Outcome` |
| Summary | status `"done"` | `"succeeded"` |
| Summary | `canRegenerate`, `canStop` | `can: ["regenerate", "stop"]` |
| Summary | `by` | `attribution` |
| Summary | `generatedAt` (display text) | ISO, with `now`, `locale`, `timeZone` |
| Suggestion | `canAccept` | `can: ["accept"]` |
| Steps | `Step.status` `"done"` | `RunStatus` (`"succeeded"`) |
| Stream | status `"done"`; `stoppedBy: string` | `"succeeded"`; `stoppedBy: Actor` |
| Runs | `RunStatus` | from `domain/Run.ts`, adds `"refused"` |
| Runs | `RunSummary.requester: string` | `onBehalfOf: Actor` |
| Runs | `RunSummary.refusal` | `outcome: Outcome` |
| Runs | `RunStep.status: "reused"` | `status: "succeeded", reused: true` |
| WorkflowCanvas | `CanvasStepStatus` | `CanvasStepSetup` (`ready`, `attention`, `error`) or `RunStatus` |
| WorkflowCanvas | step `canMove`, `canRemove` | step `can: ["move", "remove"]` |
| WorkflowCanvas | `pending`, `refusal` | `outcome` |
| RoutineCard | `lastResults[].outcome` | `lastResults[].status: RunStatus` |
| RoutineCard | `pending`, `refusal` | `outcome` (request: the action) |
| StepConfigurator | `test.state` (`untested`, `testing`, `passed`, `failed`) | `test.status?: RunStatus` (absent, `running`, `succeeded`, `failed`) |
| StepConfigurator | `pending`, `refusal` (Notice) | `outcome` |
| PullRequestCard | `pending`, `refusal` | `outcome` (request `"review"`) |
| ComputerView | `pending`, `refusal` | `outcome` (request: the action) |
| FileEditor | `pending`, `refusal` | `outcome` (request `"save"`) |
| SkillLibrary | `pending: { action, skill }`, `refusal` | `outcome` (request `"save"` or `skillRequest(action, skill)`) |
| AgentCard, AgentEditor | `pending`, `refusal` | `outcome` |
| All of the above | snapshot `pending`, `refusal` | `outcome` |
| Table, List, Board, Timeline, Detail, IssueWorkspace | `outcomes: { request, refused }[]` | `outcomes: Outcome[]` |
| FilterBar | `saveViewOutcome` | `outcome` |
| MemoryViewer | `correctionOutcome`, `MemoryCorrectionOutcome` | `outcome`, `Outcome` |
| Property | `Item`, `Property`, `Value`, `Sort` | also `Record`, `Field`, `FieldValue`, `Sort` in `domain/Record.ts` |
| Members | `Member.agent?: boolean` | `kind: ActorKind` (Member is the domain `Member` + `gone`) |
| Members | `inviting`, `error` | `outcome` |
| Session | `SignedInMember` | domain `Member`; `kind` decodes to `"person"` when absent |
| AccountMenu | `person: { id, name, email? }` | `Actor` + `email?` |
| ScopeSetting | `canEdit` | `can: ["edit"]` |
| ScopeSetting | `pending`, `error` | `outcome` |
| UsageLimit | `canEdit`, `canClear` | `can: ["edit", "clear"]` |
| UsageLimit | `pending` | `outcome` |
| SettingList | `SettingItem.pending`, `error` | `SettingItem.outcome` |
| Share | `canManage` | `can: ["manage"]` |
| Share | `ShareEntry.pending`, `invite.pending`, `error` | `outcomes` |
| SecretField | `canEdit`, `canRemove` | `can: ["edit", "remove"]` |
| SecretField | `pending`, `error`; snapshot `error` | `outcome`; snapshot `refusal` |
| SavedSecret | `by?: string` | `actor?: Actor` |
| Vault | `VaultItem.canReplace`, `canRemove` | `VaultItem.can: ["replace", "remove"]` |
| Vault | `VaultItem.pending`, `error`; snapshot `error` | `VaultItem.outcome`; snapshot `refusal` |
| Vault | `agentNote: { by, text }` | `agentNote: { actor, body }` |
| ToolRules, PlainRules | `canEdit` | `can: ["edit"]` |
| ToolRules, PlainRules | rule `pending`, `error` | `outcomes` |
| PlainRules | `addedBy: string`, `addedAt` (display text) | `actor?: Actor`, ISO `at` with `locale`, `timeZone` |
| PlainRules | `RuleCase.outcome` | `result` |
| ConnectorCard | `canConnect`, `canDisconnect` | `can: ["connect", "disconnect"]` |
| Search | `canAsk` | `can: ["ask"]` |
| Search | `SearchAnswer.status` `"done"` | `"succeeded"` |

## Documents

Nothing was renamed. These additions change what a caller of the Editor writes:

| Component | Change | What to do |
| --- | --- | --- |
| Editor | new event `OpenedComment` (a comment's highlight or bubble was clicked) | add `OpenedComment` to `onEmit` |
| Editor | block handles, the block menu and Escape to choose blocks are on unless `compact` | pass `handles: false` to keep a plain editor |
| Editor | new slot `databases` for the views of `database` blocks | render `InlineDatabase` there, keyed by the block's id |
| Editor | `Trigger.kind` adds `"page"` (typing `[[`) | code that reads `Trigger` handles the new kind |
| Blocks | `BlockType` adds `"database"`; `Block` adds `color`; `MentionRef` adds `icon` | a `switch` over `BlockType` adds the case |
| Menu | `size` adds `"xs"` | none |

## Kept separate

These look like statuses but describe something other than an execution, so they keep their own
words: checklist items (`not-started`, `in-progress`, `done`: a plan, not a run), canvas setup
(`ready`, `attention`, `error`), pull request checks and state (the code host's words), a
computer's machine state, an artifact's lifecycle, a cell's `generating`/`outdated`/`error`, Inline
AI's proposal states, and Summary's `idle`, `streaming` and `empty`.
