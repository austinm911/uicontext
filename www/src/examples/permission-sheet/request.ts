import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { PermissionRequest } from "../../../../src/kit/PermissionSheet.ts"

export const example = {
	title: "When a task asks",
	description: "Each app with its scope, and a warning where it reaches far. Deny or Allow for this session; the answer stays as a receipt.",
	order: 2,
}

const Message = UiSchema.TaggedEnum({ Answered: { allow: Schema.Boolean }, ClickedReset: {} })

export const AskToUse = Html.component({
	name: "PermissionRequestExample",
	model: Schema.Struct({ state: Schema.Literals(["pending", "allowed", "denied"]) }),
	message: Message,
}).make({
	init: () => ({ state: "pending" }),
	update: {
		Answered: ($, { allow }) => $.evolve({ state: allow ? "allowed" : "denied" }),
		ClickedReset: ($) => $.evolve({ state: "pending" }),
	},
	view: (h, model) => h.div.children(
		PermissionRequest(h, {
			agent: "Work",
			state: model.state,
			apps: [
				{ id: "chat", name: "Team chat", mark: { letter: "T", tone: "purple" }, scope: "full", warning: "Can post as you" },
				{ id: "books", name: "Accounting", mark: { letter: "A", tone: "orange" }, scope: "view" },
			],
			note: "You'll be asked again next task. Change this for good in Permissions.",
			onAllow: Message.Answered({ allow: true }),
			onDeny: Message.Answered({ allow: false }),
		}),
		model.state !== "pending" && Button(h, { size: "sm", emphasis: "ghost" }).on("click", Message.ClickedReset()).children("Ask again"),
	),
})
