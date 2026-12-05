import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { AgentList, AgentRow, PinnedAgents } from "../../../../src/AgentList.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { agents } from "./agents.ts"

export const example = {
	title: "A phone's home",
	description: "The agents opened most sit above the list as big faces, three across; more scroll sideways.",
	order: 2,
}

const styles = stylex.create({ phone: { width: "min(100%, 360px)", padding: space.md, borderRadius: corner.modal, backgroundColor: color.raised } })

export const PhoneHome = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.phone)).children(
		PinnedAgents(h, { label: "Pinned agents", agents: agents.slice(0, 4).map((a) => ({ id: a.id, name: a.name, persona: a.persona, state: a.state, href: `#${a.id}`, unread: a.unread })) }),
		AgentList(h, {
			label: "Agents",
			children: agents.slice(3).map((a) => AgentRow(h, { key: a.id, href: `#${a.id}`, name: a.name, persona: a.persona, stamp: a.stamp, preview: a.status, unread: a.unread })),
		}),
	)
