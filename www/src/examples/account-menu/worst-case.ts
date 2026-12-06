import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { type AccountWorkspace, AccountMenu } from "../../../../src/AccountMenu.ts"
import { only } from "../../../../src/Emit.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { aleksandra, germanLabel, longEmail } from "../_shared/worst-case.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.md },
	sidebar: { inlineSize: "min(100%, 240px)", padding: space.sm, borderRadius: corner.card, backgroundColor: color.app, boxShadow: `inset 0 0 0 1px ${color.line}` },
})

// a long workspace name and an email with nowhere to break, "X", Arabic and Chinese names, emoji
// marks, 1,284 members, a workspace with no detail, and fourteen workspaces to scroll through;
// then a person with a long name, no workspace and no email
const workspaces: ReadonlyArray<AccountWorkspace> = [
	{ id: "northwind", name: "Northwind Industries Holdings International Logistics", detail: "Enterprise plan · 1,284 members" },
	{ id: "de", name: germanLabel, detail: "Team plan · 12 members" },
	{ id: "x", name: "X" },
	{ id: "ar", name: "شركة الهاشمي للتجارة", detail: "خطة الفريق · ٤٨ عضوًا" },
	{ id: "zh", name: "王秀英的工作室", mark: "王" },
	{ id: "emoji", name: "🌱 Weekend projects", mark: "🌱", detail: "Free plan · Just you" },
	...Array.from({ length: 8 }, (_, i) => ({ id: `client-${i}`, name: `Client ${i + 1}`, detail: "Guest" })),
]

const Message = UiSchema.TaggedEnum({ RequestedWorkspace: { id: Schema.String } })

export const AccountMenuWorstCase = Html.component({
	name: "AccountMenuWorstCase",
	model: Schema.Struct({ workspace: Schema.String }),
	message: Message,
}).make({
	init: () => ({ workspace: "northwind" }),
	update: { RequestedWorkspace: ($, { id }) => $.evolve({ workspace: id }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.stack)).children(
			h.div.key("workspaces").attrs(sx(styles.sidebar)).children(
				AccountMenu(h, {
					key: "workspaces",
					props: {
						agentId: "account-worst",
						person: { id: aleksandra.id, name: aleksandra.name, kind: "person", email: longEmail },
						workspace: workspaces.find((w) => w.id === model.workspace) ?? workspaces[0]!,
						workspaces,
						items: [
							{ id: "settings", label: "Settings", href: "#settings", shortcut: "G S" },
							{ id: "de", label: germanLabel, href: "#notifications" },
							{ id: "help", label: "Help, keyboard shortcuts and what’s new this week", href: "#help", shortcut: "Ctrl Shift ?" },
						],
					},
					onEmit: only({ RequestedWorkspace: ({ id }) => Message.RequestedWorkspace({ id }) }),
				}),
			),
			h.div.key("person").attrs(sx(styles.sidebar)).children(
				AccountMenu(h, {
					key: "person",
					props: { agentId: "account-worst-person", person: { id: "christopher", name: "Christopher Alexander Montgomery III", kind: "person" }, signOut: false },
				}),
			),
		),
})

export const example = { title: "Worst case" }
