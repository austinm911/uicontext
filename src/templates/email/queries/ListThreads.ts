import { Query } from "@effect/ui"
import { Schema } from "effect"
import { MailTag, ThreadSummary } from "../domain/Mail.ts"
import { Mail } from "../services/Mail.ts"

/** Every conversation as a row. Mailboxes, the split inbox and search filter it on the client. */
export class ListThreads extends Query.Service<ListThreads>()("email/ListThreads", {
	success: Schema.Array(ThreadSummary),
	staleTime: "30 seconds",
	tags: [MailTag],
}) {
	static readonly layer = this.toLayer(Mail.useSync((mail) => () => mail.threads))
}
