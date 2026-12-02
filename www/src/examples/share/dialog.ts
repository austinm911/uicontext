import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { Share, ShareEntry } from "../../../../src/kit/Share.ts"
import { candidates, entries, generalOptions, link, roles } from "./people.ts"

// The usual place for sharing: a Share button in the page header opens it as a dialog.

const Message = UiSchema.TaggedEnum({
	ToggledShare: { open: Schema.Boolean },
	Added: { id: Schema.String, role: Schema.String },
	Changed: { id: Schema.String, role: Schema.String },
	Removed: { id: Schema.String },
})

export const ShareDialog = Html.component({
	name: "ShareDialog",
	model: Schema.Struct({ open: Schema.Boolean, entries: Schema.Array(ShareEntry) }),
	message: Message,
}).make({
	init: () => ({ open: false, entries }),
	update: {
		ToggledShare: ($, { open }) => $.evolve({ open }),
		// accepted at once here; a real app sends each change and passes `outcomes`
		Added: ($, { id, role }) => {
			const who = candidates.find((c) => c.id === id)
			return who === undefined ? $.model : $.evolve({ entries: (all) => [...all, { ...who, role }] })
		},
		Changed: ($, { id, role }) => $.evolve({ entries: (all) => all.map((e) => (e.id === id ? { ...e, role } : e)) }),
		Removed: ($, { id }) => $.evolve({ entries: (all) => all.filter((e) => e.id !== id) }),
	},
	view: (h, model) =>
		h.div.children(
			Button(h, { tone: "primary" }).on("click", Message.ToggledShare({ open: true })).children("Share"),
			Share(h, {
				props: {
					agentId: "share-dialog",
					objectName: "Checkout retries",
					roles,
					defaultRole: "comment",
					entries: model.entries,
					candidates: candidates.filter((c) => !model.entries.some((e) => e.id === c.id)),
					general: { value: "invited", role: "view", options: generalOptions },
					can: ["manage"],
					keepOne: { role: "full", message: "A page needs someone with full access." },
					link,
					layout: "dialog",
					open: model.open,
				},
				onEmit: {
					RequestedAdd: ({ id, role }) => Message.Added({ id, role }),
					RequestedInvite: () => undefined,
					RequestedRole: ({ id, role }) => Message.Changed({ id, role }),
					RequestedRemove: ({ id }) => Message.Removed({ id }),
					RequestedGeneral: () => undefined,
					RequestedInviteLink: () => undefined,
					RequestedClose: () => Message.ToggledShare({ open: false }),
				},
			}),
		),
})

export const example = {
	title: "In a dialog",
	description: "`layout: \"dialog\"` with `open`; Escape, a press outside and Done all ask to close with `RequestedClose`.",
	order: 2,
}
