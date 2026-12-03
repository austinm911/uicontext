import { Query } from "@effect/ui"
import { Funnels, ReportArgs, ReportsTag } from "../domain/Analytics.ts"
import { Analytics } from "../services/Analytics.ts"

/** The signup funnel and weekly retention cohorts. */
export class GetFunnels extends Query.Service<GetFunnels>()("analytics/GetFunnels", {
	args: ReportArgs.fields,
	success: Funnels,
	staleTime: "5 minutes",
	tags: [ReportsTag],
}) {
	static readonly layer = this.toLayer(Analytics.useSync((analytics) => (args) => analytics.funnels(args)))
}
