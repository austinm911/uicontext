import { Query } from "@effect/ui"
import { Overview, ReportArgs, ReportsTag } from "../domain/Analytics.ts"
import { Analytics } from "../services/Analytics.ts"

/** The overview's numbers for a period and segment, beside the period before. */
export class GetOverview extends Query.Service<GetOverview>()("analytics/GetOverview", {
	args: ReportArgs.fields,
	success: Overview,
	staleTime: "5 minutes",
	tags: [ReportsTag],
}) {
	static readonly layer = this.toLayer(Analytics.useSync((analytics) => (args) => analytics.overview(args)))
}
