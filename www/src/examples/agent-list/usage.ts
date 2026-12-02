import type { Html } from "@effect/ui/html"
import { AgentList, AgentRow } from "../../../../src/kit/AgentList.ts"
import { formatStamp } from "../../../../src/domain/Time.ts"
import type { Persona } from "../../../../src/kit/Persona.ts"

interface Agent { readonly id: string; readonly name: string; readonly persona: Persona; readonly status: string; readonly at: string; readonly unread: boolean }

// each row links to its conversation; the time reads "7:34 PM", "Yesterday" or "Tuesday"
export const Agents = <M>(h: Html.H<M>, agents: ReadonlyArray<Agent>, open: string, now: string) =>
	AgentList(h, {
		label: "Agents",
		children: agents.map((agent) => AgentRow(h, {
			key: agent.id, href: `/agents/${agent.id}`, name: agent.name, persona: agent.persona,
			stamp: formatStamp(agent.at, now), preview: agent.status, unread: agent.unread, current: agent.id === open,
		})),
	})
