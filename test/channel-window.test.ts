import { Html, HtmlServer } from "effect/ui/html"
import { Effect, Schema } from "effect"
import { describe, expect, it } from "vitest"
import { Channel, type ChannelMessage } from "../src/Channel.ts"

// A history of thousands draws only its newest page, reaching back to the "New" line.

const messages = (n: number): ReadonlyArray<ChannelMessage> =>
	Array.from({ length: n }, (_, i) => ({
		id: `m${i}`,
		actor: { id: i % 2 === 0 ? "ada" : "alan", name: i % 2 === 0 ? "Ada" : "Alan", kind: "person" as const },
		at: new Date(Date.UTC(2026, 10, 1) + i * 60_000).toISOString(),
		body: `message ${i}.`,
	}))

const render = (lastRead?: string) => {
	const Page = Html.component({ name: "ChannelWindowPage", model: Schema.Struct({}), message: Schema.Never }).make({
		init: () => ({}),
		update: ($) => $.model,
		view: (h) => Channel(h, { props: { label: "#general", messages: messages(3000), me: "ada", ...(lastRead === undefined ? {} : { lastRead }) }, onEmit: {} as never }),
	})
	return Effect.runPromise(HtmlServer.renderToHtml(Page, {})).then(({ html }) => html)
}

describe("channel window", () => {
	it("draws the newest page of a long history", async () => {
		const html = await render()
		expect(html).toContain("message 2999.")
		expect(html).toContain("message 2900.")
		expect(html).not.toContain("message 2899.")
		expect(html.match(/data-anchor/g)?.length).toBe(100)
	})

	it("reaches back to the first unread message", async () => {
		const html = await render("m2500")
		expect(html).toContain("message 2501.")
		expect(html).toContain("message 2491.")
		expect(html).not.toContain("message 2490.")
	})
})
