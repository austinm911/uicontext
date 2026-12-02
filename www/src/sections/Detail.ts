import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Detail } from "../../../src/kit/Detail.ts"
import { Item, Outcome, type Property, Value } from "../../../src/kit/Property.ts"
import { sx } from "../../../src/Sx.ts"
import { color, font, space } from "../../../src/tokens.stylex.ts"
import { gallery, Section } from "../Section.ts"
import { sampleProperties } from "./List.ts"

// K-DETAIL: one issue's page. The body and footer are slots the app fills (an editor, activity).
// A pretend server answers after a moment and refuses estimates over 8.

const DetailSectionMessage = UiSchema.TaggedEnum({
	RequestedEditDetail: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
	CompletedAnswerDetail: {
		request: Schema.String,
		key: Schema.String,
		value: Value,
		refused: Schema.NullOr(Schema.String),
	},
	RequestedActionDetail: { action: Schema.String },
	ClickedDetailState: { state: Schema.String },
})

const AnswerDetail = Command.make(
	"AnswerDetail",
	{ args: { request: Schema.String, key: Schema.String, value: Value, refused: Schema.NullOr(Schema.String) } },
	(args) => Effect.sleep("500 millis").pipe(Effect.as(DetailSectionMessage.CompletedAnswerDetail(args))),
)

const properties: ReadonlyArray<Property> = [
	...sampleProperties,
	{ key: "points", label: "Points", kind: "number", readOnly: "Computed from Estimate" },
]

const issue: Item = {
	id: "t12",
	prefix: "ENG-12",
	title: "Export to CSV drops the last row",
	values: {
		status: "doing",
		priority: "high",
		assignee: "grace",
		labels: ["bug"],
		estimate: 3,
		due: "2026-12-14",
		points: 6,
	},
	cells: { labels: { setBy: { label: "Triage suggestion, accepted by Ada", agent: true } } },
}

const styles = stylex.create({
	body: { margin: 0, color: color.muted, lineHeight: 1.6 },
	footer: {
		display: "flex",
		flexDirection: "column",
		gap: space.sm,
		paddingTop: space.lg,
		borderTopWidth: 1,
		borderTopStyle: "solid",
		borderTopColor: color.line,
		color: color.faint,
		fontSize: font.sm,
	},
})

export const DetailSection = Html.component({
	name: "DetailSection",
	model: Schema.Struct({ item: Item, outcomes: Schema.Array(Outcome), state: Schema.String, ran: Schema.String }),
	message: DetailSectionMessage,
}).make({
	init: () => ({ item: issue, outcomes: [], state: "normal", ran: "" }),
	update: {
		RequestedEditDetail: ($, { request, key, value }) =>
			$.run(
				AnswerDetail.make({
					request,
					key,
					value,
					refused: key === "estimate" && typeof value === "number" && value > 8 ? "Estimates go up to 8 points." : null,
				}),
			),
		CompletedAnswerDetail: ($, { request, key, value, refused }) =>
			refused === null
				? $.evolve({
						item: (i) =>
							key === "title"
								? { ...i, title: String(value) }
								: {
										...i,
										values: {
											...i.values,
											[key]: value,
											points:
												key !== "estimate" ? (i.values.points ?? null) : typeof value === "number" ? value * 2 : null,
										},
									},
						outcomes: (o) => [...o.slice(-20), { _tag: "Accepted" as const, request }],
					})
				: $.evolve({ outcomes: (o) => [...o.slice(-20), { _tag: "Refused" as const, request, reason: refused }] }),
		RequestedActionDetail: ($, { action }) =>
			action === "restore" ? $.evolve({ state: "normal", ran: "Restored" }) : $.evolve({ ran: `Requested: ${action}` }),
		ClickedDetailState: ($, { state }) => $.evolve({ state }),
	},
	view: (h, model) =>
		Section(h, {
			title: "Detail",
			kit: "K-DETAIL",
			note: "One object's page: the title edits in place, each property is a button that opens its editor, and the body and footer are the app's (an editor, the activity). An estimate over 8 is refused and the old value comes back. Delete is destructive: an agent must name the item.",
			children: [
				h.div.attrs(sx(gallery.row)).children(
					...[
						["normal", "Normal"],
						["duplicate", "A duplicate"],
						["trashed", "In the trash"],
						["loading", "Loading"],
					].map(([state, label]) =>
						h.button
							.key(state!)
							.attrs({ type: "button", "aria-pressed": String(model.state === state) })
							.on("click", DetailSectionMessage.ClickedDetailState({ state: state! }))
							.children(label!),
					),
					model.ran !== "" && h.span.attrs(sx(gallery.note)).children(model.ran),
				),
				Detail(h, {
					props: {
						agentId: "gallery-detail",
						item: model.state === "duplicate" ? { ...model.item, locked: "This is a duplicate of ENG-2" } : model.item,
						properties,
						panel: ["status", "priority", "assignee", "labels", "estimate", "points", "due"],
						titleEditable: true,
						trail: ["Engineering", model.item.prefix ?? ""],
						banner:
							model.state === "duplicate"
								? { tone: "warning", text: "This is a duplicate of ENG-2. Its properties follow ENG-2." }
								: model.state === "trashed"
									? {
											tone: "danger",
											text: "This issue is in the trash and will be deleted in 30 days.",
											action: { id: "restore", label: "Restore" },
										}
									: null,
						readOnly: model.state === "trashed" ? "This issue is in the trash." : undefined,
						loading: model.state === "loading",
						actions: [
							{ id: "archive", label: "Archive" },
							{ id: "delete", label: "Delete", tone: "danger", consequential: true },
						],
						outcomes: model.outcomes,
					},
					slots: {
						body: h.p
							.attrs(sx(styles.body))
							.children(
								"Exporting a view with more than 1,000 rows leaves out the last one. It happens for every format, so the bug is in the paging, not the writer.",
							),
						footer: h.div
							.attrs(sx(styles.footer))
							.children(
								h.span.children("Ada created the issue · 2 days ago"),
								h.span.children("Triage Intelligence added the label Bug, for Ada · yesterday"),
							),
					},
					onEmit: {
						RequestedEdit: (e) => DetailSectionMessage.RequestedEditDetail(e),
						RequestedAction: ({ action }) => DetailSectionMessage.RequestedActionDetail({ action }),
					},
				}),
			],
		}),
})

/** What agents may do in this section: collected into the docs' allow list (agent.config.ts). */
