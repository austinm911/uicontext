import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button } from "../../../Button.ts"
import { Dialog, DialogBody, DialogFooter, DialogHeader } from "../../../Dialog.ts"
import { FormField, Input, Textarea } from "../../../FormControls.ts"
import { sx } from "../../../Sx.ts"
import { space } from "../../../tokens.stylex.ts"

// The dialog for a custom send time, and for editing a scheduled message: its text (when editing)
// and a date and time. The caller keeps the values and checks them with `timeProblem`.

const styles = stylex.create({
	fields: { display: "flex", flexDirection: "column", gap: space.md },
	body: { minBlockSize: 96 },
})

export const ScheduleDialog = <M>(h: Html.H<M>, options: {
	readonly key: string
	readonly open: boolean
	readonly title: string
	readonly description: string
	/** the message's text, when the dialog edits it; null for a time alone */
	readonly body: string | null
	/** the `datetime-local` value */
	readonly when: string
	/** the earliest time to offer, as a `datetime-local` value */
	readonly min: string
	readonly error: string | null
	readonly confirm: string
	readonly onBody: (value: string) => M
	readonly onWhen: (value: string) => M
	readonly onConfirm: M
	readonly onClose: M
}) => Dialog(h, {
	key: options.key,
	open: options.open,
	label: options.title,
	size: "sm",
	onClose: options.onClose,
	children: [
		DialogHeader(h, { title: options.title, description: options.description }),
		DialogBody(h, [h.form.attrs({ novalidate: "", ...sx(styles.fields) }).on("submit", options.onConfirm).children(
			options.body !== null && FormField(h, { id: `${options.key}-body`, label: "Message" }, (attrs) =>
				Textarea(h, { style: styles.body }).attrs({ ...attrs, rows: "3" }).value(options.body ?? "").on("input", ({ value }) => options.onBody(value))),
			FormField(h, { id: `${options.key}-when`, label: "Send at", ...(options.error === null ? {} : { error: options.error }) }, (attrs) =>
				Input(h, { invalid: options.error !== null }).attrs({ ...attrs, type: "datetime-local", min: options.min }).value(options.when).on("input", ({ value }) => options.onWhen(value))),
		)]),
		DialogFooter(h, [
			Button(h, { emphasis: "outline" }).on("click", options.onClose).children("Cancel"),
			Button(h, { tone: "primary" }).on("click", options.onConfirm).children(options.confirm),
		]),
	],
})
