import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { Share, ShareEntry } from "../../../../src/kit/Share.ts"
import { sx } from "../../../../src/Sx.ts"
import { candidates, entries, generalOptions, link, roles } from "./people.ts"

// Sharing a spec. Type a name or paste a list of addresses; a pretend server takes a moment and
// refuses addresses outside northwind.example, as a workspace that only invites its own domain would.

const styles = stylex.create({ frame: { inlineSize: "min(100%, 34rem)" } })

const Change = Schema.Struct({
	request: Schema.String,
	kind: Schema.Literals(["add", "invite", "role", "remove", "general"]),
	id: Schema.String,
	role: Schema.String,
	emails: Schema.Array(Schema.String),
})
type Change = typeof Change.Type

const Message = UiSchema.TaggedEnum({ Requested: { change: Change }, Answered: { change: Change } })

// stands in for the server
const Send = Command.make("SendShareChange", { args: { change: Change } }, ({ change }) =>
	Effect.sleep("700 millis").pipe(Effect.as(Message.Answered({ change }))),
)

const outside = (email: string) => !email.toLowerCase().endsWith("@northwind.example")
const nameOf = (email: string) => email.split("@")[0]!.replace(/^./u, (c) => c.toUpperCase())

export const ShareSpec = Html.component({
	name: "ShareSpec",
	model: Schema.Struct({
		entries: Schema.Array(ShareEntry),
		general: Schema.String,
		generalRole: Schema.String,
		outcomes: Schema.Array(Outcome),
	}),
	message: Message,
}).make({
	init: () => ({ entries, general: "invited", generalRole: "view", outcomes: [] }),
	update: {
		Requested: ($, { change }) =>
			$.evolve({ outcomes: (o) => [...o.filter((x) => x.request !== change.request).slice(-20), { _tag: "Pending" as const, request: change.request }] }).run(
				Send.make({ change }),
			),
		Answered: ($, { change }) => {
			const settle = (outcome: Outcome) => (o: ReadonlyArray<Outcome>) => [...o.filter((x) => x.request !== change.request), outcome]
			const refusedEmails = change.emails.filter(outside)
			if (change.kind === "invite" && refusedEmails.length > 0) {
				return $.evolve({
					outcomes: settle({ _tag: "Refused", request: change.request, reason: `Northwind Freight only invites northwind.example addresses (${refusedEmails.join(", ")}).` }),
				})
			}
			const accepted = settle({ _tag: "Accepted", request: change.request })
			switch (change.kind) {
				case "add": {
					const who = candidates.find((c) => c.id === change.id)!
					return $.evolve({ outcomes: accepted, entries: (all) => [...all, { ...who, role: change.role }] })
				}
				case "invite":
					return $.evolve({
						outcomes: accepted,
						entries: (all) => [
							...all,
							...change.emails.map((email) => ({ id: email, name: nameOf(email), detail: `${email} · Invited`, kind: "person" as const, role: change.role })),
						],
					})
				case "role":
					return $.evolve({ outcomes: accepted, entries: (all) => all.map((e) => (e.id === change.id ? { ...e, role: change.role } : e)) })
				case "remove":
					return $.evolve({ outcomes: accepted, entries: (all) => all.filter((e) => e.id !== change.id) })
				case "general":
					return $.evolve({ outcomes: accepted, general: change.id, generalRole: change.role })
			}
		},
	},
	view: (h, model) => {
		const change = (c: Omit<Change, "emails" | "role"> & Partial<Pick<Change, "emails" | "role">>) =>
			Message.Requested({ change: { emails: [], role: "", ...c } })
		return h.div.attrs(sx(styles.frame)).children(
			Share(h, {
				props: {
					agentId: "share-demo",
					objectName: "Checkout retries",
					roles,
					maxRole: "full",
					defaultRole: "edit",
					entries: model.entries,
					candidates: candidates.filter((c) => !model.entries.some((e) => e.id === c.id)),
					inviteEmails: true,
					general: { value: model.general, role: model.generalRole, options: generalOptions },
					can: ["manage"],
					keepOne: { role: "full", message: "A page needs someone with full access." },
					outcomes: model.outcomes,
					link,
				},
				onEmit: {
					RequestedAdd: ({ id, role }) => change({ request: id, kind: "add", id, role }),
					RequestedInvite: ({ request, emails, role }) => change({ request, kind: "invite", id: request, role, emails }),
					RequestedRole: ({ id, role }) => change({ request: id, kind: "role", id, role }),
					RequestedRemove: ({ id }) => change({ request: id, kind: "remove", id }),
					RequestedGeneral: ({ value, role }) => change({ request: "general", kind: "general", id: value, role: role ?? model.generalRole }),
					RequestedInviteLink: () => undefined,
					RequestedClose: () => undefined,
				},
			}),
		)
	},
})

export const example = { title: "Share a page" }
