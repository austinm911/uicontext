import { Query } from "effect/ui"
import { Schema } from "effect"
import { Org, HelpdeskTag } from "../domain/Helpdesk.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Helpdesk } from "../services/Helpdesk.ts"

/** Every organization. */
export class ListOrgs extends Query.Service<ListOrgs>()("helpdesk/ListOrgs", {
	success: Schema.Array(Org),
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [HelpdeskTag],
}) {
	static readonly layer = this.toLayer(Helpdesk.useSync((desk) => () => desk.orgs))
}
