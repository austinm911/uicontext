import { Query } from "effect/ui"
import { Schema } from "effect"
import { CrmTag, Deal } from "../domain/Crm.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Crm } from "../services/Crm.ts"

/** Every deal. Views filter, sort and group it on the client. */
export class ListDeals extends Query.Service<ListDeals>()("crm/ListDeals", {
	success: Schema.Array(Deal),
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [CrmTag],
}) {
	static readonly layer = this.toLayer(Crm.useSync((crm) => () => crm.deals))
}
