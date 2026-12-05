import type { InboxItem } from "../../../../src/kit/Inbox.ts"
import { christopher, fox, longEmail, longTitle, germanLabel } from "./worst-case.ts"

// Inbox items with the worst realistic titles, senders and summaries.

export const worstInbox: ReadonlyArray<InboxItem> = [
	{ id: "wi1", prefix: "ENG-10482", title: longTitle, summary: `${christopher.name} mentioned you: forward it to ${longEmail}`, actor: christopher, href: "/issues/w1", at: "2026-12-01T11:00:00Z", read: false, needsYou: true, actions: [{ id: "approve", label: "Approve refund", tone: "accent" }, { id: "decline", label: "Decline", tone: "danger" }] },
	{ id: "wi2", title: "x", summary: "", href: "/issues/w2", at: "2023-01-01T00:00:00Z", read: true },
	{ id: "wi3", title: germanLabel, summary: "我来看看发票模板。", actor: fox, href: "/issues/w3", at: "2026-11-30T11:00:00Z", read: false },
]
