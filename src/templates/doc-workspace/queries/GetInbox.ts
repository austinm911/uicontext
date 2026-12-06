import { Query } from "effect/ui"
import { Schema } from "effect"
import { InboxItem, PagesTag, TreeTag } from "../domain/Doc.ts"
import { Docs } from "../services/Docs.ts"
import { Unreachable } from "../../shared/sample.ts"

/** Pages of yours whose verification runs out, and mentions of you, for the inbox. */
export class GetInbox extends Query.Service<GetInbox>()("doc-workspace/GetInbox", {
	success: Schema.Array(InboxItem),
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [PagesTag, TreeTag],
}) {
	static readonly layer = this.toLayer(Docs.useSync((docs) => () => docs.inbox))
}
