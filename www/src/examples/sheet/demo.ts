import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button, buttonStyle } from "../../../../src/Button.ts"
import { Checkbox } from "../../../../src/Checkbox.ts"
import { FormField, Input } from "../../../../src/FormControls.ts"
import { Sheet } from "../../../../src/Sheet.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "flex", flexDirection: "column", gap: space.lg },
	group: { display: "flex", flexDirection: "column", gap: space.xxs },
	legend: { margin: 0, marginBlockEnd: space.xs, fontSize: font.sm, fontWeight: 500, color: color.fg },
	center: { display: "grid", justifyItems: "center", gap: 12 },
	status: { margin: 0, fontSize: font.sm, color: color.muted },
})

const labels = ["Bug", "Feature", "Design", "Performance"]

const anyOf = new Intl.ListFormat("en", { type: "disjunction" })
const summary = ({ labels, assignee }: { readonly labels: ReadonlyArray<string>; readonly assignee: string }) =>
	`Showing ${labels.length === 0 ? "every" : anyOf.format(labels)} issue${labels.length === 0 ? "" : "s"}${assignee === "" ? "" : ` for ${assignee}`}.`

const Message = UiSchema.TaggedEnum({
	RequestedOpen: {},
	RequestedClose: {},
	ToggledLabel: { label: Schema.String, checked: Schema.Boolean },
	ChangedAssignee: { assignee: Schema.String },
	ClickedApply: {},
})

export const FilterSheet = Html.component({
	name: "FilterSheet",
	model: Schema.Struct({
		open: Schema.Boolean,
		// the draft in the sheet; Cancel throws it away, Apply keeps it
		labels: Schema.Array(Schema.String),
		assignee: Schema.String,
		applied: Schema.Struct({ labels: Schema.Array(Schema.String), assignee: Schema.String }),
	}),
	message: Message,
}).make({
	init: () => ({ open: false, labels: ["Bug"], assignee: "", applied: { labels: ["Bug"], assignee: "" } }),
	update: {
		RequestedOpen: ($) => $.evolve({ open: true, labels: $.model.applied.labels, assignee: $.model.applied.assignee }),
		RequestedClose: ($) => $.evolve({ open: false }),
		ToggledLabel: ($, { label, checked }) =>
			$.evolve({ labels: (list) => (checked ? [...list, label] : list.filter((l) => l !== label)) }),
		ChangedAssignee: ($, { assignee }) => $.evolve({ assignee }),
		ClickedApply: ($) => $.evolve({ open: false, applied: { labels: $.model.labels, assignee: $.model.assignee.trim() } }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.center)).children(
			Sheet(h, {
				open: model.open,
				title: "Filters",
				description: "Narrow the issues on this board.",
				onRequestedOpen: Message.RequestedOpen(),
				onRequestedClose: Message.RequestedClose(),
				trigger: (sheet) => sheet.trigger(h.button).attrs(sx(...buttonStyle())).children("Filters"),
				children: [
					h.div.attrs(sx(styles.stack)).children(
						FormField(h, { id: h.id("assignee"), label: "Assignee" }, (attrs) =>
							Input(h).attrs({ ...attrs, placeholder: "Anyone" }).value(model.assignee)
								.on("input", ({ value }) => Message.ChangedAssignee({ assignee: value }))),
						h.div.attrs({ role: "group", "aria-labelledby": h.id("labels"), ...sx(styles.group) }).children(
							h.p.attrs({ id: h.id("labels"), ...sx(styles.legend) }).children("Labels"),
							...labels.map((label) =>
								Checkbox(h, {
									key: label,
									checked: model.labels.includes(label),
									label,
									onToggle: (checked) => Message.ToggledLabel({ label, checked }),
								})),
						),
					),
				],
				footer: [
					Button(h, { emphasis: "ghost" }).on("click", Message.RequestedClose()).children("Cancel"),
					Button(h, { tone: "primary" }).on("click", Message.ClickedApply()).children("Apply filters"),
				],
			}),
			h.p.attrs({ role: "status", ...sx(styles.status) }).children(summary(model.applied)),
		),
})

export const example = { title: "Filters", uses: "checkbox form-controls" }
