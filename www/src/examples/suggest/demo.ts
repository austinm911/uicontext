import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Suggest, SuggestStatus } from "../../../../src/kit/Suggest.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	// an issue's properties, label on the left and value on the right, as in a side panel
	properties: {
		display: "grid",
		gridTemplateColumns: "6.5rem minmax(0, 1fr)",
		alignItems: "center",
		rowGap: space.md,
		columnGap: space.lg,
		inlineSize: "min(100%, 26rem)",
		margin: 0,
	},
	label: { fontSize: font.sm, color: color.muted },
	value: { margin: 0, minWidth: 0 },
})

const Message = UiSchema.TaggedEnum({
	RequestedAssignee: { value: Schema.String },
	DismissedAssignee: {},
	UndidProject: {},
})

const silent = { RequestedUndo: () => undefined, RequestedOpenWhy: () => undefined, RequestedAction: () => undefined }

export const IssueSuggestions = Html.component({
	name: "IssueSuggestions",
	model: Schema.Struct({ assignee: SuggestStatus, picked: Schema.String, project: SuggestStatus }),
	message: Message,
}).make({
	init: () => ({ assignee: "pending", picked: "mira", project: "auto-applied" }),
	update: {
		// accepting is a request: here the app takes it at once
		RequestedAssignee: ($, { value }) => $.evolve({ assignee: "accepted", picked: value }),
		DismissedAssignee: ($) => $.evolve({ assignee: "dismissed" }),
		UndidProject: ($) => $.evolve({ project: "undone" }),
	},
	view: (h, { assignee, picked, project }) =>
		h.dl.attrs(sx(styles.properties)).children(
			h.dt.attrs(sx(styles.label)).children("Assignee"),
			h.dd.attrs(sx(styles.value)).children(Suggest(h, {
				key: "assignee",
				props: {
					agentId: "suggest-demo:assignee",
					id: "pay-415-assignee",
					field: "Assignee",
					value: picked === "omar"
						? { value: "omar", label: "Omar Haddad", glyph: { _tag: "Person", id: "omar", name: "Omar Haddad", agent: false } }
						: { value: "mira", label: "Mira Patel", glyph: { _tag: "Person", id: "mira", name: "Mira Patel", agent: false } },
					alternatives: [{ value: "omar", label: "Omar Haddad" }],
					status: assignee,
					reason: "Mira changed the invoice template on Tuesday, and VAT shows twice since then.",
					source: "Triage assistant",
				},
				onEmit: { ...silent, RequestedAccept: ({ value }) => Message.RequestedAssignee({ value }), RequestedDismiss: () => Message.DismissedAssignee() },
			})),
			h.dt.attrs(sx(styles.label)).children("Project"),
			h.dd.attrs(sx(styles.value)).children(Suggest(h, {
				key: "project",
				props: {
					agentId: "suggest-demo:project",
					id: "pay-415-project",
					field: "Project",
					value: { value: "eu-invoices", label: "EU invoicing" },
					status: project,
					reason: "Four of the last five VAT bugs were filed under EU invoicing.",
					source: "Triage assistant",
				},
				onEmit: { ...silent, RequestedAccept: () => undefined, RequestedDismiss: () => undefined, RequestedUndo: () => Message.UndidProject() },
			})),
			h.dt.attrs(sx(styles.label)).children("Labels"),
			h.dd.attrs(sx(styles.value)).children(Suggest(h, {
				key: "labels",
				props: { agentId: "suggest-demo:labels", id: "pay-415-labels", field: "Labels", value: { value: "", label: "" }, status: "processing" },
				onEmit: { ...silent, RequestedAccept: () => undefined, RequestedDismiss: () => undefined },
			})),
		),
})

export const example = { title: "Beside an issue's properties" }
