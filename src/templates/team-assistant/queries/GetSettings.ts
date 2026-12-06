import { Query } from "effect/ui"
import { AssistantSettings, SettingsTag } from "../domain/Team.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Team } from "../services/Team.ts"

/** What Scout is called, what it's told, and what it may do. */
export class GetSettings extends Query.Service<GetSettings>()("team-assistant/GetSettings", {
	success: AssistantSettings,
	error: Unreachable,
	staleTime: "5 minutes",
	tags: [SettingsTag],
}) {
	static readonly layer = this.toLayer(Team.useSync((team) => () => team.settings))
}
