import { Query } from "effect/ui"
import { Schema } from "effect"
import { CrmTag, Person } from "../domain/Crm.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Crm } from "../services/Crm.ts"

/** Every person. */
export class ListPeople extends Query.Service<ListPeople>()("crm/ListPeople", {
	success: Schema.Array(Person),
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [CrmTag],
}) {
	static readonly layer = this.toLayer(Crm.useSync((crm) => () => crm.people))
}
