import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { ConnectorCard, type ConnectorStatus } from "../../../../src/Connect.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({
	ConnectedMail: {},
	DisconnectedMail: {},
})

export const MailConnection = (h: Html.H<typeof Message.Type>, status: ConnectorStatus, account: string | undefined) =>
	ConnectorCard(h, {
		props: {
			id: "mail",
			name: "Mail",
			description: "Send email as you.",
			status,
			...(account === undefined ? {} : { account }),
			can: ["connect", "disconnect"],
			disconnectWarning: "Workflows that send email pause.",
		},
		onEmit: only({
			RequestedConnect: () => Message.ConnectedMail(),
			RequestedReconnect: () => Message.ConnectedMail(),
			RequestedDisconnect: () => Message.DisconnectedMail(),
		}),
	})
