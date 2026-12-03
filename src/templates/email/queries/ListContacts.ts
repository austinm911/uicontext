import { Query } from "@effect/ui"
import { Schema } from "effect"
import { Contact, MailTag } from "../domain/Mail.ts"
import { Mail } from "../services/Mail.ts"

/** People to suggest as recipients, most written-to first. */
export class ListContacts extends Query.Service<ListContacts>()("email/ListContacts", {
	success: Schema.Array(Contact),
	staleTime: "5 minutes",
	tags: [MailTag],
}) {
	static readonly layer = this.toLayer(Mail.useSync((mail) => () => mail.contacts))
}
