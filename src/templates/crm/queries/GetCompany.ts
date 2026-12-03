import { Query } from "@effect/ui"
import { Schema } from "effect"
import { CompanyDetail, CrmNotFound, CrmTag } from "../domain/Crm.ts"
import { Crm } from "../services/Crm.ts"

/** One company with its people, deals and timeline. */
export class GetCompany extends Query.Service<GetCompany>()("crm/GetCompany", {
	args: { id: Schema.String },
	success: CompanyDetail,
	error: CrmNotFound,
	staleTime: "30 seconds",
	tags: [CrmTag],
}) {
	static readonly layer = this.toLayer(Crm.useSync((crm) => ({ id }) => crm.company(id)))
}
