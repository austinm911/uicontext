import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Search, type SearchResult } from "../../../../src/kit/Search.ts"

const Message = UiSchema.TaggedEnum({
	RequestedSearch: { query: Schema.String },
	RequestedOpenResult: { id: Schema.String },
})

export const WorkspaceSearch = (h: Html.H<typeof Message.Type>, query: string, results: ReadonlyArray<SearchResult>) =>
	Search(h, {
		props: { query, results, status: "ready", recent: ["sign-in", "onboarding"] },
		onEmit: {
			RequestedSearch: ({ query }) => Message.RequestedSearch({ query }),
			RequestedOpen: ({ id }) => Message.RequestedOpenResult({ id }),
			RequestedAsk: () => undefined,
			RequestedStop: () => undefined,
		},
	})
