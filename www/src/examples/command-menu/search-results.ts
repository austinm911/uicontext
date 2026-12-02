import { Component, Query, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { type CommandItem, CommandMenu } from "../../../../src/kit/CommandMenu.ts"
import { sx } from "../../../../src/Sx.ts"
import { color } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", justifyItems: "center", gap: 12 },
	ran: { margin: 0, color: color.muted, fontSize: 13 },
})

const Person = Schema.Struct({ id: Schema.String, name: Schema.String, team: Schema.String })

const directory = [
	{ id: "maya", name: "Maya Chen", team: "Design" },
	{ id: "omar", name: "Omar Haddad", team: "Platform" },
	{ id: "lena", name: "Lena Fischer", team: "Support" },
	{ id: "tomas", name: "Tomás Rivera", team: "Platform" },
	{ id: "priya", name: "Priya Natarajan", team: "Growth" },
]

// stands in for the app's people search: the server answers each query after a moment
class SearchPeople extends Query.Service<SearchPeople>()("example/SearchPeople", {
	args: { query: Schema.String },
	success: Schema.Array(Person),
	staleTime: "1 minute",
}) {
	static readonly layer = this.toLayer(({ query }) =>
		Effect.sleep("600 millis").pipe(
			Effect.as(directory.filter((p) => `${p.name} ${p.team}`.toLowerCase().includes(query.trim().toLowerCase()))),
		))
}

const always: ReadonlyArray<CommandItem> = [
	{ id: "new-issue", label: "New issue", group: "Create", shortcut: ["C"] },
	{ id: "new-doc", label: "New document", group: "Create" },
	{ id: "go-inbox", label: "Go to inbox", group: "Navigation", shortcut: ["G", "I"] },
]

const Message = UiSchema.TaggedEnum({
	Searched: { query: Schema.String },
	RequestedCommand: { id: Schema.String },
})

const PeopleSearchNoDeps = Html.component({
	name: "PeopleSearch",
	model: Schema.Struct({ query: Schema.String, ran: Schema.NullOr(Schema.String) }),
	message: Message,
	queries: {
		people: {
			query: SearchPeople,
			debounce: "150 millis",
			args: ({ model }) => (model.query.trim().length < 2 ? undefined : { query: model.query }),
		},
	},
}).make({
	init: () => ({ query: "", ran: null }),
	update: {
		Searched: ($, { query }) => $.evolve({ query }),
		RequestedCommand: ($, { id }) => $.evolve({ ran: id }),
	},
	view: (h, { query, ran }) => {
		const result = h.queries.people
		const searching = query.trim().length >= 2 && (AsyncResult.isInitial(result) || result.waiting)
		const found = AsyncResult.getOrElse(result, () => [])
		const commands: ReadonlyArray<CommandItem> = [
			...always,
			// the query is a keyword, so the server's own matches stay listed whatever the menu's matching thinks
			...found.map((person) => ({ id: `person:${person.id}`, label: person.name, group: "People", hint: person.team, keywords: [query] })),
		]
		return h.div.attrs(sx(styles.stack)).children(
			CommandMenu(h, {
				props: {
					agentId: "command-menu:people",
					commands,
					loading: searching,
					trigger: "Find people",
					placeholder: "Search people or run a command…",
					shortcut: false,
				},
				onEmit: {
					RequestedCommand: ({ id }) => Message.RequestedCommand({ id }),
					Searched: ({ query }) => Message.Searched({ query }),
					Opened: () => undefined,
					Closed: () => undefined,
				},
			}),
			h.p.attrs({ role: "status", ...sx(styles.ran) }).children(
				ran === null ? "Open it and type “om” or “platform”." : `Opened ${ran}`,
			),
		)
	},
})

export const PeopleSearch = PeopleSearchNoDeps.pipe(Component.provide(SearchPeople.layer))

export const example = {
	title: "With search results",
	description: "`Searched` tells the app each query. While the app looks, `loading` shows a bar, and what it finds joins `commands`.",
	order: 2,
}
