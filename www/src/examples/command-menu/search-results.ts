import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { type CommandItem, CommandMenu } from "../../../../src/kit/CommandMenu.ts"
import { sx } from "../../../../src/Sx.ts"
import { color } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", justifyItems: "center", gap: 12 },
	ran: { margin: 0, color: color.muted, fontSize: 13 },
})

// what the app's search finds; in an app this comes from the server for each query
const people = [
	{ id: "maya", name: "Maya Chen", team: "Design" },
	{ id: "omar", name: "Omar Haddad", team: "Platform" },
	{ id: "lena", name: "Lena Fischer", team: "Support" },
]

const always: ReadonlyArray<CommandItem> = [
	{ id: "new-issue", label: "New issue", group: "Create", shortcut: ["C"] },
	{ id: "new-doc", label: "New document", group: "Create" },
]

const Message = UiSchema.TaggedEnum({
	Searched: { query: Schema.String },
	RequestedCommand: { id: Schema.String },
})

export const PeopleSearch = Html.component({
	name: "PeopleSearch",
	model: Schema.Struct({ query: Schema.String, ran: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ query: "", ran: null }),
	update: {
		Searched: ($, { query }) => $.evolve({ query }),
		RequestedCommand: ($, { id }) => $.evolve({ ran: id }),
	},
	view: (h, { query, ran }) => {
		const found = query.trim() === "" ? [] : people.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()))
		const commands: ReadonlyArray<CommandItem> = [
			...always,
			...found.map((person) => ({ id: `person:${person.id}`, label: person.name, group: "People", hint: person.team, keywords: [query] })),
		]
		return h.div.attrs(sx(styles.stack)).children(
			CommandMenu(h, {
				props: { agentId: "command-menu:people", commands, trigger: "Find people", placeholder: "Search people or run a command…", shortcut: false },
				onEmit: {
					RequestedCommand: ({ id }) => Message.RequestedCommand({ id }),
					Searched: ({ query }) => Message.Searched({ query }),
					Opened: () => undefined,
					Closed: () => undefined,
				},
			}),
			h.p.attrs({ role: "status", ...sx(styles.ran) }).children(ran === null ? "Open it and type “le” or “om”." : `Opened ${ran}`),
		)
	},
})

export const example = {
	title: "With search results",
	description: "`Searched` tells the app each query, and the app adds what it finds to `commands`.",
	order: 1,
}
