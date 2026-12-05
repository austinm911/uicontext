import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { afterEach, it } from "vitest"
import { userEvent } from "vitest/browser"
import { Decision, Diff } from "../../src/kit/Diff.ts"
import { find, mount, until } from "./harness.ts"

// Deciding a change disables the pressed button; focus goes on to the next change, not the page.

const before = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l"].join("\n")
const after = ["a", "B", "c", "d", "e", "f", "g", "h", "i", "j", "K", "l"].join("\n")

const Message = UiSchema.TaggedEnum({ Decided: { hunk: Schema.String, decision: Decision } })
const Host = Html.component({
	name: "DiffDecisionHost",
	model: Schema.Struct({ decisions: Schema.Record(Schema.String, Decision) }),
	message: Message,
}).make({
	init: () => ({ decisions: {} }),
	update: { Decided: ($, { hunk, decision }) => $.evolve({ decisions: (d) => ({ ...d, [hunk]: decision }) }) },
	view: (h, model) =>
		Diff(h, {
			props: { id: "letters", title: "letters.txt", before, after, perHunk: true, context: 1, decisions: model.decisions },
			onEmit: {
				RequestedDecide: ({ hunk, decision }) => Message.Decided({ hunk, decision }),
				RequestedDecideAll: () => undefined,
				RequestedComment: () => undefined,
				RequestedOpenComment: () => undefined,
			},
		}),
})

let dispose = async () => {}
afterEach(() => dispose())

it("moves focus to the next change after Accept, then to Reject on the last one", async () => {
	const mounted = mount(Host, {})
	dispose = mounted.dispose
	const first = await find<HTMLButtonElement>(mounted.root, "button[aria-label^='Accept the change']")
	const accepts = [...mounted.root.querySelectorAll<HTMLButtonElement>("button[aria-label^='Accept the change']")]
	const last = accepts.at(-1)!.getAttribute("aria-label")!
	first.focus()
	await userEvent.keyboard("{Enter}")
	await until(() => document.activeElement?.getAttribute("aria-label") === last, "focus on the next change")
	await userEvent.keyboard("{Enter}")
	await until(() => document.activeElement?.getAttribute("aria-label") === last.replace("Accept", "Reject"), "nothing left: focus on this change's other choice")
})
