import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button } from "../../../src/Button.ts"
import { DialogFooter, DialogHeader } from "../../../src/Dialog.ts"
import { GlyphView } from "../../../src/Glyph.ts"
import { Kbd } from "../../../src/Kbd.ts"
import { PeekFields } from "../../../src/kit/Peek.ts"
import { SheetPreview } from "../../../src/Sheet.ts"
import { sx } from "../../../src/Sx.ts"
import { color, font, radius, shadow, space } from "../../../src/tokens.stylex.ts"
import { issueFields, issues } from "./data.ts"
import type { ExampleId } from "./index.ts"

// What an overlay example opens, drawn in place under its trigger, so the preview (and the
// components index's thumbnail) shows the overlay at rest. A still is a picture: inert and hidden
// from assistive technology. The trigger above it opens the real one. Stills aren't part of the
// example's code.

const styles = stylex.create({
	stage: { display: "grid", justifyItems: "center", gap: space.xl, width: "100%" },
	still: { display: "grid", justifyItems: "center", width: "100%", pointerEvents: "none", userSelect: "none" },
	dialog: {
		boxSizing: "border-box",
		width: "min(100%, 400px)",
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: radius.lg,
		backgroundColor: color.overlay,
		color: color.fg,
		boxShadow: shadow.lg,
		fontSize: font.base,
		textAlign: "start",
	},
	dialogBody: { display: "grid", gap: 20 },
	palette: {
		boxSizing: "border-box",
		width: "min(100%, 30rem)",
		overflow: "hidden",
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: radius.xl,
		backgroundColor: color.overlay,
		color: color.fg,
		boxShadow: shadow.lg,
		fontSize: font.sm,
		textAlign: "start",
	},
	context: {
		paddingInline: space.lg,
		paddingTop: space.md,
		fontSize: font.xs,
		color: color.muted,
	},
	search: {
		display: "flex",
		alignItems: "center",
		gap: space.md,
		height: 44,
		paddingInline: space.lg,
		borderBottomWidth: 1,
		borderBottomStyle: "solid",
		borderBottomColor: color.line,
		color: color.faint,
		fontSize: font.base,
	},
	group: { display: "grid", padding: space.xs },
	peek: { width: "100%", height: 460 },
	position: { marginInlineEnd: "auto", color: color.faint, fontSize: font.xs, fontVariantNumeric: "tabular-nums" },
	groupLabel: { paddingInline: space.md, paddingBlock: space.xs, fontSize: font.xs, fontWeight: 500, color: color.muted },
	row: {
		display: "flex",
		alignItems: "center",
		gap: space.md,
		height: 34,
		paddingInline: space.md,
		borderRadius: radius.md,
	},
	rowActive: { backgroundColor: color.selected },
	label: { flexGrow: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	hint: { color: color.muted, fontSize: font.xs },
})

const ArchiveDialogStill = <M>(h: Html.H<M>): View.Content<M> =>
	h.div.attrs(sx(styles.dialog)).children(
		h.div.attrs(sx(styles.dialogBody)).children(
			DialogHeader(h, {
				title: "Archive this project?",
				description: "Its issues and run history stay available to search. You can restore it any time.",
			}),
			DialogFooter(h, [
				Button(h, { emphasis: "outline" }).attr("tabindex", "-1").children("Cancel"),
				Button(h, { tone: "danger" }).attr("tabindex", "-1").children("Archive"),
			]),
		),
	)

const paletteRows = [
	{ group: "Issue", rows: [
		{ label: "Change status…", hint: "In Progress", keys: ["S"], active: true, glyph: true },
		{ label: "Assign to…", keys: ["A"] },
		{ label: "Copy issue link", keys: ["⌘", "⇧", "C"] },
	] },
	{ group: "Navigation", rows: [
		{ label: "Go to inbox", keys: ["G", "I"] },
		{ label: "Go to my issues", keys: ["G", "M"] },
	] },
] as const

const IssueCommandsStill = <M>(h: Html.H<M>): View.Content<M> =>
	h.div.attrs(sx(styles.palette)).children(
		h.div.attrs(sx(styles.context)).children("ENG-142 Sign-in link expires early"),
		h.div.attrs(sx(styles.search)).children("Type a command or search…"),
		paletteRows.map(({ group, rows }) =>
			h.div.key(group).attrs(sx(styles.group)).children(
				h.div.attrs(sx(styles.groupLabel)).children(group),
				rows.map((row) =>
					h.div.key(row.label).attrs(sx(styles.row, "active" in row && styles.rowActive)).children(
						"glyph" in row
							? GlyphView(h, { _tag: "Ring", color: color.caution, progress: 0.5, label: "In Progress" })
							: null,
						h.span.attrs(sx(styles.label)).children(row.label),
						"hint" in row ? h.span.attrs(sx(styles.hint)).children(row.hint) : null,
						Kbd(h, row.keys, { size: "sm" }),
					)),
			)),
	)

/** The first backlog issue as Space on its row shows it: a sheet with every field. */
const PeekStill = <M>(h: Html.H<M>): View.Content<M> => {
	const record = issues[0]!
	return SheetPreview(h, {
		size: "md",
		title: record.title,
		...(record.prefix === undefined ? {} : { description: record.prefix }),
		children: [PeekFields(h, { record, fields: issueFields })],
		footer: [
			h.span.key("position").attrs(sx(styles.position)).children(`1 of ${issues.length}`),
			Button(h, { size: "sm", tone: "primary" }).key("open").children("Open", Kbd(h, "mod+enter", { size: "sm" })),
		],
		style: styles.peek,
	})
}

export const stills: Partial<Record<ExampleId, <M>(h: Html.H<M>) => View.Content<M>>> = {
	dialog: ArchiveDialogStill,
	"command-menu": IssueCommandsStill,
	peek: PeekStill,
}

/** The live example, with its still under it when it has one. */
export const WithStill = <M>(h: Html.H<M>, id: ExampleId, live: View.Content<M>): View.Content<M> => {
	const still = stills[id]
	return still === undefined
		? live
		: h.div.attrs(sx(styles.stage)).children(
			live,
			h.div.attrs({ inert: "", "aria-hidden": "true", "data-still": "", ...sx(styles.still) }).children(still(h)),
		)
}
