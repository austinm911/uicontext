import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { addDays, formatDate } from "../../../../src/dates/DateMath.ts"
import { DateField } from "../../../../src/DateField.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

// An invoice's dates. The issue date can't be in a closed period (before Nov 1) or in the future;
// the due date follows it and can't come before it. Try 10/31/2026, paste "2026-02-30", or clear
// the due date and leave the field.

const today = "2026-12-02"

const styles = stylex.create({
	form: { display: "grid", gap: space.lg, inlineSize: "min(100%, 26rem)" },
	row: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(11rem, 1fr))", gap: space.md, alignItems: "start" },
	total: { margin: 0, fontSize: font.sm, color: color.muted, fontVariantNumeric: "tabular-nums" },
})

const Message = UiSchema.TaggedEnum({
	CommittedIssued: { value: Schema.NullOr(Schema.String) },
	CommittedDue: { value: Schema.NullOr(Schema.String) },
})

export const InvoiceDates = Html.component({
	name: "InvoiceDates",
	model: Schema.Struct({ issued: Schema.NullOr(Schema.String), due: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ issued: "2026-11-28", due: "2026-12-28" }),
	update: {
		// net 30 follows the issue date until someone sets the due date by hand
		CommittedIssued: ($, { value }) => $.evolve({ issued: value, due: (due) => (value !== null && (due === null || due === addDays($.model.issued ?? value, 30)) ? addDays(value, 30) : due) }),
		CommittedDue: ($, { value }) => $.evolve({ due: value }),
	},
	view: (h, { issued, due }) =>
		h.div.attrs(sx(styles.form)).children(
			h.div.attrs(sx(styles.row)).children(
				DateField(h, {
					key: "issued",
					props: { label: "Issue date", id: "invoice-issued", value: issued, min: "2026-11-01", max: today, today, locale: "en-US", required: true, name: "issued", description: "Nov 1 to today. October is closed." },
					onEmit: { Committed: ({ value }) => Message.CommittedIssued({ value }), RequestedOpen: () => undefined },
				}),
				DateField(h, {
					key: "due",
					props: { label: "Due date", id: "invoice-due", value: due, ...(issued === null ? {} : { min: issued }), today, locale: "en-US", required: true, name: "due", description: "Net 30 by default." },
					onEmit: { Committed: ({ value }) => Message.CommittedDue({ value }), RequestedOpen: () => undefined },
				}),
			),
			h.p.attrs(sx(styles.total)).children(
				issued === null || due === null
					? "Both dates are needed to send the invoice."
					: `INV-2041 · $4,280.00 · due ${formatDate(due, "en-US", { dateStyle: "long" })}`,
			),
		),
})

export const example = {
	title: "Invoice dates with min and max",
	description: "The issue date stays between the closed period and today; the due date can't come before it. Out of range, half-typed and pasted days that don't exist each get their own message.",
	order: 1,
}
