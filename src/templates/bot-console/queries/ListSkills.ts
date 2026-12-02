import { Query } from "@effect/ui"
import { Schema } from "effect"
import { Skill } from "../domain/Agent.ts"
import { Agents } from "../services/Agents.ts"

export const SkillsTag = Query.Tag("bot-console/skills")

/** What an agent knows how to do. */
export class ListSkills extends Query.Service<ListSkills>()("bot-console/ListSkills", {
	args: { agent: Schema.String },
	success: Schema.Array(Skill),
	staleTime: "30 seconds",
	tags: [SkillsTag],
}) {
	static readonly layer = this.toLayer(Agents.useSync((agents) => ({ agent }) => agents.skills(agent)))
}
