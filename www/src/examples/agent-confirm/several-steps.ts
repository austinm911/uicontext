import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import * as Agent from "../../../../src/agent/Agent.ts"
import { AgentConfirm } from "../../../../src/agent/AgentConfirm.ts"
import { Button } from "../../../../src/Button.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { callTool, errorOf } from "../_shared/agent.ts"

export const example = {
	title: "Several steps waiting",
	description: "Three agents ask at once. The dialog shows the oldest first and says how many more wait.",
	order: 3,
}

const Issue = Schema.Struct({ key: Schema.String, title: Schema.String, closed: Schema.Boolean })

const Message = UiSchema.TaggedEnum({
	ClickedClose: { key: Schema.String },
	ClickedReopen: {},
	ClickedAskAgents: {},
	CompletedAskAgents: { outcome: Schema.String },
})

type Model = { readonly issues: ReadonlyArray<typeof Issue.Type>; readonly outcome: string }

const IssuesAgent = Agent.contract({
	component: "StaleIssues",
	message: Message,
	id: () => "stale-issues",
	label: () => "Stale issues in Mobile",
	snapshot: { schema: Schema.Struct({ issues: Schema.Array(Issue) }), from: (model: Model) => ({ issues: model.issues }) },
	actions: {
		ClickedClose: {
			description: "Close an issue as won't fix",
			consequential: true,
			check: (model, _props, m: { readonly key: string }) =>
				model.issues.some((i) => i.key === m.key && !i.closed) ? undefined : `${m.key} isn't open.`,
			targetOf: (model, _props, m: { readonly key: string }) => model.issues.find((i) => i.key === m.key) ?? null,
		},
	},
})

const ISSUES = [
	{ key: "MOB-88", title: "Splash screen flickers on Android 12", closed: false },
	{ key: "MOB-102", title: "Offline banner overlaps the tab bar", closed: false },
	{ key: "MOB-131", title: "Old onboarding copy in Portuguese", closed: false },
]

// Three agents, each with its own call: a person answers them one at a time.
const AskAgents = Command.make("AskAgentsToClose", { args: { issues: Schema.Array(Issue) } }, ({ issues }) =>
	Effect.forEach(
		issues,
		(issue) =>
			callTool(
				"page_act",
				{ steps: [{ id: "stale-issues", action: "ClickedClose", input: { key: issue.key }, target: issue }] },
				["StaleIssues.*"],
			),
		{ concurrency: "unbounded" },
	).pipe(
		Effect.map((results) => {
			const closed = results.filter((r) => errorOf(r) === undefined).length
			return Message.CompletedAskAgents({ outcome: `Closed ${closed} of ${results.length}.` })
		}),
	),
)

const styles = stylex.create({
	frame: { display: "grid", gap: space.md, inlineSize: "min(100%, 32rem)" },
	list: { margin: 0, paddingInlineStart: space.xl, fontSize: font.base, color: color.fg },
	closed: { color: color.faint, textDecorationLine: "line-through" },
	row: { display: "flex", flexWrap: "wrap", gap: space.md },
	outcome: { margin: 0, minBlockSize: "1.5em", fontSize: font.sm, color: color.muted },
})

export const StaleIssues = Html.component({
	name: "StaleIssues",
	model: Schema.Struct({ issues: Schema.Array(Issue), outcome: Schema.String }),
	message: Message,
}).make({
	init: () => ({ issues: ISSUES, outcome: "" }),
	subscriptions: ($) => [IssuesAgent($)],
	update: {
		ClickedClose: ($, { key }) => $.evolve({ issues: (all) => all.map((i) => (i.key === key ? { ...i, closed: true } : i)) }),
		ClickedReopen: ($) => $.evolve({ issues: ISSUES, outcome: "" }),
		ClickedAskAgents: ($) =>
			$.evolve({ outcome: "Waiting for your answers…" }).run(
				AskAgents.make({ issues: $.model.issues.filter((i) => !i.closed) }),
			),
		CompletedAskAgents: ($, { outcome }) => $.evolve({ outcome }),
	},
	view: (h, model) => {
		const open = model.issues.filter((i) => !i.closed).length
		return h.div.attrs(sx(styles.frame)).children(
			h.ul
				.attrs(sx(styles.list))
				.children(
					...model.issues.map((i) =>
						h.li.key(i.key).attrs(sx(i.closed && styles.closed)).children(`${i.key} · ${i.title}`),
					),
				),
			h.div.attrs(sx(styles.row)).children(
				Button(h, {})
					.disabled(open === 0)
					.on("click", Message.ClickedAskAgents())
					.children(`Ask agents to close ${open === 1 ? "it" : `all ${open}`}`),
				Button(h, { emphasis: "ghost" })
					.disabled(open === ISSUES.length)
					.on("click", Message.ClickedReopen())
					.children("Reopen all"),
			),
			h.p.attrs({ role: "status", ...sx(styles.outcome) }).children(model.outcome),
			AgentConfirm(h, {}),
		)
	},
})
