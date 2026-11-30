import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Board } from "../../../src/kit/Board.ts"
import { Item, Outcome, Value } from "../../../src/kit/Property.ts"
import { sx } from "../../../src/Sx.ts"
import { color, radius } from "../../../src/tokens.stylex.ts"
import { gallery, Section } from "../Section.ts"
import { sampleItems, sampleProperties } from "./List.ts"

// K-BOARD with three hundred issues in columns by status. A pretend server answers each move after
// a moment and refuses one rule ("Done needs an estimate"), so the card goes back and says why.

const BoardSectionMessage = UiSchema.TaggedEnum({
	RequestedEditBoard: { request: Schema.String, item: Schema.String, key: Schema.String, value: Value },
	CompletedAnswerBoard: {
		request: Schema.String,
		item: Schema.String,
		key: Schema.String,
		value: Value,
		refused: Schema.NullOr(Schema.String),
	},
	RequestedReorderBoard: { item: Schema.String, before: Schema.NullOr(Schema.String) },
	RequestedCreateBoard: { group: Schema.String },
	RequestedOpenBoard: { item: Schema.String },
	ChoseBoardGrouping: { group: Schema.String },
	ClickedBoardLoading: {},
})

const AnswerBoard = Command.make(
	"AnswerBoard",
	{
		args: {
			request: Schema.String,
			item: Schema.String,
			key: Schema.String,
			value: Value,
			refused: Schema.NullOr(Schema.String),
		},
	},
	(args) => Effect.sleep("600 millis").pipe(Effect.as(BoardSectionMessage.CompletedAnswerBoard(args))),
)

const styles = stylex.create({
	frame: {
		height: 560,
		overflow: "hidden",
		borderRadius: radius.lg,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.app,
	},
})

export const BoardSection = Html.component({
	name: "BoardSection",
	model: Schema.Struct({
		items: Schema.Array(Item),
		outcomes: Schema.Array(Outcome),
		group: Schema.String,
		ran: Schema.String,
		loading: Schema.Boolean,
	}),
	message: BoardSectionMessage,
}).make({
	init: () => ({ items: sampleItems(300), outcomes: [], group: "status", ran: "", loading: false }),
	update: {
		RequestedEditBoard: ($, { request, item, key, value }) => {
			const row = $.model.items.find((i) => i.id === item)
			const refused =
				key === "status" && value === "done" && (row?.values.estimate ?? null) === null
					? "Done needs an estimate first."
					: null
			return $.run(AnswerBoard.make({ request, item, key, value, refused }))
		},
		CompletedAnswerBoard: ($, { request, item, key, value, refused }) =>
			refused === null
				? $.evolve({
						items: (all) => all.map((i) => (i.id === item ? { ...i, values: { ...i.values, [key]: value } } : i)),
						outcomes: (o) => [...o.slice(-20), { request, refused: null }],
					})
				: $.evolve({ outcomes: (o) => [...o.slice(-20), { request, refused }] }),
		RequestedReorderBoard: ($, { item, before }) =>
			$.evolve({
				items: (all) => {
					const card = all.find((i) => i.id === item)
					if (card === undefined) return all
					const rest = all.filter((i) => i.id !== item)
					const at = before === null ? rest.length : rest.findIndex((i) => i.id === before)
					return [...rest.slice(0, at < 0 ? rest.length : at), card, ...rest.slice(at < 0 ? rest.length : at)]
				},
			}),
		RequestedCreateBoard: ($, { group }) => $.evolve({ ran: `New issue in ${group || "the empty column"}` }),
		RequestedOpenBoard: ($, { item }) => $.evolve({ ran: `Open ${item}` }),
		ChoseBoardGrouping: ($, { group }) => $.evolve({ group }),
		ClickedBoardLoading: ($) => $.evolve({ loading: (l) => !l }),
	},
	view: (h, model) =>
		Section(h, {
			title: "Board",
			kit: "K-BOARD",
			note: "Drag a card to another column, or press Mod+Left or Right on it. A move is a request: setting an issue without an estimate to Done is refused, and the card goes back with the reason. Alt+Up or Down reorders within a column; x selects; Enter opens.",
			children: [
				h.div.attrs(sx(gallery.row)).children(
					h.label.attrs(sx(gallery.note)).children(
						"Columns by ",
						h.select
							.value(model.group)
							.on("change", ({ value }) => BoardSectionMessage.ChoseBoardGrouping({ group: value }))
							.children(
								h.option.attrs({ value: "status" }).children("Status"),
								h.option.attrs({ value: "priority" }).children("Priority"),
								h.option.attrs({ value: "assignee" }).children("Assignee"),
							),
					),
					h.button
						.attrs({ type: "button" })
						.on("click", BoardSectionMessage.ClickedBoardLoading())
						.children(model.loading ? "Show cards" : "Show loading"),
					model.ran !== "" && h.span.attrs(sx(gallery.note)).children(`Requested: ${model.ran}`),
				),
				h.div.attrs(sx(styles.frame)).children(
					Board(h, {
						props: {
							label: "Issues board",
							agentId: "gallery-board",
							items: model.items,
							properties: sampleProperties,
							groupBy: model.group,
							card: [
								{ key: "assignee", at: "corner" },
								{ key: "priority", compact: true },
								{ key: "status", compact: true },
								{ key: "labels" },
								{ key: "estimate" },
								{ key: "due" },
							].filter((c) => c.key !== model.group) as ReadonlyArray<{
								readonly key: string
								readonly at?: "corner" | "footer"
								readonly compact?: boolean
							}>,
							reorderable: true,
							create: "New issue",
							loading: model.loading,
							actions: [
								{ id: "archive", label: "Archive" },
								{ id: "trash", label: "Trash", tone: "danger", consequential: true },
							],
							outcomes: model.outcomes,
						},
						onEmit: {
							RequestedEdit: (e) => BoardSectionMessage.RequestedEditBoard(e),
							RequestedReorder: (e) => BoardSectionMessage.RequestedReorderBoard(e),
							RequestedCreate: (e) => BoardSectionMessage.RequestedCreateBoard(e),
							RequestedOpen: (e) => BoardSectionMessage.RequestedOpenBoard(e),
							RequestedAction: () => undefined,
							Selected: () => undefined,
						},
					}),
				),
			],
		}),
})

/** What agents may do in this section: collected into the docs' allow list (agent.config.ts). */
