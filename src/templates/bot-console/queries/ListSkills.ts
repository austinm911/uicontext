import { Query } from "@effect/ui"
import { Schema } from "effect"
import { Skill, SkillsTag } from "../domain/Bot.ts"
import { Bots } from "../services/Bots.ts"

/** A bot's skills. */
export class ListSkills extends Query.Service<ListSkills>()("bot-console/ListSkills", {
	args: { bot: Schema.String },
	success: Schema.Array(Skill),
	staleTime: "30 seconds",
	tags: [SkillsTag],
}) {
	static readonly layer = this.toLayer(Bots.useSync((bots) => ({ bot }) => bots.skills(bot)))
}
