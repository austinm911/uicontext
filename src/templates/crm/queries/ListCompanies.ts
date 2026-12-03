import { Query } from "@effect/ui"
import { Schema } from "effect"
import { Company, CrmTag } from "../domain/Crm.ts"
import { Crm } from "../services/Crm.ts"

/** Every company. */
export class ListCompanies extends Query.Service<ListCompanies>()("crm/ListCompanies", {
	success: Schema.Array(Company),
	staleTime: "30 seconds",
	tags: [CrmTag],
}) {
	static readonly layer = this.toLayer(Crm.useSync((crm) => () => crm.companies))
}
