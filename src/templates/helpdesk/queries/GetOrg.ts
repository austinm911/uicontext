import { Query } from "effect/ui"
import { Schema } from "effect"
import { OrgDetail, HelpdeskNotFound, HelpdeskTag } from "../domain/Helpdesk.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Helpdesk } from "../services/Helpdesk.ts"

/** One organization, its people and their tickets. */
export class GetOrg extends Query.Service<GetOrg>()("helpdesk/GetOrg", {
	args: { id: Schema.String },
	success: OrgDetail,
	error: Schema.Union([HelpdeskNotFound, Unreachable]),
	staleTime: "30 seconds",
	tags: [HelpdeskTag],
}) {
	static readonly layer = this.toLayer(Helpdesk.useSync((desk) => ({ id }) => desk.org(id)))
}
