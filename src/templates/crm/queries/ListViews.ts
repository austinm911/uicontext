import { Query } from "effect/ui"
import { Schema } from "effect"
import { SavedView, ViewsTag } from "../domain/Crm.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Crm } from "../services/Crm.ts"

/** The deals table's saved views, in sidebar order. */
export class ListViews extends Query.Service<ListViews>()("crm/ListViews", {
	success: Schema.Array(SavedView),
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [ViewsTag],
}) {
	static readonly layer = this.toLayer(Crm.useSync((crm) => () => crm.views))
}
