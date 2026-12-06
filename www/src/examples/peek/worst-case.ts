import { UiSchema } from "effect/ui"
import { Html, HtmlCommand } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { Peek } from "../../../../src/Peek.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"
import { issueFields } from "../_shared/issues.ts"
import { worstPeople } from "../_shared/worst-case.ts"
import { worstIssues } from "../_shared/worst-records.ts"

// The last five of 1,284 issues: a long title, "x" with nothing filled in, a link with nowhere to
// break, Japanese and a German compound, an estimate of a million points. Peek at any of them.

const fields = issueFields.map((f) => (f.key === "assignee" ? { ...f, options: worstPeople } : f))
const total = 1284

const styles = stylex.create({
	list: { display: "grid", gap: space.xs, margin: 0, padding: 0, listStyle: "none", inlineSize: "min(100%, 420px)" },
	item: {
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		gap: space.md,
		paddingBlock: space.sm,
		paddingInline: space.md,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.control,
		fontSize: font.sm,
	},
	title: { minInlineSize: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
})

const Message = UiSchema.TaggedEnum({
	ClickedPeek: { index: Schema.Number },
	ClosedPeek: {},
	SteppedPeek: { by: Schema.Literals([1, -1]) },
	Focused: {},
})

const PeekButton = Html.ref("PeekWorstCase.peek", "button")

export const PeekWorstCase = Html.component({
	name: "PeekWorstCase",
	model: Schema.Struct({ peeking: Schema.NullOr(Schema.Number) }),
	message: Message,
}).make({
	init: () => ({ peeking: null }),
	update: {
		ClickedPeek: ($, { index }) => $.evolve({ peeking: index }),
		ClosedPeek: ($) => {
			const shown = $.model.peeking === null ? undefined : worstIssues[$.model.peeking]
			const closed = $.evolve({ peeking: null })
			return shown === undefined ? closed : closed.run(HtmlCommand.focus(PeekButton.at(shown.id), () => Message.Focused()))
		},
		Focused: ($) => $.model,
		SteppedPeek: ($, { by }) =>
			$.evolve({ peeking: (at) => (at === null ? null : Math.min(worstIssues.length - 1, Math.max(0, at + by))) }),
	},
	view: (h, { peeking }) =>
		h.div.children(
			h.ul.attrs({ "aria-label": "Issues", ...sx(styles.list) }).children(
				worstIssues.map((issue, index) =>
					h.li.key(issue.id).attrs(sx(styles.item)).children(
						h.span.attrs(sx(styles.title)).children(issue.title),
						Button(h, { size: "sm", emphasis: "ghost" })
							.ref(PeekButton.at(issue.id))
							.attrs({ "aria-label": `Peek at ${issue.prefix ?? issue.title}` })
							.on("click", Message.ClickedPeek({ index }))
							.children("Peek"),
					),
				),
			),
			Peek(h, {
				record: peeking === null ? undefined : worstIssues[peeking],
				fields,
				position: { index: total - worstIssues.length + (peeking ?? 0), count: total },
				locale: "en-US",
				onClose: Message.ClosedPeek(),
				onStep: (by) => Message.SteppedPeek({ by }),
			}),
		),
})

export const example = { title: "Worst case" }
