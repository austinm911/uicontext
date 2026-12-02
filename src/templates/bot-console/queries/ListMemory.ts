import { Query } from "@effect/ui"
import { Schema } from "effect"
import { MemoryEntry } from "../domain/Agent.ts"
import { Agents } from "../services/Agents.ts"

export const MemoryTag = Query.Tag("bot-console/memory")

/** What an agent remembers, and what it proposes to remember. */
export class ListMemory extends Query.Service<ListMemory>()("bot-console/ListMemory", {
	args: { agent: Schema.String },
	success: Schema.Array(MemoryEntry),
	staleTime: "30 seconds",
	tags: [MemoryTag],
}) {
	static readonly layer = this.toLayer(Agents.useSync((agents) => ({ agent }) => agents.memory(agent)))
}
