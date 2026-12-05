import { describe, expect, it } from "vitest"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { LoadMore, QueryView } from "../src/QueryView.ts"
import { ssr, textOf } from "./kit-harness.ts"

const page = (view: (h: Html.H<never>) => unknown) =>
	Html.component({ name: "Page", model: Schema.Struct({}), message: Schema.Never }).make({ init: () => ({}), update: ($) => $.model, view: (h) => view(h as never) as never })

const show = (result: AsyncResult.AsyncResult<ReadonlyArray<string>, { readonly _tag: "Unreachable" }>) =>
	ssr(page((h) => h.div.children(QueryView(h, result, {
		label: "Loading notes",
		isEmpty: (notes) => notes.length === 0,
		empty: () => h.p.children("No notes yet"),
		copy: { Unreachable: "Couldn't reach the server." },
		ready: (notes, { refreshing }) => h.ul.attrs({ "aria-busy": refreshing ? "true" : undefined }).children(notes.map((n) => h.li.key(n).children(n))),
	}))), {})

describe("query view", () => {
	it("shows a skeleton while nothing has arrived", async () => {
		const html = await show(AsyncResult.initial(true))
		expect(html).toContain("Loading notes")
		expect(html).not.toContain("No notes yet")
	})

	it("says what failed, never the empty state", async () => {
		const html = await show(AsyncResult.fail({ _tag: "Unreachable" } as const))
		expect(textOf(html)).toContain("Couldn't reach the server.")
		expect(html).toContain('role="alert"')
		expect(html).not.toContain("No notes yet")
	})

	it("shows the empty state when the value is empty, and the content when it isn't", async () => {
		expect(await show(AsyncResult.success([]))).toContain("No notes yet")
		const ready = await show(AsyncResult.success(["Call Ana"], { waiting: true }))
		expect(textOf(ready)).toContain("Call Ana")
		expect(ready).toContain('aria-busy="true"')
	})

	it("asks for more only while more exist", async () => {
		const Message = UiSchema.TaggedEnum({ ClickedMore: {} })
		const more = (hasMore: boolean, loadingMore: boolean) =>
			ssr(Html.component({ name: "List", model: Schema.Struct({}), message: Message }).make({
				init: () => ({}),
				update: { ClickedMore: ($) => $.model },
				view: (h) => h.div.children(LoadMore(h, { hasMore, loadingMore, onMore: Message.ClickedMore(), label: "Load older runs" })),
			}), {})
		expect(textOf(await more(true, false))).toContain("Load older runs")
		expect(await more(true, true)).toContain("disabled")
		expect(textOf(await more(false, false))).not.toContain("Load")
	})
})
