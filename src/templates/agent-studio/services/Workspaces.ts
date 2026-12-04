import { Context, Duration, Effect, Fiber, Layer, Stream, SubscriptionRef } from "effect"
import { checksSummary } from "../../../kit/Checks.ts"
import type { DiffSide } from "../../../kit/Diff.ts"
import { changeCount } from "../../../kit/DiffStat.ts"
import type { ToolCall } from "../../../kit/ToolCallGroup.ts"
import { roundTrip, SampleLatency, sampleTime } from "../../shared/sample.ts"
import {
	changedFiles, type Effort, type Gate, me, type Mode, type Model, models, type Repo, running, type Turn, type Workspace,
	WorkspaceNotFound, WorkspaceRefused,
} from "../domain/Workspace.ts"
import { answerFor, branchFor, configMerged, configResolved, newChecks, prefsAfter, prefsText, previewOf, replyTo, repos as sampleRepos, segmentedText, seedWorkspaces, settingsAfter, settingsBefore, tableFixed, taskEdit, titleFor } from "./seed.ts"
import { worstRepos, worstWorkspaces } from "./worst.ts"
import { sampleClock } from "../../shared/clock.ts"

// Every read and write the agent studio makes goes through this service: your runner (worktrees on
// this computer, cloud sandboxes, a hosted agent API) and your code host behind one interface.
// Workspaces are live: `list` and `watch` stream every change, so rows, turns and panes move as the
// agents work. To use your backend, implement `Workspaces` and point `WorkspacesLive` at your Layer.

export interface NewWorkspace {
	readonly repo: string
	readonly base: string
	readonly task: string
	readonly model: Model
	readonly effort: Effort
	readonly mode: Mode
}

export interface WorkspacesShape {
	readonly repos: Effect.Effect<ReadonlyArray<Repo>>
	/** every workspace, newest first, and again after each change */
	readonly list: Stream.Stream<ReadonlyArray<Workspace>>
	readonly watch: (id: string) => Stream.Stream<Workspace, WorkspaceNotFound>
	/** makes a worktree on a new branch, runs the repository's setup, then starts the agent */
	readonly create: (input: NewWorkspace) => Effect.Effect<Workspace, WorkspaceRefused>
	/** a message to the agent: a new turn, or queued while it works */
	readonly send: (input: { readonly id: string; readonly text: string; readonly mode: Mode; readonly model: Model; readonly effort: Effort }) => Effect.Effect<Workspace, WorkspaceRefused | WorkspaceNotFound>
	readonly stop: (id: string) => Effect.Effect<Workspace, WorkspaceRefused | WorkspaceNotFound>
	readonly answerGate: (input: { readonly id: string; readonly approve: boolean }) => Effect.Effect<Workspace, WorkspaceRefused | WorkspaceNotFound>
	readonly addComment: (input: { readonly id: string; readonly path: string; readonly side: DiffSide; readonly line: number; readonly body: string }) => Effect.Effect<Workspace, WorkspaceRefused | WorkspaceNotFound>
	readonly deleteComment: (input: { readonly id: string; readonly comment: string }) => Effect.Effect<Workspace, WorkspaceNotFound>
	/** sends every draft comment to the agent as one review: it answers each and changes the code */
	readonly sendReview: (id: string) => Effect.Effect<Workspace, WorkspaceRefused | WorkspaceNotFound>
	/** pushes the branch and opens a pull request; its checks start */
	readonly createPullRequest: (id: string) => Effect.Effect<Workspace, WorkspaceRefused | WorkspaceNotFound>
	readonly rerunCheck: (input: { readonly id: string; readonly check: string }) => Effect.Effect<Workspace, WorkspaceRefused | WorkspaceNotFound>
	/** asks the agent to fix the failing checks */
	readonly fixChecks: (id: string) => Effect.Effect<Workspace, WorkspaceRefused | WorkspaceNotFound>
	readonly setAutoFix: (input: { readonly id: string; readonly on: boolean }) => Effect.Effect<Workspace, WorkspaceRefused | WorkspaceNotFound>
	readonly setAutoMerge: (input: { readonly id: string; readonly on: boolean }) => Effect.Effect<Workspace, WorkspaceRefused | WorkspaceNotFound>
	readonly merge: (id: string) => Effect.Effect<Workspace, WorkspaceRefused | WorkspaceNotFound>
	/** brings the base's new commits into the branch; the agent resolves any conflicts */
	readonly updateBranch: (id: string) => Effect.Effect<Workspace, WorkspaceRefused | WorkspaceNotFound>
	readonly archive: (input: { readonly id: string; readonly archived: boolean }) => Effect.Effect<Workspace, WorkspaceNotFound>
	readonly markRead: (id: string) => Effect.Effect<void>
}

/** Which sample the in-memory runner starts from; tests provide `Layer.succeed(WorkspacesFixture, "worst")`. */
export const WorkspacesFixture: Context.Reference<"sample" | "worst" | "empty"> = Context.Reference<"sample" | "worst" | "empty">("agent-studio/WorkspacesFixture", {
	defaultValue: () => "sample",
})

export class Workspaces extends Context.Service<Workspaces, WorkspacesShape>()("agent-studio/Workspaces") {
	/**
	 * An in-memory runner with six sample workspaces across two repositories. It pretends to work:
	 * each tool call takes a moment, edits land in the worktree, the terminal fills, and checks run
	 * one after another. Its pace follows the sample latency, so tests with none finish at once.
	 * `WorkspacesFixture`, or in development `?fixture=worst` or `?fixture=empty` in the page's URL,
	 * starts from the stress case or an empty studio instead.
	 */
	static readonly sample = Layer.effect(Workspaces, Effect.gen(function* () {
		const t = yield* sampleTime
		const fixture = wantsFixture() ?? (yield* Effect.service(WorkspacesFixture))
		const repos = fixture === "worst" ? worstRepos : sampleRepos
		const ref = yield* SubscriptionRef.make<ReadonlyArray<Workspace>>(fixture === "worst" ? worstWorkspaces(t) : fixture === "empty" ? [] : seedWorkspaces(t))
		const scope = yield* Effect.scope
		const latency = yield* Effect.service(SampleLatency)
		const counter = { workspace: 1, pr: 513, item: 1 }
		const working = new Map<string, Fiber.Fiber<void>>()
		const afterGate = new Map<string, ReadonlyArray<Step>>()
		const now = Effect.map(sampleClock, (ms) => new Date(ms).toISOString())
		const wait = (ms: number) => (latency > 0 ? Effect.sleep(Duration.millis(Math.min(Math.max(ms * 0.55, 320), 1600) * (latency / 160))) : Effect.void)
		const nextId = (prefix: string) => `${prefix}-${counter.item++}`

		const find = (id: string) => Effect.flatMap(SubscriptionRef.get(ref), (all) => {
			const w = all.find((x) => x.id === id)
			return w === undefined ? Effect.fail(new WorkspaceNotFound({ id })) : Effect.succeed(w)
		})
		const change = (id: string, f: (w: Workspace, at: string) => Workspace) => Effect.gen(function* () {
			const at = yield* now
			yield* SubscriptionRef.update(ref, (all) => all.map((w) => (w.id === id ? { ...f(w, at), updatedAt: at } : w)))
			return yield* find(id)
		})
		const lastTurn = (w: Workspace, f: (turn: Turn) => Turn): Workspace => {
			const turn = w.turns.at(-1)
			return turn === undefined ? w : { ...w, turns: [...w.turns.slice(0, -1), f(turn)] }
		}
		const price = (model: Model) => models.find((m) => m.id === model)?.price ?? { input: 3, output: 15 }
		const spend = (turn: Turn, tokens: number): Turn => {
			const p = price(turn.model)
			return { ...turn, tokens: turn.tokens + tokens, cost: turn.cost + (tokens * (p.input * 0.8 + p.output * 0.2)) / 1_000_000 }
		}
		const background = (id: string, effect: Effect.Effect<void, unknown>) =>
			Effect.flatMap(Effect.forkIn(Effect.ignore(effect), scope), (fiber) => Effect.sync(() => {
				working.set(id, fiber)
			}))

		// ---------------------------------------------------------------- the agent's steps

		type Step =
			| { readonly _tag: "Say"; readonly body: string }
			| { readonly _tag: "Call"; readonly call: Omit<ToolCall, "id" | "status" | "duration">; readonly ms: number; readonly apply?: (w: Workspace, at: string) => Workspace }
			| { readonly _tag: "Gate"; readonly gate: Gate; readonly call: Omit<ToolCall, "id" | "status" | "duration">; readonly then: ReadonlyArray<Step> }
			| { readonly _tag: "Do"; readonly apply: (w: Workspace, at: string) => Workspace }

		const say = (body: string): Step => ({ _tag: "Say", body })
		const doCall = (call: Extract<Step, { _tag: "Call" }>["call"], ms: number, apply?: (w: Workspace, at: string) => Workspace): Step => ({ _tag: "Call", call, ms, ...(apply === undefined ? {} : { apply }) })
		const cwd = (w: Workspace) => `~/${w.repo}`
		const terminal = (command: string, text: string, exitCode = 0) => (w: Workspace): Workspace => ({
			...w, terminal: [...w.terminal, { id: nextId("term"), cwd: cwd(w), command, exitCode, output: [{ text, ...(exitCode === 0 ? {} : { error: true }) }] }],
		})
		const writeFile = (path: string, before: string | null, after: string) => (w: Workspace): Workspace => {
			const known = w.files.find((f) => f.path === path)
			return known === undefined
				? { ...w, files: [...w.files, { path, before, after }] }
				: { ...w, files: w.files.map((f) => (f.path === path ? { ...f, after } : f)) }
		}

		/** Adds a tool call to the turn: running, then done after `ms`, with its effect on the worktree. */
		const play = (id: string, steps: ReadonlyArray<Step>): Effect.Effect<void, WorkspaceNotFound> => Effect.gen(function* () {
			for (const step of steps) {
				switch (step._tag) {
					case "Say": {
						yield* wait(700)
						yield* change(id, (w) => lastTurn(w, (turn) => spend({ ...turn, items: [...turn.items, { _tag: "Text", id: nextId("text"), body: step.body }] }, 420 + step.body.length * 3)))
						break
					}
					case "Do": {
						yield* change(id, step.apply)
						break
					}
					case "Call":
					case "Gate": {
						const callId = nextId("call")
						const status = step._tag === "Gate" ? "waiting" as const : "running" as const
						yield* change(id, (w) => lastTurn(w, (turn) => {
							const call = { ...step.call, id: callId, status }
							const last = turn.items.at(-1)
							const items = last?._tag === "Tools"
								? [...turn.items.slice(0, -1), { ...last, calls: [...last.calls, call] }]
								: [...turn.items, { _tag: "Tools" as const, id: nextId("tools"), calls: [call] }]
							return { ...turn, items }
						}))
						if (step._tag === "Gate") {
							afterGate.set(id, step.then)
							yield* change(id, (w) => ({ ...w, gate: step.gate, unread: true }))
							return
						}
						const started = yield* sampleClock
						yield* wait(step.ms)
						const took = latency > 0 ? (yield* sampleClock) - started : step.ms
						yield* change(id, (w, at) => {
							const settled = lastTurn(w, (turn) => spend({
								...turn,
								items: turn.items.map((item) => item._tag !== "Tools" ? item : {
									...item, calls: item.calls.map((c) => (c.id === callId ? { ...c, status: "succeeded" as const, duration: Math.max(took, step.ms) } : c)),
								}),
							}, 900 + Math.round(step.ms / 3)))
							return step.apply === undefined ? settled : step.apply(settled, at)
						})
						break
					}
				}
			}
			yield* finishTurn(id)
		})

		/** The turn is over: say so, and start the next queued message. */
		const finishTurn = (id: string): Effect.Effect<void, WorkspaceNotFound> => Effect.gen(function* () {
			const w = yield* change(id, (w, at) => lastTurn({ ...w, unread: true }, (turn) => ({ ...turn, state: turn.state === "running" ? "done" : turn.state, endedAt: turn.endedAt ?? at })))
			working.delete(id)
			const [next, ...rest] = w.queued
			if (next !== undefined) {
				yield* change(id, (x) => ({ ...x, queued: rest }))
				yield* beginTurn(id, next, w.turns.at(-1)?.mode ?? "code", w.model)
			}
		})

		const startTurn = (id: string, prompt: string, mode: Mode, model: Model, comments?: number) => change(id, (w, at) => ({
			...w,
			turns: [...w.turns, { id: nextId("turn"), prompt, mode, items: [], state: "running", startedAt: at, endedAt: null, model, tokens: 0, cost: 0, ...(comments === undefined ? {} : { comments }) }],
		}))

		/** A new turn on a message: Ask reads and answers; Code reads, edits, tests, and says what changed. */
		const beginTurn = (id: string, text: string, mode: Mode, model: Model) => Effect.gen(function* () {
			const w = yield* startTurn(id, text, mode, model)
			yield* background(id, play(id, mode === "ask" ? askSteps(w, text) : codeSteps(w, text)))
		})

		const askSteps = (w: Workspace, question: string): ReadonlyArray<Step> => {
			const { read } = taskEdit(w.repo, question)
			const word = (question.match(/[a-z]{5,}/iu)?.[0] ?? "main").toLowerCase()
			return [
				doCall({ kind: "search", target: word }, 800),
				...read.map((path) => doCall({ kind: "read", target: path }, 400)),
				say(answerFor(w.repo, question, read)),
			]
		}

		const codeSteps = (w: Workspace, task: string): ReadonlyArray<Step> => {
			const { file, test, read, web } = taskEdit(w.repo, task)
			const changed = (before: string | null, after: string) => changeCount(before ?? "", after)
			return [
				say(`I’ll ${titleFor(task).charAt(0).toLowerCase()}${titleFor(task).slice(1)} in \`${file.path}\`, with a test beside it.`),
				doCall({ kind: "search", target: (task.match(/[a-z]{5,}/iu)?.[0] ?? "route").toLowerCase() }, 800),
				...read.map((path) => doCall({ kind: "read", target: path }, 400, (x) => (path === file.path && file.before !== null ? writeFile(path, file.before, file.before)(x) : x))),
				doCall({ kind: file.before === null ? "create" : "edit", target: file.path, ...changed(file.before, file.after) }, 2600, writeFile(file.path, file.before, file.after)),
				doCall({ kind: "create", target: test.path, ...changed(null, test.after) }, 1400, writeFile(test.path, null, test.after)),
				doCall({ kind: "run", target: "bun run typecheck" }, 1800, terminal("bun run typecheck", "No errors in 214 files.")),
				doCall({ kind: "run", target: `bun test ${test.path}` }, 2200, terminal(`bun test ${test.path}`, `✓ ${titleFor(task)}\n\n1 passed · 0 failed`)),
				...(web ? [doCall({ kind: "browse", target: "localhost:5173" }, 1200, (x: Workspace) => ({ ...x, preview: x.preview ?? previewOf(file.path.includes("settings") ? "Settings" : "Invoices") }))] : []),
				say(`Done. \`${file.path}\` has the change and \`${test.path}\` covers it; typecheck and the test pass. Review the diff, leave comments on any line, or create a pull request.`),
			]
		}

		/** Runs the pull request's pending checks one after another; then auto-merge or auto-fix may act. */
		const runChecks = (id: string): Effect.Effect<void, WorkspaceNotFound | WorkspaceRefused> => Effect.gen(function* () {
			for (;;) {
				const w = yield* find(id)
				const pr = w.pullRequest
				const next = pr?.checks.find((c) => c.status === "pending")
				if (pr === null || next === undefined) break
				yield* wait(1800)
				const fails = next.name === "Unit tests" && w.files.some((f) => f.path === "src/invoices/InvoicesTable.tsx" && f.after !== tableFixed && f.after.includes("setPage(1)"))
				yield* change(id, (x) => x.pullRequest === null ? x : {
					...x,
					pullRequest: { ...x.pullRequest, checks: x.pullRequest.checks.map((c) => c.name !== next.name ? c : fails
						? { ...c, status: "failed" as const, duration: 96_000, description: "InvoicesTable › keeps the page after sorting: expected 2, received 1" }
						: { name: c.name, status: "passed" as const, duration: 20_000 + c.name.length * 4_000, ...(c.required === undefined ? {} : { required: c.required }) }) },
				})
			}
			const w = yield* find(id)
			const pr = w.pullRequest
			if (pr === null || pr.state !== "open") return
			const { state } = checksSummary(pr.checks)
			if (state === "passed" && pr.autoMerge && w.conflicts.length === 0) yield* mergeNow(id)
			if (state === "failed" && pr.autoFix && !running(w)) yield* beginFix(id)
		})

		const beginFix = (id: string) => Effect.gen(function* () {
			const w = yield* find(id)
			const failed = w.pullRequest?.checks.filter((c) => c.status === "failed") ?? []
			const target = w.files.find((f) => f.path === "src/invoices/InvoicesTable.tsx") ?? changedFiles(w)[0]
			yield* startTurn(id, `Fix the failing ${failed.length === 1 ? "check" : "checks"}: ${failed.map((c) => c.name).join(", ")}.`, "code", w.model)
			const fixed = target === undefined ? "" : target.path === "src/invoices/InvoicesTable.tsx" ? tableFixed : `${target.after.trimEnd()}\n`
			yield* background(id, play(id, [
				doCall({ kind: "fetch", target: `CI log: ${failed[0]?.name ?? "checks"}` }, 900),
				...(target === undefined ? [] : [
					doCall({ kind: "read", target: target.path }, 400),
					doCall({ kind: "edit", target: target.path, ...changeCount(target.after, fixed) }, 1800, writeFile(target.path, target.before, fixed)),
				]),
				doCall({ kind: "run", target: "bun test" }, 2200, terminal("bun test", "✓ keeps the page after sorting\n\n14 passed · 0 failed")),
				doCall({ kind: "run", target: `git push origin ${w.branch}` }, 1000, (x) => x.pullRequest === null ? x : {
					...x, pullRequest: { ...x.pullRequest, checks: newChecks(x.repo === "fieldwork/web") },
				}),
				say(failed[0]?.description !== undefined
					? "Sorting reset the page to 1, which the test says it shouldn’t. It keeps the page now; I pushed the fix and the checks are running again."
					: "I fixed what the check reported and pushed; the checks are running again."),
				{ _tag: "Do", apply: (x) => x },
			]).pipe(Effect.andThen(runChecks(id))))
		})

		const mergeNow = (id: string) => Effect.gen(function* () {
			const merged = yield* change(id, (w, at) => w.pullRequest === null ? w : { ...w, unread: true, pullRequest: { ...w.pullRequest, state: "merged", mergedAt: at } })
			const touched = new Set(changedFiles(merged).map((f) => f.path))
			// the base moved: every other open branch of the repository is behind, and a branch that changed the same files conflicts
			yield* SubscriptionRef.update(ref, (all) => all.map((w) => {
				if (w.id === id || w.repo !== merged.repo || w.pullRequest?.state === "merged" || w.archived) return w
				const clash = changedFiles(w).map((f) => f.path).filter((p) => touched.has(p))
				return { ...w, behind: w.behind + 1, conflicts: [...new Set([...w.conflicts, ...clash])] }
			}))
			return merged
		})

		const refuse = (reason: string) => Effect.fail(new WorkspaceRefused({ reason }))
		const idle = (w: Workspace) => (running(w) || w.gate !== null ? refuse("The agent is still working here. Stop it or wait for it to finish.") : Effect.void)

		// sample workspaces that were mid-turn when the page loaded carry on
		yield* background("dark-mode", play("dark-mode", [
			{ _tag: "Do", apply: (w) => lastTurn(w, (turn) => ({ ...turn, items: turn.items.map((item) => item._tag !== "Tools" ? item : { ...item, calls: item.calls.filter((c) => c.status !== "running") }) })) },
			doCall({ kind: "edit", target: "src/settings/SettingsPage.tsx", ...changeCount(settingsBefore, settingsAfter) }, 2400, writeFile("src/settings/SettingsPage.tsx", null, settingsAfter)),
			doCall({ kind: "search", target: "Segmented" }, 900),
			doCall({ kind: "create", target: "src/ui/Segmented.tsx", ...changeCount("", segmentedText) }, 2600, writeFile("src/ui/Segmented.tsx", null, segmentedText)),
			doCall({ kind: "edit", target: "src/settings/preferences.ts", ...changeCount(prefsText, prefsAfter) }, 2200, writeFile("src/settings/preferences.ts", prefsText, prefsAfter)),
			say("The page needs a Segmented control and a stored theme preference; both are in. Checking types next."),
			doCall({ kind: "run", target: "bun run typecheck" }, 2400, terminal("bun run typecheck", "No errors in 216 files.")),
			doCall({ kind: "run", target: "bun test src/settings" }, 2600, terminal("bun test src/settings", "✓ switches the theme\n✓ remembers the theme\n\n2 passed · 0 failed")),
			doCall({ kind: "browse", target: "localhost:5173/settings" }, 1400, (w) => ({ ...w, preview: previewOf("Settings", true) })),
			say("Settings has an Appearance section with System, Light and Dark. The tokens follow `color-scheme`, so every page switches with it. The preview is in dark mode now."),
		]))
		afterGate.set("audit-export", [
			doCall({ kind: "run", target: "bun test src/audit" }, 2000, terminal("bun test src/audit", "✓ exports a date range as CSV\n✓ caps the export at the configured limit\n\n2 passed · 0 failed")),
			say("The migration ran and the export tests pass. A year of events exports in about two seconds. Create a pull request when you’re ready."),
		])

		const service: WorkspacesShape = {
			repos: roundTrip(Effect.succeed(repos)),
			list: Stream.unwrap(roundTrip(Effect.succeed(SubscriptionRef.changes(ref)))),
			watch: (id) => Stream.unwrap(roundTrip(Effect.as(find(id), SubscriptionRef.changes(ref)))).pipe(
				Stream.mapEffect((all) => {
					const w = all.find((x) => x.id === id)
					return w === undefined ? Effect.fail(new WorkspaceNotFound({ id })) : Effect.succeed(w)
				}),
			),
			create: (input) => roundTrip(Effect.gen(function* () {
				const repo = repos.find((r) => r.id === input.repo)
				const task = input.task.trim()
				if (repo === undefined) return yield* refuse("Choose a repository.")
				if (task === "") return yield* refuse("Say what the agent should work on.")
				if (!repo.branches.includes(input.base)) return yield* refuse(`${input.base} isn’t a branch of ${repo.name}.`)
				const at = yield* now
				const all = yield* SubscriptionRef.get(ref)
				const id = `ws-${counter.workspace++}`
				const workspace: Workspace = {
					id, repo: repo.id, title: titleFor(task), branch: branchFor(task, all.map((w) => w.branch)), base: input.base, createdAt: at, updatedAt: at,
					model: input.model, effort: input.effort, setup: repo.setup.map((command) => ({ command, state: "queued" })),
					turns: [{ id: nextId("turn"), prompt: task, mode: input.mode, items: [], state: "running", startedAt: at, endedAt: null, model: input.model, tokens: 0, cost: 0 }],
					gate: null, files: [], comments: [], terminal: [], preview: null, pullRequest: null, behind: 0, conflicts: [], queued: [], unread: false, archived: false,
				}
				yield* SubscriptionRef.update(ref, (list) => [workspace, ...list])
				const setup = Effect.gen(function* () {
					for (const [index, command] of repo.setup.entries()) {
						yield* change(id, (w) => ({ ...w, setup: w.setup.map((s, i) => (i === index ? { ...s, state: "running" } : s)) }))
						yield* wait(900)
						yield* change(id, (w) => terminal(command, index === 0 ? `Preparing worktree (new branch '${w.branch}') from ${w.base}` : "Done.")({
							...w, setup: w.setup.map((s, i) => (i === index ? { ...s, state: "done", duration: 900 + index * 700 } : s)),
						}))
					}
				})
				yield* background(id, setup.pipe(Effect.andThen(Effect.suspend(() => play(id, input.mode === "ask" ? askSteps(workspace, task) : codeSteps(workspace, task))))))
				return workspace
			})),
			send: ({ id, text, mode, model, effort }) => roundTrip(Effect.gen(function* () {
				const w = yield* find(id)
				const body = text.trim()
				if (body === "") return yield* refuse("Write a message first.")
				if (w.archived) return yield* refuse("This workspace is archived. Restore it to keep working.")
				if (w.gate !== null) return yield* refuse("Answer the agent’s question first.")
				if (running(w)) return yield* change(id, (x) => ({ ...x, queued: [...x.queued, body], model, effort }))
				yield* change(id, (x) => ({ ...x, model, effort }))
				yield* beginTurn(id, body, mode, model)
				return yield* find(id)
			})),
			stop: (id) => roundTrip(Effect.gen(function* () {
				const w = yield* find(id)
				if (!running(w) && w.gate === null) return yield* refuse("The agent isn’t working right now.")
				const fiber = working.get(id)
				if (fiber !== undefined) yield* Fiber.interrupt(fiber)
				working.delete(id)
				afterGate.delete(id)
				return yield* change(id, (x, at) => lastTurn({
					...x, gate: null, queued: [],
					setup: x.setup.map((s) => (s.state === "done" ? s : { ...s, state: "failed" as const })),
				}, (turn) => ({
					...turn, state: "stopped", endedAt: at,
					items: turn.items.map((item) => item._tag !== "Tools" ? item : {
						...item, calls: item.calls.map((c) => (c.status === "running" || c.status === "waiting" ? { ...c, status: "stopped" as const } : c)),
					}),
				})))
			})),
			answerGate: ({ id, approve }) => roundTrip(Effect.gen(function* () {
				const w = yield* find(id)
				if (w.gate === null) return yield* refuse("The agent isn’t waiting on an answer.")
				const then = afterGate.get(id) ?? []
				afterGate.delete(id)
				const command = w.gate.command
				const updated = yield* change(id, (x) => lastTurn({ ...x, gate: null }, (turn) => ({
					...turn,
					items: turn.items.map((item) => item._tag !== "Tools" ? item : {
						...item, calls: item.calls.map((c) => (c.status === "waiting" ? { ...c, status: approve ? "running" as const : "refused" as const } : c)),
					}),
				})))
				if (approve) {
					yield* background(id, play(id, [
						{ _tag: "Do", apply: (x) => lastTurn(terminal(command, "Applying 0042_audit_export_index… done in 1.2s")(x), (turn) => ({
							...turn, items: turn.items.map((item) => item._tag !== "Tools" ? item : { ...item, calls: item.calls.map((c) => (c.status === "running" ? { ...c, status: "succeeded" as const, duration: 1200 } : c)) }),
						})) },
						...then,
					]))
				} else {
					yield* background(id, play(id, [say("I won’t run it. The code is written; tell me what to do instead, or run the migration yourself.")]))
				}
				return updated
			})),
			addComment: ({ id, path, side, line, body }) => roundTrip(Effect.gen(function* () {
				const w = yield* find(id)
				if (!w.files.some((f) => f.path === path)) return yield* refuse(`${path} isn’t in this change.`)
				return yield* change(id, (x) => ({ ...x, comments: [...x.comments, { id: nextId("comment"), path, side, line, body, author: me.name, state: "draft" }] }))
			})),
			deleteComment: ({ id, comment }) => roundTrip(change(id, (x) => ({ ...x, comments: x.comments.filter((c) => !(c.id === comment && c.state === "draft")) }))),
			sendReview: (id) => roundTrip(Effect.gen(function* () {
				const w = yield* find(id)
				const drafts = w.comments.filter((c) => c.state === "draft")
				if (drafts.length === 0) return yield* refuse("Write a comment on a line first.")
				yield* idle(w)
				const prompt = drafts.map((c) => `${c.path}:${c.line} — ${c.body}`).join("\n")
				yield* change(id, (x) => ({ ...x, comments: x.comments.map((c) => (c.state === "draft" ? { ...c, state: "sent" as const } : c)) }))
				yield* startTurn(id, prompt, "code", w.model, drafts.length)
				yield* background(id, play(id, [
					...drafts.flatMap((c): ReadonlyArray<Step> => {
						const f = w.files.find((x) => x.path === c.path)
						if (f === undefined) return []
						const lines = f.after.split("\n")
						const at = Math.min(Math.max(c.line, 1), lines.length)
						const indent = lines[at - 1]?.match(/^\s*/u)?.[0] ?? ""
						const mark = c.path.endsWith(".css") || c.path.endsWith(".sql") ? `${indent}/* ${c.body} */` : `${indent}// ${c.body}`
						const after = [...lines.slice(0, at), mark, ...lines.slice(at)].join("\n")
						return [
							doCall({ kind: "read", target: c.path }, 400),
							doCall({ kind: "edit", target: c.path, additions: 1, deletions: 0 }, 1500, (x) => ({
								...writeFile(c.path, f.before, after)(x),
								comments: x.comments.map((k) => (k.id === c.id ? { ...k, state: "addressed" as const, reply: replyTo(c) } : k)),
							})),
						]
					}),
					doCall({ kind: "run", target: "bun test" }, 2000, terminal("bun test", "All tests pass.")),
					say(`Addressed ${drafts.length === 1 ? "your comment" : `all ${drafts.length} comments`}; each thread has my answer.${w.pullRequest?.state === "open" ? " I pushed, so the checks run again." : ""}`),
					{ _tag: "Do", apply: (x) => x.pullRequest?.state === "open" ? { ...x, pullRequest: { ...x.pullRequest, checks: newChecks(x.repo === "fieldwork/web") } } : x },
				]).pipe(Effect.andThen(runChecks(id))))
				return yield* find(id)
			})),
			createPullRequest: (id) => roundTrip(Effect.gen(function* () {
				const w = yield* find(id)
				if (w.pullRequest !== null && w.pullRequest.state !== "closed") return yield* refuse(`#${w.pullRequest.number} is already open.`)
				if (changedFiles(w).length === 0) return yield* refuse("There’s nothing to open a pull request for yet.")
				yield* idle(w)
				const number = counter.pr++
				yield* startTurn(id, "Create a pull request.", "code", w.model)
				yield* background(id, play(id, [
					doCall({ kind: "run", target: `git push -u origin ${w.branch}` }, 1200, terminal(`git push -u origin ${w.branch}`, `To fieldwork.dev:${w.repo}.git\n * [new branch]      ${w.branch} -> ${w.branch}`)),
					doCall({ kind: "fetch", target: `Open pull request #${number}`, label: "Opened a pull request" }, 900, (x) => ({
						...x, pullRequest: { number, title: x.title, state: "open", checks: newChecks(x.repo === "fieldwork/web"), autoFix: false, autoMerge: false },
					})),
					say(`Opened #${number}. The checks are running; turn on Auto-merge to ship it once they pass.`),
				]).pipe(Effect.andThen(runChecks(id))))
				return yield* find(id)
			})),
			rerunCheck: ({ id, check }) => roundTrip(Effect.gen(function* () {
				const w = yield* find(id)
				if (w.pullRequest?.checks.some((c) => c.name === check && c.status === "failed") !== true) return yield* refuse(`${check} hasn’t failed.`)
				const updated = yield* change(id, (x) => x.pullRequest === null ? x : {
					...x, pullRequest: { ...x.pullRequest, checks: x.pullRequest.checks.map((c) => (c.name === check ? { name: c.name, status: "pending" as const, ...(c.required === undefined ? {} : { required: c.required }) } : c)) },
				})
				yield* Effect.forkIn(Effect.ignore(runChecks(id)), scope)
				return updated
			})),
			fixChecks: (id) => roundTrip(Effect.gen(function* () {
				const w = yield* find(id)
				if (w.pullRequest === null || checksSummary(w.pullRequest.checks).state !== "failed") return yield* refuse("No check has failed.")
				yield* idle(w)
				yield* beginFix(id)
				return yield* find(id)
			})),
			setAutoFix: ({ id, on }) => roundTrip(Effect.gen(function* () {
				const w = yield* find(id)
				if (w.pullRequest === null) return yield* refuse("Open a pull request first.")
				const updated = yield* change(id, (x) => x.pullRequest === null ? x : { ...x, pullRequest: { ...x.pullRequest, autoFix: on } })
				if (on && checksSummary(w.pullRequest.checks).state === "failed" && !running(w) && w.gate === null) yield* beginFix(id)
				return updated
			})),
			setAutoMerge: ({ id, on }) => roundTrip(Effect.gen(function* () {
				const w = yield* find(id)
				if (w.pullRequest === null || w.pullRequest.state !== "open") return yield* refuse("There’s no open pull request to merge.")
				const updated = yield* change(id, (x) => x.pullRequest === null ? x : { ...x, pullRequest: { ...x.pullRequest, autoMerge: on } })
				if (on && checksSummary(w.pullRequest.checks).state === "passed" && w.conflicts.length === 0) {
					yield* Effect.forkIn(Effect.ignore(Effect.andThen(wait(900), mergeNow(id))), scope)
				}
				return updated
			})),
			merge: (id) => roundTrip(Effect.gen(function* () {
				const w = yield* find(id)
				const pr = w.pullRequest
				if (pr === null || pr.state !== "open") return yield* refuse("There’s no open pull request to merge.")
				if (w.conflicts.length > 0) return yield* refuse(`Resolve the conflicts with ${w.base} first.`)
				const { state } = checksSummary(pr.checks.filter((c) => c.required === true))
				if (state === "failed") return yield* refuse("A required check failed. Fix it before merging.")
				if (state === "pending") return yield* refuse("Required checks are still running. Turn on Auto-merge to merge when they pass.")
				return yield* mergeNow(id)
			})),
			updateBranch: (id) => roundTrip(Effect.gen(function* () {
				const w = yield* find(id)
				if (w.behind === 0 && w.conflicts.length === 0) return yield* refuse(`${w.branch} is up to date with ${w.base}.`)
				yield* idle(w)
				const conflicts = w.conflicts
				yield* startTurn(id, conflicts.length > 0 ? `Resolve the conflicts with ${w.base}.` : `Bring in the latest ${w.base}.`, "code", w.model)
				yield* background(id, play(id, [
					doCall({ kind: "run", target: `git fetch && git merge origin/${w.base}` }, 1400, terminal(`git merge origin/${w.base}`, conflicts.length > 0
						? conflicts.map((p) => `CONFLICT (content): Merge conflict in ${p}`).join("\n") : "Merge made by the 'ort' strategy.", conflicts.length > 0 ? 1 : 0)),
					...conflicts.flatMap((path): ReadonlyArray<Step> => [
						doCall({ kind: "read", target: path }, 400),
						doCall({ kind: "edit", target: path, additions: 1, deletions: 1 }, 1600, (x) => ({
							...x, files: x.files.map((f) => (f.path === path ? { ...f, before: path === "src/config.ts" ? configMerged : f.before, after: path === "src/config.ts" ? configResolved : f.after } : f)),
						})),
					]),
					doCall({ kind: "run", target: "bun test" }, 1800, terminal("bun test", "All tests pass.")),
					{ _tag: "Do", apply: (x) => ({ ...x, behind: 0, conflicts: [] }) },
					say(conflicts.length > 0
						? `Both branches added a setting to \`${conflicts[0]}\`; I kept both. The branch is up to date with ${w.base} and the tests pass.`
						: `The branch is up to date with ${w.base} and the tests pass.`),
				]))
				return yield* find(id)
			})),
			archive: ({ id, archived }) => roundTrip(change(id, (x) => ({ ...x, archived, unread: false }))),
			markRead: (id) => SubscriptionRef.update(ref, (all) => all.map((w) => (w.id === id && w.unread ? { ...w, unread: false } : w))),
		}
		return Workspaces.of(service)
	}))
}

const wantsFixture = (): "worst" | "empty" | undefined => {
	if (!import.meta.env.DEV || typeof location === "undefined") return undefined
	const fixture = new URLSearchParams(location.search).get("fixture")
	return fixture === "worst" || fixture === "empty" ? fixture : undefined
}

/** The implementation the app runs. Swap in your runner's Layer here. */
export const WorkspacesLive = Workspaces.sample
