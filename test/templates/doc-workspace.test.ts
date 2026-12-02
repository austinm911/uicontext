import { Effect, Layer } from "effect"
import { describe, expect, it } from "vitest"
import { DocWorkspaceRoute } from "../../src/templates/doc-workspace/routes.ts"
import { Docs } from "../../src/templates/doc-workspace/services/Docs.ts"
import { SampleLatency } from "../../src/templates/shared/sample.ts"

// The doc workspace's sample service: what a backend must do for the template to work, checked
// against the in-memory implementation, and the routes every screen links with.

const run = <A, E>(effect: Effect.Effect<A, E, Docs>) =>
	Effect.runPromise(effect.pipe(Effect.provide(Docs.sample.pipe(Layer.provide(Layer.succeed(SampleLatency, 0))))))

describe("doc workspace: sample Docs service", () => {
	it("lists the tree with links, favorites and the trash count", () =>
		run(Effect.gen(function* () {
			const docs = yield* Docs
			const workspace = yield* docs.workspace
			expect(workspace.pages).toHaveLength(13)
			expect(workspace.pages.find((p) => p.id === "p-spec")).toMatchObject({ title: "Shared docs spec", parent: "p-product", href: "/pages/p-spec" })
			expect(workspace.favorites).toEqual(["p-spec", "p-roadmap"])
			expect(workspace.trashed).toBe(1)
		})))

	it("opens a page with its database, comments and sharing", () =>
		run(Effect.gen(function* () {
			const docs = yield* Docs
			const detail = yield* docs.page("p-spec")
			expect(detail.page.blocks.some((b) => b.type === "database")).toBe(true)
			expect(detail.collections["tasks"]?.items).toHaveLength(5)
			expect(detail.threads.map((t) => t.id)).toEqual(["c-drift", "c-resolve"])
			expect(detail.anchors).toHaveLength(2)
			expect(detail.sharing.general).toBe("workspace")
			expect((yield* Effect.flip(docs.page("nope")))._tag).toBe("PageNotFound")
		})))

	it("creates, edits, moves and stars pages", () =>
		run(Effect.gen(function* () {
			const docs = yield* Docs
			const created = yield* docs.createPage({ parent: "p-eng", section: "workspace" })
			yield* docs.editPage(created.id, { title: "Postmortems", icon: "🧯" })
			yield* docs.movePage({ page: created.id, parent: null, section: "private", before: null })
			yield* docs.favoritePage(created.id, true)
			const workspace = yield* docs.workspace
			expect(workspace.pages.find((p) => p.id === created.id)).toMatchObject({ title: "Postmortems", icon: "🧯", section: "private" })
			expect(workspace.favorites).toContain(created.id)
			yield* docs.editPage(created.id, { icon: null })
			expect((yield* docs.page(created.id)).page.icon).toBeUndefined()
		})))

	it("moves a page and its subpages to the trash, and restores them", () =>
		run(Effect.gen(function* () {
			const docs = yield* Docs
			const next = yield* docs.trashPage("p-research")
			expect(next).toBe("p-product")
			const ids = (yield* docs.workspace).pages.map((p) => p.id)
			expect(ids).not.toContain("p-research")
			expect(ids).not.toContain("p-fieldwork")
			const [entry] = yield* docs.trash
			expect(entry?.page.id).toBe("p-research")
			expect(entry?.children.map((c) => c.id)).toEqual(["p-fieldwork", "p-pollen"])
			expect(yield* docs.restorePage("p-research")).toBe("p-research")
			expect((yield* docs.workspace).pages.map((p) => p.id)).toContain("p-fieldwork")
			yield* docs.deleteForever("p-pricing-old")
			expect(yield* docs.trash).toHaveLength(0)
		})))

	it("makes a database for a page's body, and stamps a new page as just edited", () =>
		run(Effect.gen(function* () {
			const docs = yield* Docs
			const embed = yield* docs.createCollection
			expect(embed).toMatchObject({ kind: "database", title: "Untitled database" })
			yield* docs.editPage("p-roadmap", { blocks: [{ id: "x", type: "database", content: [], embed }] })
			expect((yield* docs.page("p-roadmap")).collections[embed.id]?.items).toEqual([])
			const page = yield* docs.createPage({ parent: null, section: "private" })
			const created = yield* docs.page(page.id)
			expect(Date.now() - Date.parse(created.editedAt)).toBeLessThan(60_000)
		})))

	it("lists the pages that link to a page, with the linking words", () =>
		run(Effect.gen(function* () {
			const docs = yield* Docs
			const research = yield* docs.page("p-research")
			expect(research.linkedFrom).toEqual([{ id: "p-spec", title: "Shared docs spec", icon: "📝", excerpt: "Research lives in Research notes. Questions go to Theo Robinson." }])
			expect((yield* docs.page("p-roadmap")).linkedFrom).toEqual([])
		})))

	it("makes the day's note once, then answers the same page", () =>
		run(Effect.gen(function* () {
			const docs = yield* Docs
			const first = yield* docs.dailyNote({ day: "2026-12-02", title: "Wednesday, December 2", section: "private" })
			const again = yield* docs.dailyNote({ day: "2026-12-02", title: "Wednesday, December 2", section: "private" })
			expect(again).toBe(first)
			expect((yield* docs.workspace).pages.find((p) => p.id === first)).toMatchObject({ title: "Wednesday, December 2", section: "private" })
		})))

	it("moves the sample's times to now", () =>
		run(Effect.gen(function* () {
			const docs = yield* Docs
			const detail = yield* docs.page("p-spec")
			// the sample's newest comment was written 100 minutes before it ends
			const newest = Date.parse(detail.threads[1]!.comments[0]!.at)
			expect(Math.abs(Date.now() - newest - 100 * 60_000)).toBeLessThan(60_000)
		})))

	it("adds a database and edits its records", () =>
		run(Effect.gen(function* () {
			const docs = yield* Docs
			yield* docs.addDatabase("p-roadmap", "roadmap-1")
			const detail = yield* docs.page("p-roadmap")
			const embed = detail.page.blocks.find((b) => b.type === "database")?.embed
			expect(embed?.title).toBe("Untitled database")
			const record = yield* docs.addRecord(embed!.id)
			yield* docs.editRecord(embed!.id, record.id, "status", "done")
			yield* docs.editCollection(embed!.id, { title: "Milestones", view: "mine" })
			const collection = (yield* docs.page("p-roadmap")).collections[embed!.id]
			expect(collection).toMatchObject({ title: "Milestones", view: "mine" })
			expect(collection?.items[0]?.values["status"]).toBe("done")
		})))

	it("posts, edits, resolves and deletes comments", () =>
		run(Effect.gen(function* () {
			const docs = yield* Docs
			const range = { anchor: { block: "s4", offset: 0 }, focus: { block: "s4", offset: 5 } }
			const thread = yield* docs.postComment({ page: "p-spec", thread: null, body: "Rename this?", anchor: { range, quote: "Goals" } })
			yield* docs.postComment({ page: "p-spec", thread, body: "Yes, to Outcomes.", anchor: null })
			let detail = yield* docs.page("p-spec")
			const posted = detail.threads.find((t) => t.id === thread)
			expect(posted?.quote).toBe("Goals")
			expect(posted?.comments.map((c) => c.body)).toEqual(["Rename this?", "Yes, to Outcomes."])
			expect(detail.anchors.some((a) => a.id === thread)).toBe(true)
			yield* docs.editComment(posted!.comments[0]!.id, "Rename this section?")
			yield* docs.resolveThread(thread, true)
			yield* docs.deleteComment(posted!.comments[1]!.id)
			detail = yield* docs.page("p-spec")
			const after = detail.threads.find((t) => t.id === thread)
			expect(after).toMatchObject({ resolved: true, comments: [{ body: "Rename this section?" }] })
			expect(detail.anchors.find((a) => a.id === thread)?.resolved).toBe(true)
		})))

	it("changes who the page is shared with", () =>
		run(Effect.gen(function* () {
			const docs = yield* Docs
			yield* docs.changeSharing({ role: { id: "ana", role: "view" } })
			yield* docs.changeSharing({ remove: "product" })
			yield* docs.changeSharing({ general: "restricted" })
			const { sharing } = yield* docs.page("p-spec")
			expect(sharing.general).toBe("restricted")
			expect(sharing.entries.map((e) => [e.id, e.role])).toEqual([["maya", "full"], ["ana", "view"]])
		})))
})

describe("doc workspace: routes", () => {
	it("prints and parses every screen", () => {
		expect(DocWorkspaceRoute.print(DocWorkspaceRoute.Home())).toBe("/")
		expect(DocWorkspaceRoute.print(DocWorkspaceRoute.Page({ params: { id: "p-spec" } }))).toBe("/pages/p-spec")
		expect(DocWorkspaceRoute.print(DocWorkspaceRoute.Trash())).toBe("/trash")
		const parsed = DocWorkspaceRoute.parse("/pages/p-roadmap")
		expect(parsed._tag === "Some" && parsed.value._tag).toBe("Page")
		const unknown = DocWorkspaceRoute.parse("/nowhere/at/all")
		expect(unknown._tag === "Some" && unknown.value._tag).toBe("NotFound")
	})
})
