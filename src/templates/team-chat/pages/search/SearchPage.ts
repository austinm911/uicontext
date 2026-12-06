import { Command, Component, Router, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Layer, Option, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Search } from "../../../../Search.ts"
import { sx } from "../../../../Sx.ts"
import { color, font, space } from "../../../../tokens.stylex.ts"
import { kitCitation } from "../../components/RecapPanel.ts"
import { Conversation, Person } from "../../domain/Chat.ts"
import { SearchChat } from "../../queries/SearchChat.ts"
import { TeamChatRoute } from "../../routes.ts"
import { ChatLive } from "../../services/Chat.ts"
import { only } from "../../../../Emit.ts"
import { localeSource } from "../../../../Locale.ts"

// `/search?q=`: every message, file, channel and person that matches, grouped. `from:`, `in:` and
// `has:file` narrow it. A question ("what's our discount policy") gets an answer at the top that
// cites the messages it came from. The query lives in the URL, so a search can be shared and Back
// returns to it.

const SearchPageMessage = UiSchema.TaggedEnum({
	RequestedSearchQuery: { query: Schema.String },
	RequestedOpenResult: { id: Schema.String },
})

const styles = stylex.create({
	page: { display: "flex", flexDirection: "column", gap: space.md, flexGrow: 1, minWidth: 0, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", padding: space.lg, backgroundColor: color.panel },
	head: { margin: 0, fontSize: font.lg, fontWeight: 650, letterSpacing: "-0.01em" },
})

export const SearchPageNoDeps = Html.component({
	name: "SearchPage",
	props: Schema.Struct({ query: Schema.String, people: Schema.Array(Person), conversations: Schema.Array(Conversation) }),
	model: Schema.Struct({ recent: Schema.Array(Schema.String) }),
	message: SearchPageMessage,
	reads: { locale: localeSource },
	queries: { results: { query: SearchChat, debounce: "200 millis", args: ({ props }) => (props.query.trim() === "" ? undefined : { query: props.query }) } },
}).make({
	init: () => ({ recent: [] }),
	update: {
		RequestedSearchQuery: ($, { query }) => $.evolve({ recent: (all) => (query.trim() === "" ? all : [query.trim(), ...all.filter((q) => q !== query.trim())].slice(0, 5)) })
			.run(Router.replace(TeamChatRoute, TeamChatRoute.Search({ search: query === "" ? {} : { q: query } })).pipe(Command.asNoop)),
		RequestedOpenResult: ($, { id }) => {
			const result = AsyncResult.getOrElse($.queries.results, () => undefined)?.results.find((r) => r.id === id)
			const route = result?.href === undefined ? Option.none() : TeamChatRoute.parse(result.href)
			return Option.match(route, { onNone: () => $.model, onSome: (r) => $.run(Router.push(TeamChatRoute, r).pipe(Command.asNoop)) })
		},
	},
	view: (h, model) => {
		const result = h.queries.results
		const value = AsyncResult.getOrElse(result, () => undefined)
		const query = h.props.query
		return h.div.attrs(sx(styles.page)).children(
			h.h1.attrs(sx(styles.head)).children("Search"),
			Search(h, {
				props: {
					query,
					results: query.trim() === "" ? [] : value?.results ?? [],
					status: query.trim() === "" ? "idle" : AsyncResult.isSuccess(result) && !result.waiting ? "ready" : "loading",
					total: value?.total ?? 0,
					placeholder: "Search messages, files, channels and people",
					hint: "Narrow it with from:, in: or has:file.",
					recent: model.recent,
					grouped: true,
					// a question gets an answer at the top, citing the messages it read
					answer: query.trim() === "" || value?.answer == null ? null : {
						status: "succeeded",
						text: value.answer.text,
						citations: value.answer.citations.map((c, i) => kitCitation(c, i)),
						notice: "Written by Scout from this workspace’s messages. Check the sources.",
					},
					agentId: "team-chat-search",
					scopes: [
						{ token: "from:", label: "From", values: h.props.people.filter((p) => p.kind === "person").map((p) => ({ value: `@${p.id}`, label: p.name })) },
						{ token: "in:", label: "In", values: h.props.conversations.filter((c) => c.kind === "public" || c.kind === "private").map((c) => ({ value: `#${c.name}`, label: `#${c.name}` })) },
						{ token: "has:", label: "Has", values: [{ value: "file", label: "A file" }, { value: "link", label: "A link" }] },
					],
				},
				onEmit: only({
					RequestedSearch: ({ query }) => SearchPageMessage.RequestedSearchQuery({ query }),
					RequestedOpen: ({ id }) => SearchPageMessage.RequestedOpenResult({ id }),
				}),
			}),
		)
	},
})

export const SearchPage = SearchPageNoDeps.pipe(Component.provide(SearchChat.layer.pipe(Layer.provide(ChatLive))))
