import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Locator, TestHost } from "effect/ui/testing"
import { Effect, Schema } from "effect"
import { describe, expect, it } from "vitest"
import { Nav, type NavSection } from "../src/kit/Nav.ts"
import { run, ssr } from "./kit-harness.ts"

// K-NAV's `expanded`: honoured on the first render, followed when the app changes it (its data came
// in), and never over what the person closed.

const sections: ReadonlyArray<NavSection> = [
	{
		id: "teams",
		title: "Teams",
		items: [
			{ id: "eng", label: "Engineering", href: "/eng" },
			{ id: "eng-web", label: "Web", href: "/eng/web", parent: "eng" },
			{ id: "eng-web-issues", label: "Issues", href: "/eng/web/issues", parent: "eng-web" },
		],
	},
]

const LoadingMessage = UiSchema.TaggedEnum({ Loaded: {} })

/** passes `expanded` as an app does once its data is in: what it has first, then more */
const Loading = Html.component({
	name: "Loading",
	props: Schema.Struct({ first: Schema.Array(Schema.String) }),
	model: Schema.Struct({ expanded: Schema.Array(Schema.String) }),
	message: LoadingMessage,
}).make({
	init: ($) => ({ expanded: $.props.first }),
	update: { Loaded: ($) => $.evolve({ expanded: ["eng", "eng-web"] }) },
	view: (h, model) =>
		h.div.children(
			h.button.on("click", LoadingMessage.Loaded()).children("load"),
			Nav(h, {
				props: { label: "Workspace", sections, expanded: model.expanded },
				onEmit: {
					RequestedOpen: () => undefined,
					RequestedAction: () => undefined,
					RequestedAdd: () => undefined,
					RequestedMove: () => undefined,
					RequestedExpand: () => undefined,
					RequestedCollapse: () => undefined,
				},
			}),
		),
})

const key = (k: string) => ({ key: k, shift: false, ctrl: false, meta: false, alt: false })
const row = (root: TestHost.TestRoot<any, any, any, any>, label: string) =>
	root.all(Locator.attr("role", "treeitem")).find((n) => Locator.textOf(n).replace(/^›/u, "").startsWith(label))

describe("K-NAV expanded", () => {
	it("opens the items in `expanded` on the first render", async () => {
		const html = await ssr(Loading, { first: ["eng"] })
		expect(html).toMatch(/aria-expanded="true"[^>]*>.*Engineering/u)
		expect(html).toContain("Web")
	})

	it("follows `expanded` when the app changes it, and keeps what the person closed closed", () =>
		run(
			Effect.gen(function* () {
				const root = yield* TestHost.mount(Loading, { first: [] })
				yield* TestHost.settle
				expect(row(root, "Engineering")!.attrs).toMatchObject({ "aria-expanded": "false" })
				expect(row(root, "Web")).toBeUndefined()
				Locator.fire(root.get(Locator.text("load")), "click", {})
				yield* TestHost.settle
				expect(row(root, "Engineering")!.attrs).toMatchObject({ "aria-expanded": "true" })
				expect(row(root, "Web")!.attrs).toMatchObject({ "aria-expanded": "true" })
				Locator.fire(row(root, "Web")!, "keydown", key("ArrowLeft"))
				yield* TestHost.settle
				expect(row(root, "Web")!.attrs).toMatchObject({ "aria-expanded": "false" })
				Locator.fire(root.get(Locator.text("load")), "click", {})
				yield* TestHost.settle
				expect(row(root, "Web")!.attrs).toMatchObject({ "aria-expanded": "false" })
			}),
		))
})
