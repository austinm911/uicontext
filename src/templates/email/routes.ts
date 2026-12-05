import { Route } from "effect/ui"
import { Schema } from "effect"

// Every screen of the mail client has a URL, and so does every open conversation, so a link or a
// reload lands on the same message. A mailbox is a system box's id (inbox, starred, sent…) or
// `label:<id>`. Build links with `MailRoute.print`, never by hand: under a base path the printed URL
// carries it.
export const MailRoute = Route.union({
	/** the inbox */
	Inbox: Route.make("/"),
	Box: Route.make("/mail/:box", { params: { box: Schema.String } }),
	/** a conversation, read in its mailbox */
	Thread: Route.make("/mail/:box/:id", { params: { box: Schema.String, id: Schema.String } }),
	Label: Route.make("/label/:label", { params: { label: Schema.String } }),
	LabelThread: Route.make("/label/:label/:id", { params: { label: Schema.String, id: Schema.String } }),
	/** search results; `q` holds the query with its operators */
	Search: Route.make("/search", { search: { q: Schema.optional(Schema.String) } }),
	SearchThread: Route.make("/search/:id", { params: { id: Schema.String }, search: { q: Schema.optional(Schema.String) } }),
	Settings: Route.make("/settings"),
	SettingsTab: Route.make("/settings/:tab", { params: { tab: Schema.String } }),
	NotFound: Route.make("/*"),
})
export type MailRoute = typeof MailRoute.Type

export const boxRoute = (box: string): MailRoute =>
	box === "inbox" ? MailRoute.Inbox() : box.startsWith("label:") ? MailRoute.Label({ params: { label: box.slice(6) } }) : MailRoute.Box({ params: { box } })
export const threadRoute = (box: string, id: string, query: string | null): MailRoute =>
	query !== null ? MailRoute.SearchThread({ params: { id }, search: { q: query } })
		: box.startsWith("label:") ? MailRoute.LabelThread({ params: { label: box.slice(6), id } })
		: MailRoute.Thread({ params: { box, id } })
export const listRoute = (box: string, query: string | null): MailRoute => (query !== null ? MailRoute.Search({ search: { q: query } }) : boxRoute(box))
export const href = (route: MailRoute) => MailRoute.print(route)

/** the sidebar's id: each page's header row draws its button on a phone */
export const SIDEBAR = "email-sidebar"
