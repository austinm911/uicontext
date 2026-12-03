import { Query } from "@effect/ui"
import { Schema } from "effect"
import { AskTurn } from "../domain/Brain.ts"
import { ChatTag } from "../domain/Doc.ts"
import { Docs } from "../services/Docs.ts"

/** The Ask conversation, oldest question first. */
export class GetChat extends Query.Service<GetChat>()("doc-workspace/GetChat", {
	success: Schema.Array(AskTurn),
	staleTime: "5 minutes",
	tags: [ChatTag],
}) {
	static readonly layer = this.toLayer(Docs.useSync((docs) => () => docs.chat))
}
