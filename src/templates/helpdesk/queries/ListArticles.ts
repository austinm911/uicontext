import { Query } from "effect/ui"
import { Schema } from "effect"
import { Article, HelpdeskTag } from "../domain/Helpdesk.ts"
import { Unreachable } from "../../shared/sample.ts"
import { Helpdesk } from "../services/Helpdesk.ts"

/** Every help article, drafts included. */
export class ListArticles extends Query.Service<ListArticles>()("helpdesk/ListArticles", {
	success: Schema.Array(Article),
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [HelpdeskTag],
}) {
	static readonly layer = this.toLayer(Helpdesk.useSync((desk) => () => desk.articles))
}
