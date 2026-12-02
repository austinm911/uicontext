import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Outcome, accepted, pending, refused } from "../../../../src/domain/Outcome.ts"
import { PlainRules, RuleList } from "../../../../src/kit/Rules.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 48rem)" },
})

const mira = { id: "mira", name: "Mira Patel", kind: "person" } as const
const ben = { id: "ben", name: "Ben Okafor", kind: "person" } as const

// A team assistant's rules in plain words, for the support channel.
const lists: ReadonlyArray<RuleList> = [
	{
		id: "allow",
		label: "Allow",
		description: "It does these without asking.",
		limit: 10,
		placeholder: "Reply to customers in threads it was asked into",
		rules: [
			{ id: "a1", text: "Reply in threads it was mentioned in", actor: mira, at: "2026-11-03T12:00:00Z" },
			{ id: "a2", text: "Add labels and priorities to new tickets", actor: ben, at: "2026-11-20T12:00:00Z" },
		],
	},
	{
		id: "ask",
		label: "Ask first",
		description: "It stops and asks someone before these.",
		limit: 10,
		placeholder: "Refund more than $200",
		rules: [{ id: "k1", text: "Anything that spends money, including refunds and credits", actor: ben, at: "2026-10-12T12:00:00Z" }],
	},
]

const Message = UiSchema.TaggedEnum({
	RequestedAddRule: { list: Schema.String, text: Schema.String },
	RequestedRemoveRule: { list: Schema.String, id: Schema.String },
	CompletedAdd: { list: Schema.String, text: Schema.String },
	CompletedRemove: { list: Schema.String, id: Schema.String },
})

// stands in for the server: a save takes 700ms, and rules that reach every customer need an admin
const SaveAdd = Command.make("Example.SaveAdd", { args: { list: Schema.String, text: Schema.String } }, ({ list, text }) =>
	Effect.sleep("700 millis").pipe(Effect.as(Message.CompletedAdd({ list, text }))),
)
const SaveRemove = Command.make("Example.SaveRemove", { args: { list: Schema.String, id: Schema.String } }, ({ list, id }) =>
	Effect.sleep("700 millis").pipe(Effect.as(Message.CompletedRemove({ list, id }))),
)

export const SupportRules = Html.component({
	name: "SupportRules",
	model: Schema.Struct({ lists: Schema.Array(RuleList), outcomes: Schema.Array(Outcome), next: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ lists, outcomes: [], next: 1 }),
	update: {
		RequestedAddRule: ($, { list, text }) =>
			$.evolve({ outcomes: (all) => [...all.filter((o) => o.request !== list), pending(list)] }).run(SaveAdd.make({ list, text })),
		CompletedAdd: ($, { list, text }) => {
			const others = $.model.outcomes.filter((o) => o.request !== list)
			if (/\b(every|all) customers?\b/iu.test(text)) {
				return $.evolve({ outcomes: [...others, refused(list, "Rules that reach every customer need an admin. Ask Ben, or narrow the rule.")] })
			}
			return $.evolve({
				outcomes: [...others, accepted(list)],
				next: (n) => n + 1,
				lists: (all) =>
					all.map((l) =>
						l.id === list
							? { ...l, rules: [...l.rules, { id: `new-${$.model.next}`, text, actor: mira, at: "2026-12-01T12:00:00Z" }] }
							: l,
					),
			})
		},
		RequestedRemoveRule: ($, { list, id }) =>
			$.evolve({ outcomes: (all) => [...all.filter((o) => o.request !== id), pending(id)] }).run(SaveRemove.make({ list, id })),
		CompletedRemove: ($, { list, id }) =>
			$.evolve({
				outcomes: (all) => all.filter((o) => o.request !== id),
				lists: (all) => all.map((l) => (l.id === list ? { ...l, rules: l.rules.filter((r) => r.id !== id) } : l)),
			}),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			PlainRules(h, {
				props: {
					agentId: "rules-support",
					label: "Support assistant rules",
					precedence: "When an Ask first rule and an Allow rule both match, it asks.",
					lists: model.lists,
					outcomes: model.outcomes,
					timeZone: "UTC",
					recent: [
						{
							id: "c1",
							text: "Post the daily ticket summary to #support",
							result: "Held for approval, 2 hours ago",
							list: "allow",
							suggestion: "Post the daily ticket summary to #support",
						},
						{ id: "c2", text: "Email every customer about the outage", result: "Stopped by Ben", list: "ask" },
					],
					can: ["edit"],
				},
				onEmit: {
					RequestedAdd: ({ list, text }) => Message.RequestedAddRule({ list, text }),
					RequestedRemove: ({ list, id }) => Message.RequestedRemoveRule({ list, id }),
				},
			}),
		),
})

export const example = {
	title: "Rules in your words",
	description:
		"Sentences in Allow and Ask first lists. A new rule shows at once while it saves; a refused one comes back to edit. Ctrl+Enter adds, Escape cancels.",
	order: 2,
}
