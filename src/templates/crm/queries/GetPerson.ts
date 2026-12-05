import { Query } from "effect/ui"
import { Schema } from "effect"
import { CrmNotFound, CrmTag, PersonDetail } from "../domain/Crm.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Crm } from "../services/Crm.ts"

/** One person with their company, deals, timeline and tasks. */
export class GetPerson extends Query.Service<GetPerson>()("crm/GetPerson", {
	args: { id: Schema.String },
	success: PersonDetail,
	error: Schema.Union([CrmNotFound, Unreachable]),
	staleTime: "30 seconds",
	tags: [CrmTag],
}) {
	static readonly layer = this.toLayer(Crm.useSync((crm) => ({ id }) => crm.person(id)))
}
