import { Query } from "effect/ui"
import { Schema } from "effect"
import { CrmNotFound, CrmTag, DealDetail } from "../domain/Crm.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Crm } from "../services/Crm.ts"

/** One deal with its company, contacts, timeline and tasks. */
export class GetDeal extends Query.Service<GetDeal>()("crm/GetDeal", {
	args: { id: Schema.String },
	success: DealDetail,
	error: Schema.Union([CrmNotFound, Unreachable]),
	staleTime: "30 seconds",
	tags: [CrmTag],
}) {
	static readonly layer = this.toLayer(Crm.useSync((crm) => ({ id }) => crm.deal(id)))
}
