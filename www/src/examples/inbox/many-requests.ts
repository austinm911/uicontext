import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Inbox, InboxItem } from "../../../../src/kit/Inbox.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner } from "../../../../src/tokens.stylex.ts"
import { now, snoozeChoices } from "./requests.ts"

const styles = stylex.create({
	frame: {
		display: "flex",
		flexDirection: "column",
		inlineSize: "min(100%, 40rem)",
		blockSize: 420,
		overflow: "hidden",
		borderRadius: corner.card,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.panel,
	},
})

// A support lead after a long weekend: 240 refund and access requests from the support agent,
// one every 20 minutes, the oldest read.
const relay: Actor = { id: "relay", name: "Relay", kind: "agent" }
const customers = ["Northwind Freight", "Halcyon Health", "Bluebird Bakery", "Cobalt Labs", "Elm Studio", "Fjord Outfitters"]
const asks = [
	(c: string, n: number) => ({ title: `Refund $${(40 + ((n * 37) % 900)).toFixed(2)} to ${c}`, summary: "Relay needs approval: over its limit" }),
	(c: string) => ({ title: `Give ${c} admin access to billing`, summary: "Relay asked on behalf of the account owner" }),
	(c: string, n: number) => ({ title: `Extend ${c}'s trial by ${7 + (n % 3) * 7} days`, summary: "Relay needs a decision" }),
]
const at = (n: number) => new Date(Date.parse(now) - n * 20 * 60_000).toISOString()

const many: ReadonlyArray<InboxItem> = Array.from({ length: 240 }, (_, n) => {
	const ask = asks[n % asks.length]!(customers[n % customers.length]!, n)
	return {
		id: `q${n + 1}`,
		prefix: `REQ-${2400 - n}`,
		...ask,
		actor: relay,
		href: `#REQ-${2400 - n}`,
		at: at(n),
		read: n > 40,
		needsYou: true,
		actions: [
			{ id: "approve", label: "Approve", tone: "accent" },
			{ id: "deny", label: "Deny", tone: "danger" },
		],
	}
})

const Message = UiSchema.TaggedEnum({
	DoneRequest: { item: Schema.String },
	ReadRequests: { items: Schema.Array(Schema.String), read: Schema.Boolean },
	AnsweredRequest: { item: Schema.String, action: Schema.String },
	SnoozedRequest: { item: Schema.String, until: Schema.NullOr(Schema.String) },
})

export const SupportQueue = Html.component({
	name: "SupportQueue",
	model: Schema.Struct({ items: Schema.Array(InboxItem) }),
	message: Message,
}).make({
	init: () => ({ items: many }),
	update: {
		DoneRequest: ($, { item }) => $.evolve({ items: (all) => all.filter((i) => i.id !== item) }),
		ReadRequests: ($, { items: ids, read }) =>
			$.evolve({ items: (all) => all.map((i) => (ids.includes(i.id) ? { ...i, read } : i)) }),
		// answering a request takes it out of the queue
		AnsweredRequest: ($, { item }) => $.evolve({ items: (all) => all.filter((i) => i.id !== item) }),
		SnoozedRequest: ($, { item, until }) =>
			$.evolve({
				items: (all) => all.map((i) => (i.id === item && until !== null ? { ...i, snoozedUntil: until } : i)),
			}),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			Inbox(h, {
				props: {
					label: "Support approvals",
					agentId: "inbox-support-queue",
					items: model.items,
					now,
					timeZone: "UTC",
					snoozeChoices,
				},
				onEmit: {
					RequestedOpen: () => undefined,
					RequestedDone: ({ item }) => Message.DoneRequest({ item }),
					RequestedRead: (e) => Message.ReadRequests(e),
					RequestedSnooze: (e) => Message.SnoozedRequest(e),
					RequestedAction: (e) => Message.AnsweredRequest(e),
					RequestedUndo: () => undefined,
				},
			}),
		),
})

export const example = {
	title: "A long queue",
	description: "240 requests waiting on one person. The list scrolls inside its frame and the keys keep working; End jumps to the oldest.",
	order: 2,
}
