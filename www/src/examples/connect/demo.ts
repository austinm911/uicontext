import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { CatalogConnector, ConnectorCatalog } from "../../../../src/kit/Connect.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ frame: { inlineSize: "100%" } })

const Message = UiSchema.TaggedEnum({
	Connect: { id: Schema.String },
	Disconnect: { id: Schema.String },
	Finished: { id: Schema.String, status: Schema.Literals(["connected", "disconnected"]) },
})

// Stands in for the app's sign-in window and the provider's answer.
const Authorize = Command.make("ConnectionsDemo.Authorize", { args: { id: Schema.String, to: Schema.Literals(["connected", "disconnected"]) } }, ({ id, to }) =>
	Effect.sleep("900 millis").pipe(Effect.as(Message.Finished({ id, status: to }))))

const seed: ReadonlyArray<CatalogConnector> = [
	{ id: "chat", name: "Team Chat", category: "Communication", description: "Read channels you choose and post replies.", status: "connected", account: "ana@northwind.example", usedBy: "Used by 4 workflows", can: ["connect", "disconnect"], disconnectWarning: "4 workflows pause until you connect again." },
	{ id: "mail", name: "Mail", category: "Communication", description: "Send email as you.", status: "expired", account: "ana@northwind.example", detail: "Sign-in expired Nov 27. Workflows that send email are paused.", can: ["connect", "disconnect"] },
	{ id: "crm", name: "Pipeline CRM", category: "Sales", description: "Contacts, companies and deals.", status: "available", can: ["connect"] },
	{ id: "warehouse", name: "Data Warehouse", category: "Data", description: "Query and load tables.", status: "unavailable", lockedReason: "Turned off by your admin" },
]

export const Connections = Html.component({
	name: "Connections",
	model: Schema.Array(CatalogConnector),
	message: Message,
}).make({
	init: () => seed,
	update: {
		Connect: ($, { id }) =>
			$.set($.model.map((c) => (c.id === id ? { ...c, status: "connecting" as const, detail: "Approve access in the sign-in window." } : c))).run(Authorize.make({ id, to: "connected" })),
		Disconnect: ($, { id }) =>
			$.set($.model.map((c) => (c.id === id ? { ...c, status: "disconnecting" as const } : c))).run(Authorize.make({ id, to: "disconnected" })),
		Finished: ($, { id, status }) =>
			$.model.map((c) => { if (c.id !== id) return c; const { account: _account, detail: _detail, ...rest } = c; return status === "connected" ? { ...rest, status, account: "ana@northwind.example", can: ["connect", "disconnect"] as const } : { ...rest, status } }),
	},
	view: (h, connectors) =>
		h.div.attrs(sx(styles.frame)).children(
			ConnectorCatalog(h, {
				props: { label: "Connections", agentId: "connections-demo", connectors, searchable: true },
				onEmit: {
					RequestedConnect: ({ id }) => Message.Connect({ id }),
					RequestedReconnect: ({ id }) => Message.Connect({ id }),
					RequestedDisconnect: ({ id }) => Message.Disconnect({ id }),
					RequestedSecondary: () => undefined,
					RequestedApplies: () => undefined,
				},
			}),
		),
})

export const example = {
	title: "Connect, reconnect and disconnect",
	description: "Connecting shows progress until the app reports back; an expired sign-in offers Reconnect, and disconnecting says what stops first.",
	stage: "fill",
}
