import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { type AccountWorkspace, AccountMenu } from "../../../../src/kit/AccountMenu.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, radius, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.md, justifyItems: "start" },
	// the top of a sidebar
	sidebar: { inlineSize: "min(100%, 260px)", padding: space.sm, borderRadius: radius.lg, backgroundColor: color.app, boxShadow: `inset 0 0 0 1px ${color.line}` },
	note: { margin: 0, minBlockSize: "1.4em", fontSize: font.sm, color: color.muted },
})

const workspaces: ReadonlyArray<AccountWorkspace> = [
	{ id: "northwind", name: "Northwind Freight", detail: "Business plan · 48 members" },
	{ id: "halcyon", name: "Halcyon Health", mark: "H", detail: "Team plan · 12 members" },
	{ id: "side", name: "Weekend projects", mark: "🌱", detail: "Free plan · Just you" },
]

const Message = UiSchema.TaggedEnum({
	RequestedWorkspace: { id: Schema.String },
	RequestedItem: { id: Schema.String },
	RequestedSignOut: {},
})

export const WorkspaceSwitcher = Html.component({
	name: "WorkspaceSwitcher",
	model: Schema.Struct({ workspace: Schema.String, note: Schema.String }),
	message: Message,
}).make({
	init: () => ({ workspace: "northwind", note: "Signed in as Maya Chen." }),
	update: {
		// the app switches: here it just takes the new id; a real one loads that workspace's data
		RequestedWorkspace: ($, { id }) =>
			$.evolve({ workspace: id, note: `Switched to ${workspaces.find((w) => w.id === id)?.name ?? id}.` }),
		RequestedItem: ($, { id }) => $.evolve({ note: id === "new-workspace" ? "The app would start a new workspace." : `Opened ${id}.` }),
		RequestedSignOut: ($) => $.evolve({ note: "The app would sign you out." }),
	},
	view: (h, { workspace, note }) =>
		h.div.attrs(sx(styles.stack)).children(
			h.div.attrs(sx(styles.sidebar)).children(
				AccountMenu(h, {
					props: {
						agentId: "account-demo",
						person: { id: "maya", name: "Maya Chen", kind: "person", email: "maya@northwind.example" },
						workspace: workspaces.find((w) => w.id === workspace) ?? workspaces[0]!,
						workspaces,
						items: [
							{ id: "new-workspace", label: "Create a workspace" },
							{ id: "settings", label: "Settings", href: "#settings", shortcut: "G S" },
							{ id: "members", label: "Invite and manage members", href: "#members" },
						],
					},
					onEmit: {
						RequestedWorkspace: ({ id }) => Message.RequestedWorkspace({ id }),
						RequestedItem: ({ id }) => Message.RequestedItem({ id }),
						RequestedSignOut: () => Message.RequestedSignOut(),
					},
				}),
			),
			h.p.attrs({ role: "status", ...sx(styles.note) }).children(note),
		),
})

export const example = { title: "Switching workspaces" }
