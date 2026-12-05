import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { FieldEditor } from "../../../../src/kit/FieldEditor.ts"
import { kindGlyph, kindLabel, Property } from "../../../../src/kit/Property.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"
import { issueFields } from "../_shared/issues.ts"

// The issue fields with an Edit button each, and New field, beside the editor drawn in place
// (`inline`); without it the editor opens in a dialog. The editor asks for the whole field on Save
// (RequestedSaveField); the app saves it into its fields and answers through `outcome`.

const styles = stylex.create({
	layout: {
		display: "grid",
		gridTemplateColumns: { default: "minmax(0, 1fr)", "@container (min-width: 720px)": "minmax(0, 280px) minmax(0, 1fr)" },
		alignItems: "start",
		gap: space.xl,
		inlineSize: "100%",
	},
	frame: { containerType: "inline-size", inlineSize: "min(100%, 860px)" },
	stack: { display: "grid", gap: space.lg, justifyItems: "start", minInlineSize: 0 },
	selected: { backgroundColor: color.hover },
	idle: {
		display: "grid",
		placeItems: "center",
		minBlockSize: 160,
		margin: 0,
		borderWidth: 1,
		borderStyle: "dashed",
		borderColor: color.line,
		borderRadius: corner.card,
		color: color.muted,
		fontSize: font.sm,
	},
	list: {
		display: "flex",
		flexDirection: "column",
		margin: 0,
		padding: space.xs,
		listStyle: "none",
		inlineSize: "100%",
		boxSizing: "border-box",
		borderRadius: corner.card,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.panel,
	},
	item: {
		display: "flex",
		alignItems: "center",
		gap: space.md,
		blockSize: 36,
		paddingInline: space.md,
		borderRadius: corner.control,
		backgroundColor: { default: "transparent", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
	},
	glyph: { inlineSize: 18, flexShrink: 0, color: color.faint, fontSize: font.xs, textAlign: "center" },
	name: { flexGrow: 1, minInlineSize: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: font.sm },
	kind: { color: color.faint, fontSize: font.xs },
})

const Message = UiSchema.TaggedEnum({
	ClickedEditField: { key: Schema.NullOr(Schema.String) },
	RequestedSaveIssueField: { request: Schema.String, field: Property },
	RequestedDeleteIssueField: { request: Schema.String, key: Schema.String },
	RequestedCloseFieldEditor: {},
})

export const IssueFields = Html.component({
	name: "IssueFields",
	model: Schema.Struct({
		fields: Schema.Array(Property),
		/** the field being edited: its key, "" for a new one, null when closed */
		editing: Schema.NullOr(Schema.String),
		outcome: Schema.NullOr(Outcome),
	}),
	message: Message,
}).make({
	init: () => ({ fields: issueFields, editing: "status", outcome: null }),
	update: {
		ClickedEditField: ($, { key }) => $.evolve({ editing: key ?? "", outcome: null }),
		// a real app saves first; this one takes every change at once
		RequestedSaveIssueField: ($, { request, field }) =>
			$.evolve({
				fields: (fields) => (fields.some((f) => f.key === field.key) ? fields.map((f) => (f.key === field.key ? field : f)) : [...fields, field]),
				outcome: { _tag: "Accepted", request },
			}),
		RequestedDeleteIssueField: ($, { request, key }) =>
			$.evolve({ fields: (fields) => fields.filter((f) => f.key !== key), outcome: { _tag: "Accepted", request } }),
		RequestedCloseFieldEditor: ($) => $.evolve({ editing: null }),
	},
	view: (h, { fields, editing, outcome }) =>
		h.div.attrs(sx(styles.frame)).children(h.div.attrs(sx(styles.layout)).children(h.div.attrs(sx(styles.stack)).children(
			Button(h, { tone: "primary" }).on("click", Message.ClickedEditField({ key: null })).children("New field"),
			h.ul.attrs({ "aria-label": "Issue fields", ...sx(styles.list) }).children(
				...fields.map((f) =>
					h.li.key(f.key).attrs(sx(styles.item, editing === f.key && styles.selected)).children(
						h.span.attrs({ "aria-hidden": "true", ...sx(styles.glyph) }).children(kindGlyph[f.kind]),
						h.span.attrs(sx(styles.name)).children(f.label),
						h.span.attrs(sx(styles.kind)).children(kindLabel[f.kind]),
						Button(h, { size: "sm", emphasis: "ghost" })
							.attrs({ "aria-label": `Edit ${f.label}` })
							.on("click", Message.ClickedEditField({ key: f.key }))
							.children("Edit"),
					),
				),
			),
			),
			editing === null && h.p.attrs(sx(styles.idle)).children("Choose a field to edit, or add one."),
			// keyed by the field, so choosing another field starts a fresh draft
			FieldEditor(h, {
				key: editing ?? "closed",
				props: {
					inline: true,
					open: editing !== null,
					field: fields.find((f) => f.key === editing) ?? null,
					fields,
					targets: [{ value: "Companies", label: "Companies" }],
					outcome,
					can: ["delete"],
				},
				onEmit: {
					RequestedSaveField: (e) => Message.RequestedSaveIssueField(e),
					RequestedDeleteField: (e) => Message.RequestedDeleteIssueField(e),
					RequestedClose: () => Message.RequestedCloseFieldEditor(),
				},
			}),
		)),
})

export const example = { title: "Issue fields" }
