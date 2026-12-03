import { Query } from "@effect/ui"
import { MailTag, Settings } from "../domain/Mail.ts"
import { Mail } from "../services/Mail.ts"

/** Signatures, filters and the vacation reply. */
export class GetSettings extends Query.Service<GetSettings>()("email/GetSettings", {
	success: Settings,
	staleTime: "5 minutes",
	tags: [MailTag],
}) {
	static readonly layer = this.toLayer(Mail.useSync((mail) => () => mail.settings))
}
