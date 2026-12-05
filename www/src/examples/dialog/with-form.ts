import { UiSchema } from "effect/ui"
import { Html, HtmlCommand } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { Dialog, DialogBody, DialogFooter, DialogHeader } from "../../../../src/Dialog.ts"
import { FormField, Input, Select } from "../../../../src/FormControls.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", justifyItems: "center", gap: 12 },
	form: { display: "grid", gap: 16 },
	note: { margin: 0, color: color.muted, fontSize: font.sm },
})

const Role = Schema.Literals(["member", "admin", "guest"])
const Message = UiSchema.TaggedEnum({
	ClickedInvite: {},
	ClickedCancel: {},
	ChangedEmail: { email: Schema.String },
	PickedRole: { role: Schema.String },
	Submitted: {},
	Focused: {},
})

const EmailInput = Html.ref("InviteDialog.email", "input")

const problemWith = (email: string) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email.trim()) ? undefined : "Enter an email address, like sam@example.com.")

export const InviteDialog = Html.component({
	name: "InviteDialog",
	model: Schema.Struct({
		open: Schema.Boolean,
		email: Schema.String,
		role: Role,
		tried: Schema.Boolean,
		invited: Schema.NullOr(Schema.String),
	}),
	message: Message,
}).make({
	init: () => ({ open: false, email: "", role: "member", tried: false, invited: null }),
	update: {
		ClickedInvite: ($) => $.evolve({ open: true, email: "", role: "member", tried: false }),
		ClickedCancel: ($) => $.evolve({ open: false }),
		ChangedEmail: ($, { email }) => $.evolve({ email }),
		PickedRole: ($, { role }) => (Schema.is(Role)(role) ? $.evolve({ role }) : $.model),
		// the dialog stays open until the form is valid, with focus on the field to fix
		Submitted: ($) =>
			problemWith($.model.email) === undefined
				? $.evolve({ open: false, invited: `${$.model.email.trim()} as ${$.model.role}` })
				: $.evolve({ tried: true }).run(HtmlCommand.focus(EmailInput, () => Message.Focused())),
		Focused: ($) => $.model,
	},
	view: (h, { open, email, role, tried, invited }) => {
		const error = tried ? problemWith(email) : undefined
		return h.div.attrs(sx(styles.stack)).children(
			Button(h, { tone: "primary" }).on("click", Message.ClickedInvite()).children("Invite people"),
			h.p.attrs({ role: "status", ...sx(styles.note) }).children(invited === null ? "No invitations sent yet." : `Invited ${invited}.`),
			Dialog(h, {
				open,
				onClose: Message.ClickedCancel(),
				labelledBy: "invite-title",
				describedBy: "invite-description",
				size: "sm",
				children: [
					h.form.attrs({ novalidate: "", ...sx(styles.form) }).on("submit", Message.Submitted()).children(
						DialogHeader(h, {
							title: "Invite to Acme Studio",
							titleId: "invite-title",
							description: "They'll get an email with a link to join.",
							descriptionId: "invite-description",
						}),
						DialogBody(h, [
							FormField(h, { id: "invite-email", label: "Email", ...(error === undefined ? {} : { error }) }, (attrs) =>
								Input(h, { invalid: error !== undefined })
									.ref(EmailInput)
									.attrs({ ...attrs, type: "email", autocomplete: "off", placeholder: "sam@example.com" })
									.value(email)
									.on("input", ({ value }) => Message.ChangedEmail({ email: value }))),
							FormField(h, { id: "invite-role", label: "Role" }, (attrs) =>
								Select(h).attrs(attrs).value(role).on("change", ({ value }) => Message.PickedRole({ role: value })).children(
									h.option.attr("value", "member").children("Member: create and edit"),
									h.option.attr("value", "admin").children("Admin: also manage people and billing"),
									h.option.attr("value", "guest").children("Guest: only what's shared with them"),
								)),
						]),
						DialogFooter(h, [
							Button(h, { emphasis: "outline" }).on("click", Message.ClickedCancel()).children("Cancel"),
							Button(h, { tone: "primary", type: "submit" }).children("Send invitation"),
						]),
					),
				],
			}),
		)
	},
})

export const example = {
	title: "With a form",
	description: "Enter submits. An invalid email keeps the dialog open, says what to fix and puts focus there.",
	order: 1,
	uses: "form-controls",
}
