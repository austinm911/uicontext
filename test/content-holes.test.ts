import { HtmlServer, Html } from "effect/ui/html"
import { Effect, Schema } from "effect"
import { describe, expect, it } from "vitest"

// Views leave holes (`cond ? x : null`) everywhere. Effect UI skips false, null and undefined in
// content, in arguments and in arrays one deep. An array inside an array is a type error.
const Holes = Html.component({ name: "Holes", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) => h.div.children(null, "a", [null, "b", false], undefined, h.span.children([undefined, "c"]), null),
})

describe("holes in content", () => {
	it("render as nothing on the server", async () => {
		const { html } = await Effect.runPromise(HtmlServer.renderToHtml(Holes, {}))
		expect(html).toContain("<div>ab<span>c</span></div>")
	})
})
