import { Context, Effect, Layer, Ref } from "effect"
import type { Item, SavedView } from "../../../domain/Record.ts"
import { roundTrip } from "../../shared/sample.ts"
import { type IssueDetail, type IssueEdit, IssueNotFound, IssueRefused, type NewIssue, type ViewDraft } from "../domain/Issue.ts"
import { seedDescriptions, seedIssues, seedViews } from "./seed.ts"

// Every read and write the issue tracker makes goes through this service. Queries and Commands
// capture it; no page or component names it. To use your backend, implement `Issues` (over HTTP, a
// sync engine, a database client) and point `IssuesLive` at your Layer.

export class Issues extends Context.Service<Issues, {
	readonly list: Effect.Effect<ReadonlyArray<Item>>
	readonly get: (id: string) => Effect.Effect<IssueDetail, IssueNotFound>
	readonly create: (issue: NewIssue) => Effect.Effect<Item, IssueRefused>
	readonly update: (edit: IssueEdit) => Effect.Effect<Item, IssueRefused | IssueNotFound>
	readonly views: Effect.Effect<ReadonlyArray<SavedView>>
	readonly saveView: (draft: ViewDraft) => Effect.Effect<SavedView>
	readonly deleteView: (id: string) => Effect.Effect<void>
}>()("issue-tracker/Issues") {
	/**
	 * An in-memory workspace with sample issues and a short delay on every call. It enforces one
	 * rule, as a backend would: an issue can't be Done without an estimate.
	 */
	static readonly sample = Layer.effect(Issues, Effect.gen(function* () {
		const issues = yield* Ref.make(seedIssues)
		const views = yield* Ref.make(seedViews)
		const next = yield* Ref.make(43)
		const find = (id: string) => Effect.flatMap(Ref.get(issues), (all) => {
			const issue = all.find((i) => i.id === id)
			return issue === undefined ? Effect.fail(new IssueNotFound({ id })) : Effect.succeed(issue)
		})
		return Issues.of({
			list: roundTrip(Ref.get(issues)),
			get: (id) => roundTrip(Effect.map(find(id), (issue) => ({ issue, description: seedDescriptions[id] ?? null }))),
			create: ({ title, values }) => roundTrip(Effect.gen(function* () {
				const trimmed = title.trim()
				if (trimmed === "") return yield* new IssueRefused({ reason: "An issue needs a title." })
				const id = String(yield* Ref.getAndUpdate(next, (n) => n + 1))
				const issue: Item = { id, prefix: `ENG-${id}`, title: trimmed, values: { status: "planned", priority: "normal", assignee: null, ...values } }
				yield* Ref.update(issues, (all) => [issue, ...all])
				return issue
			})),
			update: ({ id, key, value }) => roundTrip(Effect.gen(function* () {
				const issue = yield* find(id)
				if (key === "status" && value === "done" && typeof issue.values["estimate"] !== "number") {
					return yield* new IssueRefused({ reason: `Estimate ${issue.prefix ?? issue.title} before marking it Done.` })
				}
				const changed: Item = key === "title"
					? { ...issue, title: String(value ?? "") }
					: { ...issue, values: { ...issue.values, [key]: value } }
				yield* Ref.update(issues, (all) => all.map((i) => (i.id === id ? changed : i)))
				return changed
			})),
			views: roundTrip(Ref.get(views)),
			saveView: ({ id, label, view }) => roundTrip(Effect.gen(function* () {
				const all = yield* Ref.get(views)
				const existing = id === null ? undefined : all.find((v) => v.id === id)
				if (existing !== undefined) {
					const saved = { ...existing, view }
					yield* Ref.set(views, all.map((v) => (v.id === existing.id ? saved : v)))
					return saved
				}
				const slug = label.toLowerCase().replace(/[^a-z0-9]+/gu, "-").replace(/^-|-$/gu, "") || "view"
				const fresh = { id: all.some((v) => v.id === slug) ? `${slug}-${all.length + 1}` : slug, label, view }
				yield* Ref.set(views, [...all, fresh])
				return fresh
			})),
			deleteView: (id) => roundTrip(Ref.update(views, (all) => all.filter((v) => v.id !== id))),
		})
	}))
}

/** The implementation the app runs. Swap in your backend's Layer here. */
export const IssuesLive = Issues.sample
