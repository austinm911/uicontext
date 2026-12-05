import { Component, Query, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { type CommandItem, CommandMenu } from "../../../../src/CommandMenu.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", justifyItems: "center", gap: space.lg },
	ran: { margin: 0, color: color.muted, fontSize: font.sm },
})

const Doc = Schema.Struct({ id: Schema.String, title: Schema.String, space: Schema.String })

const docs = [
	{ id: "roadmap", title: "Roadmap 2027", space: "Product" },
	{ id: "oncall", title: "Platform on-call runbook", space: "Engineering" },
	{ id: "onboarding", title: "Onboarding checklist", space: "People" },
	{ id: "pricing", title: "Pricing page copy", space: "Marketing" },
]

// stands in for the app's document search: the server answers each query after a moment
class SearchDocs extends Query.Service<SearchDocs>()("example/SearchDocs", {
	args: { query: Schema.String },
	success: Schema.Array(Doc),
	staleTime: "1 minute",
}) {
	static readonly layer = this.toLayer(({ query }) =>
		Effect.sleep("600 millis").pipe(
			Effect.as(docs.filter((d) => `${d.title} ${d.space}`.toLowerCase().includes(query.trim().toLowerCase()))),
		))
}

const people = [
	{ id: "maya", name: "Maya Chen", team: "Design" },
	{ id: "omar", name: "Omar Haddad", team: "Platform" },
	{ id: "lena", name: "Lena Fischer", team: "Support" },
	{ id: "tomas", name: "Tomás Rivera", team: "Platform" },
]

// people live on Assign to's page; from the top, a search finds them as "Assign to › Omar Haddad"
const always: ReadonlyArray<CommandItem> = [
	{ id: "assign", label: "Assign to…", group: "Issue", shortcut: ["A"] },
	...people.map((p) => ({ id: `assign:${p.id}`, label: p.name, parent: "assign", hint: p.team, keywords: [p.team] })),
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
		docs: {
			query: SearchDocs,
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
		const result = h.queries.docs
		const searching = query.trim().length >= 2 && (AsyncResult.isInitial(result) || result.waiting)
		const found = AsyncResult.getOrElse(result, () => [])
		const commands: ReadonlyArray<CommandItem> = [
			...always,
			// the query is a keyword, so the server's own matches stay listed whatever the menu's matching thinks
			...found.map((doc) => ({ id: `doc:${doc.id}`, label: doc.title, group: "Documents", hint: doc.space, keywords: [query] })),
		]
		const label = (id: string) =>
			commands.find((c) => c.id === id)?.label ?? id
		return h.div.attrs(sx(styles.stack)).children(
			CommandMenu(h, {
				props: {
					agentId: "command-menu:people",
					commands,
					loading: searching,
					trigger: "Search",
					placeholder: "Search people, documents or commands…",
					shortcut: false,
				},
				onEmit: {
					RequestedCommand: ({ id }) => Message.RequestedCommand({ id }),
					RequestedSearch: ({ query }) => Message.Searched({ query }),
					RequestedOpen: () => undefined,
					RequestedClose: () => undefined,
				},
			}),
			h.p.attrs({ role: "status", ...sx(styles.ran) }).children(
				ran === null ? "Open it and type “om”, “platform” or “roadmap”." : `Ran “${label(ran)}”`,
			),
		)
	},
})

export const PeopleSearch = PeopleSearchNoDeps.pipe(Component.provide(SearchDocs.layer))

export const example = {
	title: "With search results",
	description: "From the top, a search reaches commands on inner pages, shown with their path. `Searched` tells the app each query; while it looks, `loading` shows a bar, and what it finds joins `commands`.",
	order: 2,
}
