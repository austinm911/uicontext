import { Query } from "effect/ui"
import { Schema } from "effect"
import { AnalyticsNotFound, ReportsTag, UserDetail } from "../domain/Analytics.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Analytics } from "../services/Analytics.ts"

/** One user with their recent activity. */
export class GetUser extends Query.Service<GetUser>()("analytics/GetUser", {
	args: { id: Schema.String },
	success: UserDetail,
	error: Schema.Union([AnalyticsNotFound, Unreachable]),
	staleTime: "5 minutes",
	tags: [ReportsTag],
}) {
	static readonly layer = this.toLayer(Analytics.useSync((analytics) => ({ id }) => analytics.user(id)))
}
