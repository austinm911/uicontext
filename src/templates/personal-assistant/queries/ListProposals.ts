import { Query } from "@effect/ui"
import { Schema } from "effect"
import { Proposal, ProposalsTag } from "../domain/Assistant.ts"
import { Assistant } from "../services/Assistant.ts"

/** What the assistant proposes, answered or waiting on a decision. */
export class ListProposals extends Query.Service<ListProposals>()("personal-assistant/ListProposals", {
	success: Schema.Array(Proposal),
	staleTime: "30 seconds",
	tags: [ProposalsTag],
}) {
	static readonly layer = this.toLayer(Assistant.useSync((assistant) => () => assistant.proposals))
}
