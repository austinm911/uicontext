import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import type { FormConfig, Item, Property } from "../../../../src/domain/Record.ts"
import { FormView } from "../../../../src/kit/FormView.ts"
import { Value } from "../../../../src/kit/Property.ts"

// A support request that asks only what each kind of request needs. "Steps to reproduce" and
// "Which browser?" appear for a bug, "Your plan" for a billing question. A question its condition
// hides isn't checked and isn't sent, even if it was answered before the person changed their mind.

const fields: ReadonlyArray<Property> = [
	{
		key: "kind",
		label: "Kind",
		kind: "select",
		options: [
			{ value: "bug", label: "Something's broken", tone: "red" },
			{ value: "billing", label: "Billing", tone: "green" },
			{ value: "question", label: "A question", tone: "blue" },
		],
	},
	{ key: "steps", label: "Steps to reproduce", kind: "text" },
	{
		key: "browser",
		label: "Browser",
		kind: "select",
		options: [
			{ value: "chromium", label: "Chromium-based" },
			{ value: "firefox", label: "Firefox" },
			{ value: "safari", label: "Safari" },
			{ value: "other", label: "Something else" },
		],
	},
	{
		key: "plan",
		label: "Plan",
		kind: "select",
		options: [
			{ value: "starter", label: "Starter" },
			{ value: "team", label: "Team" },
			{ value: "business", label: "Business" },
		],
	},
	{ key: "email", label: "Email", kind: "email" },
	{ key: "channel", label: "Channel", kind: "select", options: [{ value: "web", label: "Web form" }] },
]

const form: FormConfig = {
	title: "Contact support",
	description: "Tell us what you need. A person reads every request, usually within a working day.",
	fields: [
		{ key: "kind", label: "What do you need help with?", required: true },
		{ key: "title", label: "Summary", required: true, help: "One line, like a subject." },
		{
			key: "steps",
			label: "Steps to reproduce",
			required: true,
			help: "What you did, what you expected, and what happened.",
			when: { key: "kind", op: "is", value: ["bug"] },
		},
		{ key: "browser", label: "Which browser?", when: { key: "kind", op: "is", value: ["bug"] } },
		{ key: "plan", label: "Your plan", required: true, when: { key: "kind", op: "is", value: ["billing"] } },
		{ key: "email", label: "Where should we reply?", required: true },
		{ key: "channel", hidden: true },
	],
	defaults: { channel: "web" },
	submitLabel: "Send request",
	success: "We've got it. You'll hear from us at the address you gave.",
}

const Message = UiSchema.TaggedEnum({
	RequestedSubmitTicket: { request: Schema.String, values: Schema.Record(Schema.String, Value) },
})

export const SupportForm = Html.component({
	name: "SupportForm",
	model: Schema.Struct({ outcome: Schema.NullOr(Outcome) }),
	message: Message,
}).make({
	init: () => ({ outcome: null }),
	update: {
		RequestedSubmitTicket: ($, { request }) => $.evolve({ outcome: { _tag: "Accepted", request } }),
	},
	view: (h, { outcome }) =>
		FormView(h, {
			props: {
				label: "Contact support",
				agentId: "support-form",
				records: [] as ReadonlyArray<Item>,
				fields,
				view: { layout: "form", form },
				outcome,
			},
			onEmit: {
				RequestedSubmit: (e) => Message.RequestedSubmitTicket(e),
				RequestedEdit: () => undefined,
				RequestedOpen: () => undefined,
				RequestedCreate: () => undefined,
				RequestedAction: () => undefined,
				RequestedReorder: () => undefined,
				RequestedView: () => undefined,
				Selected: () => undefined,
			},
		}),
})

export const example = {
	title: "Questions that depend on an answer",
	description: "Pick \"Something's broken\" and the form asks for steps and a browser; pick Billing and it asks for your plan.",
	order: 2,
}
