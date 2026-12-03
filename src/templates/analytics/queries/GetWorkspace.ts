import { Query } from "@effect/ui"
import { SettingsTag, Workspace } from "../domain/Analytics.ts"
import { Analytics } from "../services/Analytics.ts"

/** The workspace's team, API keys and billing. */
export class GetWorkspace extends Query.Service<GetWorkspace>()("analytics/GetWorkspace", {
	success: Workspace,
	staleTime: "5 minutes",
	tags: [SettingsTag],
}) {
	static readonly layer = this.toLayer(Analytics.useSync((analytics) => () => analytics.workspace))
}
