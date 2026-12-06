import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { formatCount } from "../../../../src/domain/Format.ts"
import { sx } from "../../../../src/Sx.ts"
import { TagInput } from "../../../../src/TagInput.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ form: { display: "grid", gap: space.lg, justifyItems: "start", inlineSize: "min(100%, 30rem)" }, field: { inlineSize: "100%" } })

const Message = UiSchema.TaggedEnum({ RequestedInvitees: { tags: Schema.Array(Schema.String) } })

// invite by email: each address is checked as it's added; paste a column from a spreadsheet to add them all
export const InviteByEmail = Html.component({
	name: "InviteByEmail",
	model: Schema.Struct({ invitees: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ invitees: ["bartholomew.fitzgerald@northwind-industries-holdings.example.com"] }),
	update: { RequestedInvitees: ($, { tags }) => $.evolve({ invitees: tags }) },
	view: (h, { invitees }) =>
		h.div.attrs(sx(styles.form)).children(
			h.div.attrs(sx(styles.field)).children(
				TagInput(h, {
					props: {
						label: "Invite by email",
						tags: invitees,
						kind: "email",
						suggestions: ["ada@northwind.example", "ben@northwind.example", "mira@northwind.example"],
						placeholder: "name@company.com",
						max: 20,
					},
					onEmit: { RequestedChange: ({ tags }) => Message.RequestedInvitees({ tags }) },
				}),
			),
			Button(h, { tone: "primary" }).attrs({ disabled: invitees.length === 0 ? "" : undefined }).children(invitees.length === 0 ? "Send invites" : `Send ${formatCount(invitees.length, "invite")}`),
		),
})

export const example = {
	title: "Invite by email",
	description: "Addresses are checked as they're added, and a long one shortens in its chip. Try pasting “sam@northwind.example, not-an-email”.",
	order: 1,
	uses: "button",
}
