import { Query } from "effect/ui"
import { Schema } from "effect"
import { Article, HelpdeskNotFound, HelpdeskTag } from "../domain/Helpdesk.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Helpdesk } from "../services/Helpdesk.ts"

/** One help article. */
export class GetArticle extends Query.Service<GetArticle>()("helpdesk/GetArticle", {
	args: { id: Schema.String },
	success: Article,
	error: Schema.Union([HelpdeskNotFound, Unreachable]),
	staleTime: "30 seconds",
	tags: [HelpdeskTag],
}) {
	static readonly layer = this.toLayer(Helpdesk.useSync((desk) => ({ id }) => desk.article(id)))
}
