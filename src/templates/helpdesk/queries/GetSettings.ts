import { Query } from "effect/ui"
import { Settings, HelpdeskTag } from "../domain/Helpdesk.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Helpdesk } from "../services/Helpdesk.ts"

/** SLA targets, macros, the team and the channels. */
export class GetSettings extends Query.Service<GetSettings>()("helpdesk/GetSettings", {
	success: Settings,
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [HelpdeskTag],
}) {
	static readonly layer = this.toLayer(Helpdesk.useSync((desk) => () => desk.settings))
}
