import { Query } from "effect/ui"
import { Schema } from "effect"
import { CrmTag, Touch } from "../domain/Crm.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Crm } from "../services/Crm.ts"

/** Every logged email, newest first. */
export class ListEmails extends Query.Service<ListEmails>()("crm/ListEmails", {
	success: Schema.Array(Touch),
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [CrmTag],
}) {
	static readonly layer = this.toLayer(Crm.useSync((crm) => () => crm.emails))
}
