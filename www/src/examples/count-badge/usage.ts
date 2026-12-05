import type { Html } from "effect/ui/html"
import { CountBadge } from "../../../../src/CountBadge.ts"

export const InboxLink = <M>(h: Html.H<M>, unread: number) =>
	h.a.attrs({ href: "/inbox" }).children("Inbox ", CountBadge(h, { count: unread, noun: "unread message" }))
