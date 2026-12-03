import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { ConnectorCard } from "../../../../kit/Connect.ts"
import { sx } from "../../../../Sx.ts"
import { color, font, radius, space } from "../../../../tokens.stylex.ts"
import { TemplateIcon } from "../../../shared/Frame.ts"
import { homeHref } from "../../routes.ts"

// `/plugins`: the apps every agent can use. Connect one and any agent can work in it; disconnect it
// and the routines that need it pause. A real backend runs each connection's sign-in; here the sample
// waits a moment and connects.

const Plugin = Schema.Literals(["mail", "calendar", "crm", "bank"])
type Plugin = typeof Plugin.Type

export const PluginsPageMessage = UiSchema.TaggedEnum({
	RequestedConnectPlugin: { plugin: Plugin },
	RequestedDisconnectPlugin: { plugin: Plugin },
	CompletedConnect: { plugin: Plugin },
})

/** Stands in for a connection's sign-in: waits, then answers. */
const Connect = Command.make("bot-console/Connect", { args: { plugin: Plugin } }, ({ plugin }) =>
	Effect.as(Effect.sleep("700 millis"), PluginsPageMessage.CompletedConnect({ plugin })))

const plugins: ReadonlyArray<{ readonly id: Plugin; readonly name: string; readonly description: string; readonly account: string; readonly warning: string }> = [
	{ id: "mail", name: "Mail", description: "Read, sort and draft email. Sending waits for your OK.", account: "ada@harborpine.example", warning: "Inbox and Night Shift stop reading your email." },
	{ id: "calendar", name: "Calendar", description: "See your week and hold or move meetings.", account: "ada@harborpine.example", warning: "Calendar stops booking and moving meetings." },
	{ id: "crm", name: "CRM", description: "Read and update accounts, deals and call notes.", account: "Harbor & Pine", warning: "Chief of Staff and Outreach lose the account notes." },
	{ id: "bank", name: "Bank", description: "Read statements and prepare payments. Paying waits for your OK.", account: "Operating ••4417", warning: "Vendor Bills and Receipts stop reading statements." },
]

const styles = stylex.create({
	root: { containerType: "inline-size", display: "flex", flexDirection: "column", flexGrow: 1, minWidth: 0, minHeight: 0, backgroundColor: color.panel },
	head: { display: "flex", alignItems: "center", gap: space.sm, flexShrink: 0, minHeight: 52, paddingInline: space.lg,
		borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	back: { display: { default: "none", "@container (max-width: 639px)": "grid" }, placeItems: "center", width: 40, height: 40, borderRadius: radius.md, color: color.muted },
	title: { margin: 0, fontSize: font.base, fontWeight: 600 },
	body: { display: "flex", flexDirection: "column", gap: space.md, width: "100%", maxWidth: 640, marginInline: "auto", boxSizing: "border-box",
		padding: space.xl, overflowY: "auto", overscrollBehavior: "contain" },
	lead: { margin: 0, marginBottom: space.sm, color: color.muted, fontSize: font.sm, lineHeight: 1.5 },
})

const Model = Schema.Struct({ connected: Schema.Array(Plugin), connecting: Schema.Array(Plugin) })

export const PluginsPage = Html.component({
	name: "PluginsPage",
	model: Model,
	message: PluginsPageMessage,
	restore: (model) => ({ ...model, connecting: [] }),
}).make({
	init: () => ({ connected: ["mail", "calendar", "crm"], connecting: [] }),
	update: {
		RequestedConnectPlugin: ($, { plugin }) => $.evolve({ connecting: (all) => [...all, plugin] }).run(Connect.make({ plugin })),
		CompletedConnect: ($, { plugin }) => $.evolve({ connecting: (all) => all.filter((p) => p !== plugin), connected: (all) => [...all, plugin] }),
		RequestedDisconnectPlugin: ($, { plugin }) => $.evolve({ connected: (all) => all.filter((p) => p !== plugin) }),
	},
	view: (h, model) =>
		h.section.attrs({ "aria-labelledby": "plugins-title", ...sx(styles.root) }).children(
			h.header.attrs(sx(styles.head)).children(
				h.a.attrs({ href: homeHref, "aria-label": "All agents", ...sx(styles.back) }).children(TemplateIcon(h, "back", 18)),
				h.h1.attrs({ id: "plugins-title", ...sx(styles.title) }).children("Plugins"),
			),
			h.div.attrs(sx(styles.body)).children(
				h.p.attrs(sx(styles.lead)).children("Apps your agents can work in. Anything that sends, pays or deletes still waits for your OK."),
				plugins.map((p) => ConnectorCard(h, {
					key: p.id,
					props: {
						id: p.id, name: p.name, description: p.description,
						status: model.connecting.includes(p.id) ? "connecting" : model.connected.includes(p.id) ? "connected" : "available",
						...(model.connected.includes(p.id) ? { account: p.account } : {}),
						can: ["connect", "disconnect"], disconnectWarning: p.warning,
					},
					onEmit: {
						RequestedConnect: () => PluginsPageMessage.RequestedConnectPlugin({ plugin: p.id }),
						RequestedReconnect: () => PluginsPageMessage.RequestedConnectPlugin({ plugin: p.id }),
						RequestedDisconnect: () => PluginsPageMessage.RequestedDisconnectPlugin({ plugin: p.id }),
						RequestedSecondary: () => undefined,
						RequestedApplies: () => undefined,
					},
				})),
			),
		),
})
