import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { buttonStyle } from "../Button.ts"
import { type Item, type Property, type Value } from "../domain/Record.ts"
import { Kbd } from "../Kbd.ts"
import { Sheet } from "../Sheet.ts"
import { sx } from "../Sx.ts"
import { color, font, radius, space } from "../tokens.stylex.ts"
import { CellMarks, isEmpty, readValue, ValueView } from "./Property.ts"

// Peek: a record's preview beside the view it came from, so triage never leaves the list. Space on
// a focused row or card, or a row's hover action, opens it; j and k (or the arrows) move to the
// next and previous record without closing it; Enter opens the record's page; Escape closes it and
// focus goes back to the row. It's a Sheet on the right (a bottom sheet on a phone is the Sheet's
// own swipe), so it is modal and announced as a dialog named by the record.
//
// List, Board and Data Grid own whether it's open and which record it shows; they draw it with:
//
//   Peek(h, { record, fields, position: { index: 3, count: 40 }, locale,
//     onClose: Msg.ClosedPeek(), onOpen: Msg.OpenedPeekRecord(), onStep: (by) => Msg.SteppedPeek({ by }) })

export interface PeekOptions<M> {
	/** the record to show; nothing shows while it's undefined */
	readonly record: Item | undefined
	readonly fields: ReadonlyArray<Property>
	/** values to show in place of the record's own, such as an edit still waiting on the app */
	readonly shown?: (record: Item, key: string) => Value
	/** "3 of 40", so the person knows where j and k lead */
	readonly position?: { readonly index: number; readonly count: number }
	readonly locale?: string | undefined
	readonly onClose: M
	/** open the record's page; absent hides the button */
	readonly onOpen?: M
	/** move to the next (1) or previous (-1) record */
	readonly onStep?: (by: 1 | -1) => M
}

const styles = stylex.create({
	head: { display: "flex", alignItems: "center", gap: space.sm, marginBottom: space.md, color: color.muted, fontSize: font.sm },
	prefix: { fontVariantNumeric: "tabular-nums", color: color.faint },
	note: { margin: 0, marginBottom: space.lg, color: color.muted, fontSize: font.sm, lineHeight: 1.5 },
	fields: {
		display: "grid",
		gridTemplateColumns: "minmax(96px, 34%) minmax(0, 1fr)",
		alignItems: "center",
		columnGap: space.lg,
		rowGap: space.xs,
		margin: 0,
	},
	label: {
		display: "flex",
		alignItems: "center",
		minHeight: 32,
		margin: 0,
		color: color.muted,
		fontSize: font.sm,
		overflow: "hidden",
		textOverflow: "ellipsis",
		whiteSpace: "nowrap",
	},
	value: { display: "flex", alignItems: "center", gap: space.xs, minHeight: 32, minWidth: 0, margin: 0, fontSize: font.sm },
	steps: { display: "flex", alignItems: "center", gap: space.xs, marginInlineEnd: "auto" },
	position: { color: color.faint, fontSize: font.xs, fontVariantNumeric: "tabular-nums", paddingInline: space.xs },
	hint: { display: "inline-flex", alignItems: "center", gap: space.xs, color: color.faint, fontSize: font.xs },
	body: { outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` }, borderRadius: radius.md },
})

const STEP_KEYS: Readonly<Record<string, 1 | -1>> = { j: 1, ArrowDown: 1, k: -1, ArrowUp: -1 }

export const Peek = <M>(h: Html.H<M>, options: PeekOptions<M>) => {
	const record = options.record
	const read = (key: string) =>
		record === undefined ? null : options.shown !== undefined ? options.shown(record, key) : readValue(record, key)
	const title = record === undefined ? "Preview" : record.title === "" ? "Untitled" : record.title
	return Sheet(h, {
		key: "peek",
		open: record !== undefined,
		side: "right",
		size: "md",
		title,
		...(record?.prefix === undefined ? {} : { description: record.prefix }),
		onRequestedClose: options.onClose,
		children: [
			h.div
				.attrs(sx(styles.body))
				.on(
					"keydown",
					({ key, ctrl, meta, alt, editable }) => {
						if (editable || ctrl || meta || alt) return undefined
						const by = STEP_KEYS[key]
						if (by !== undefined && options.onStep !== undefined) return options.onStep(by)
						if (key === "Enter" && options.onOpen !== undefined) return options.onOpen
						return undefined
					},
					{ preventDefault: true },
				)
				.children(
					record?.note !== undefined && h.p.attrs(sx(styles.note)).children(record.note),
					h.dl.attrs(sx(styles.fields)).children(
						...options.fields.flatMap((field) => {
							const value = read(field.key)
							return [
								h.dt.key(`l:${field.key}`).attrs({ title: field.label, ...sx(styles.label) }).children(field.label),
								h.dd
									.key(`v:${field.key}`)
									.attrs(sx(styles.value))
									.children(
										ValueView(h, {
											property: field,
											value,
											locale: options.locale,
											labelEmpty: isEmpty(value),
										}),
										CellMarks(h, record?.cells?.[field.key]),
									),
							]
						}),
					),
				),
		],
		footer: [
			h.div.key("steps").attrs(sx(styles.steps)).children(
				options.onStep !== undefined &&
					h.button
						.attrs({ type: "button", "aria-label": "Previous record", ...sx(...buttonStyle({ size: "sm", emphasis: "ghost", iconOnly: true })) })
						.on("click", options.onStep(-1))
						.children("↑"),
				options.onStep !== undefined &&
					h.button
						.attrs({ type: "button", "aria-label": "Next record", ...sx(...buttonStyle({ size: "sm", emphasis: "ghost", iconOnly: true })) })
						.on("click", options.onStep(1))
						.children("↓"),
				options.position !== undefined &&
					h.span
						.attrs({ "aria-live": "polite", ...sx(styles.position) })
						.children(`${options.position.index + 1} of ${options.position.count}`),
			),
			options.onOpen !== undefined &&
				h.button
					.key("open")
					.attrs({ type: "button", ...sx(...buttonStyle({ size: "sm", tone: "primary" })) })
					.on("click", options.onOpen)
					.children("Open", Kbd(h, "enter", { size: "sm" })),
		],
	})
}
