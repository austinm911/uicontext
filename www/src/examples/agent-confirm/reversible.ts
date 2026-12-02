import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import * as Agent from "../../../../src/agent/Agent.ts"
import { AgentConfirm } from "../../../../src/agent/AgentConfirm.ts"
import { Button } from "../../../../src/Button.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { callTool, outcomeOf } from "../_shared/agent.ts"

export const example = {
	title: "An action that can be undone",
	description: "Archiving can be reversed, so the dialog offers to stop asking for it until the page reloads.",
	order: 2,
}

const Message = UiSchema.TaggedEnum({
	ClickedArchive: { channel: Schema.String },
	ClickedRestore: {},
	ClickedAskAgent: {},
	CompletedAskAgent: { outcome: Schema.String },
})

type Model = { readonly open: ReadonlyArray<string>; readonly archived: ReadonlyArray<string>; readonly outcome: string }

const ChannelsAgent = Agent.contract({
	component: "Channels",
	message: Message,
	id: () => "channels-archive",
	label: () => "Quiet channels",
	snapshot: { schema: Schema.Struct({ open: Schema.Array(Schema.String) }), from: (model: Model) => ({ open: model.open }) },
	actions: {
		ClickedArchive: {
			description: "Archive a channel. Its messages stay searchable, and it can be restored.",
			consequential: true,
			// a person may allow it for the rest of the session
			reversible: true,
			check: (model, _props, m: { readonly channel: string }) =>
				model.open.includes(m.channel) ? undefined : `#${m.channel} isn't open.`,
			targetOf: (_model, _props, m: { readonly channel: string }) => ({ channel: m.channel }),
		},
	},
})

const AskAgent = Command.make("AskAgentToArchive", { args: { channel: Schema.String } }, ({ channel }) =>
	callTool(
		"page_act",
		{ steps: [{ id: "channels-archive", action: "ClickedArchive", input: { channel }, target: { channel } }] },
		["Channels.*"],
	).pipe(
		Effect.map((result) =>
			Message.CompletedAskAgent({ outcome: outcomeOf(result, { done: `Archived #${channel}.`, denied: `Denied. #${channel} stays open.` }) }),
		),
	),
)

const styles = stylex.create({
	frame: { display: "grid", gap: space.md, inlineSize: "min(100%, 30rem)" },
	list: { margin: 0, paddingInlineStart: space.xl, color: color.fg, fontSize: font.base },
	row: { display: "flex", flexWrap: "wrap", gap: space.md },
	outcome: { margin: 0, minBlockSize: "1.5em", fontSize: font.sm, color: color.muted },
})

const CHANNELS = ["launch-2025", "offsite-planning", "q3-hiring", "old-website"]

export const QuietChannels = Html.component({
	name: "QuietChannels",
	model: Schema.Struct({ open: Schema.Array(Schema.String), archived: Schema.Array(Schema.String), outcome: Schema.String }),
	message: Message,
}).make({
	init: () => ({ open: CHANNELS, archived: [], outcome: "" }),
	subscriptions: ($) => [ChannelsAgent($)],
	update: {
		ClickedArchive: ($, { channel }) =>
			$.evolve({ open: (all) => all.filter((c) => c !== channel), archived: (all) => [...all, channel] }),
		ClickedRestore: ($) => $.evolve({ open: CHANNELS, archived: [], outcome: "" }),
		ClickedAskAgent: ($) => {
			const next = $.model.open[0]
			return next === undefined
				? $.model
				: $.evolve({ outcome: "Waiting for your answer…" }).run(AskAgent.make({ channel: next }))
		},
		CompletedAskAgent: ($, { outcome }) => $.evolve({ outcome }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			model.open.length > 0
				? h.ul.attrs(sx(styles.list)).children(...model.open.map((c) => h.li.key(c).children(`#${c}`)))
				: h.p.attrs(sx(styles.outcome)).children("Every quiet channel is archived."),
			h.div.attrs(sx(styles.row)).children(
				Button(h, {})
					.disabled(model.open.length === 0)
					.on("click", Message.ClickedAskAgent())
					.children("Ask the agent to archive the next one"),
				Button(h, { emphasis: "ghost" })
					.disabled(model.archived.length === 0)
					.on("click", Message.ClickedRestore())
					.children("Restore all"),
			),
			h.p.attrs({ role: "status", ...sx(styles.outcome) }).children(model.outcome),
			AgentConfirm(h, {}),
		),
})
