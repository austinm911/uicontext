import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Gallery } from "../../../../src/Gallery.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { accountFields, accounts } from "./accounts.ts"

// A CRM's accounts as cards. The view's `cover` is a file field; an account without a picture, or
// with one that fails to load, shows its initial so the row still lines up.

const styles = stylex.create({
	stack: { display: "grid", gap: space.lg, inlineSize: "100%" },
	note: { margin: 0, color: color.muted, fontSize: font.sm },
})

const Message = UiSchema.TaggedEnum({ RequestedOpenAccount: { item: Schema.String } })

export const AccountGallery = Html.component({
	name: "AccountGallery",
	model: Schema.Struct({ opened: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ opened: null }),
	update: { RequestedOpenAccount: ($, { item }) => $.evolve({ opened: item }) },
	view: (h, { opened }) =>
		h.div.attrs(sx(styles.stack)).children(
			Gallery(h, {
				props: {
					label: "Accounts",
					agentId: "gallery:accounts",
					records: accounts,
					fields: accountFields,
					view: { cover: "cover", hidden: ["website"] },
					cardFields: 4,
					create: "New account",
					locale: "en-US",
				},
				onEmit: {
					RequestedOpen: ({ item }) => Message.RequestedOpenAccount({ item }),
					RequestedCreate: () => undefined,
					RequestedEdit: () => undefined,
					RequestedAction: () => undefined,
					RequestedReorder: () => undefined,
					RequestedView: () => undefined,
					Selected: () => undefined,
				},
			}),
			h.p
				.attrs({ role: "status", ...sx(styles.note) })
				.children(opened === null ? "Open a card to see its account." : `Opened ${accounts.find((a) => a.id === opened)?.title ?? opened}`),
		),
})

export const example = { title: "Accounts", stage: "fill" }
