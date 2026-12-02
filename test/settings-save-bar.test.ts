import { Html, HtmlServer } from "@effect/ui/html"
import { Effect, Schema } from "effect"
import { describe, expect, it } from "vitest"
import { type SettingsSaveState, SettingsSaveBar } from "../src/kit/Settings.ts"

const Bar = Html.component({
	name: "Bar",
	props: Schema.Struct({ state: Schema.Literals(["clean", "dirty", "saving", "saved", "failed"]), changes: Schema.Number }),
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) =>
		SettingsSaveBar(h, {
			state: h.props.state as SettingsSaveState,
			changes: h.props.changes,
			error: "That web address is taken. Choose another.",
			onSave: undefined as never,
			onDiscard: undefined as never,
		}),
})

const render = (state: SettingsSaveState, changes = 2) =>
	Effect.runPromise(Effect.map(HtmlServer.renderToHtml(Bar, { state, changes }), (r) => r.html))

describe("SettingsSaveBar", () => {
	it("says how many changes wait, then saving, saved, or why it failed", async () => {
		expect(await render("clean")).not.toContain("Unsaved changes")
		expect(await render("dirty")).toContain("2 unsaved changes")
		expect(await render("dirty", 1)).toContain("1 unsaved change<")
		expect(await render("saving")).toContain("Saving…")
		expect(await render("saved")).toContain("Saved")
		const failed = await render("failed")
		expect(failed).toContain('role="alert"')
		expect(failed).toContain("Try again")
	})
})
