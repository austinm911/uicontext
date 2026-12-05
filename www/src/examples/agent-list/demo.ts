import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { AgentList, AgentRow } from "../../../../src/AgentList.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { agents } from "./agents.ts"

export const example = {
	title: "A console's agents",
	description: "Pick an agent and its dot clears. Recruiting's face bobs while it works; hover it to see what it's on.",
	order: 1,
}

const Message = UiSchema.TaggedEnum({ PickedAgent: { agent: Schema.String } })

const styles = stylex.create({ frame: { width: "min(100%, 22rem)", padding: space.sm, borderRadius: corner.card, backgroundColor: color.raised } })

export const ConsoleAgents = Html.component({
	name: "ConsoleAgents",
	model: Schema.Struct({ open: Schema.String, read: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ open: "chief", read: [] }),
	update: { PickedAgent: ($, { agent }) => $.evolve({ open: agent, read: (read) => [...read, agent] }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(AgentList(h, {
			label: "Agents",
			children: agents.map((agent) => AgentRow(h, {
				key: agent.id, name: agent.name, persona: agent.persona, state: agent.state, stamp: agent.stamp, preview: agent.status,
				unread: agent.unread && !model.read.includes(agent.id), current: agent.id === model.open,
				...(agent.activity === undefined ? {} : { activity: agent.activity }),
				onSelect: Message.PickedAgent({ agent: agent.id }),
			})),
		})),
})
