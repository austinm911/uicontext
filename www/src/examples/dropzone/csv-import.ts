import { Command, UiSchema } from "effect/ui"
import { Html, HtmlFiles } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { formatCount } from "../../../../src/domain/Format.ts"
import { formatBytes } from "../../../../src/domain/Upload.ts"
import { sx, liveRegion } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"
import { Dropzone } from "../../../../src/upload/Dropzone.ts"
import { only } from "../../../../src/Emit.ts"

export const example = {
	title: "Import a CSV with a size limit",
	description: "One CSV up to 5 MB. The file is read in the browser and previewed before anything is imported; a bigger file or a spreadsheet is turned away with the reason.",
	order: 2,
	uses: "button",
}

const Preview = Schema.Struct({ name: Schema.String, size: Schema.Number, headers: Schema.Array(Schema.String), rows: Schema.Array(Schema.Array(Schema.String)), count: Schema.Number })

const Model = UiSchema.TaggedEnum({
	Choosing: {},
	Reading: { name: Schema.String },
	Previewing: { preview: Preview },
	Imported: { name: Schema.String, count: Schema.Number },
	Failed: { name: Schema.String },
})
type Model = typeof Model.Type

const Message = UiSchema.TaggedEnum({
	PickedCsv: { file: Schema.instanceOf(File) },
	CompletedReadCsv: { preview: Preview },
	FailedReadCsv: { name: Schema.String },
	ClickedImport: {},
	ClickedStartOver: {},
})

/** The first lines of a CSV, split on commas outside quotes. */
const parse = (text: string) => {
	const lines = text.split(/\r?\n/u).filter((line) => line.trim() !== "")
	const cells = (line: string) => [...line.matchAll(/("([^"]|"")*"|[^,]*)(,|$)/gu)].map((m) => (m[1] ?? "").replace(/^"|"$/gu, "").replaceAll('""', '"')).slice(0, -1)
	return { headers: cells(lines[0] ?? ""), rows: lines.slice(1, 4).map(cells), count: Math.max(0, lines.length - 1) }
}

// reading a big file is cancelled if another is chosen first
const ReadCsv = Command.make("csv/ReadCsv", { args: { file: Schema.instanceOf(File) }, mode: "switch" }, ({ file }) =>
	HtmlFiles.readAsText(file).pipe(
		Effect.match({
			onSuccess: (text) => Message.CompletedReadCsv({ preview: { name: file.name, size: file.size, ...parse(text) } }),
			onFailure: () => Message.FailedReadCsv({ name: file.name }),
		}),
	))

const styles = stylex.create({
	panel: { display: "grid", gap: space.lg, inlineSize: "min(100%, 34rem)" },
	note: { margin: 0, color: color.muted, fontSize: font.sm },
	table: { inlineSize: "100%", borderCollapse: "collapse", fontSize: font.sm, tableLayout: "fixed" },
	scroll: { overflowX: "auto", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.control },
	th: { paddingBlock: space.sm, paddingInline: space.md, textAlign: "start", fontWeight: 500, color: color.muted, backgroundColor: color.raised, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
	td: { paddingBlock: space.sm, paddingInline: space.md, borderBlockStartWidth: 1, borderBlockStartStyle: "solid", borderBlockStartColor: color.line, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
	row: { display: "flex", alignItems: "center", gap: space.sm, flexWrap: "wrap" },
	strong: { color: color.fg, fontWeight: 500 },
})

export const ContactImport = Html.component({ name: "ContactImport", model: Model, message: Message }).make({
	init: () => Model.Choosing(),
	update: {
		PickedCsv: ($, { file }) => $.set(Model.Reading({ name: file.name })).run(ReadCsv.make({ file })),
		CompletedReadCsv: (_, { preview }) => Model.Previewing({ preview }),
		FailedReadCsv: (_, { name }) => Model.Failed({ name }),
		ClickedImport: ($) => ($.model._tag === "Previewing" ? Model.Imported({ name: $.model.preview.name, count: $.model.preview.count }) : $.model),
		ClickedStartOver: () => Model.Choosing(),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.panel)).children(
			(model._tag === "Choosing" || model._tag === "Failed") &&
				Dropzone(h, {
					props: {
						label: "Import contacts from a CSV",
						size: "sm",
						prompt: "Drop a CSV here or choose one",
						accept: { types: [".csv", "text/csv"], typeLabel: "CSV", typeNoun: "a CSV file", maxSize: 5 * 1024 * 1024, maxFiles: 1 },
					},
					onEmit: only({
						RequestedPick: ({ files }) => (files[0] === undefined ? undefined : Message.PickedCsv({ file: files[0] })),
					}),
				}),
			model._tag === "Failed" && h.p.attrs({ role: "alert", ...sx(styles.note) }).children(`${model.name} couldn't be read. Try saving it again as CSV.`),
			h.p.attrs({ role: "status", ...sx(liveRegion.quiet, styles.note) }).children(model._tag === "Reading" ? `Reading ${model.name}…` : null),
			model._tag === "Previewing" && [
				h.p.key("summary").attrs(sx(styles.note)).children(
					h.span.attrs(sx(styles.strong)).children(model.preview.name),
					` · ${formatBytes(model.preview.size)} · ${formatCount(model.preview.count, "contact")}`,
				),
				model.preview.headers.length > 0 &&
					h.div.key("table").attrs(sx(styles.scroll)).children(
						h.table.attrs(sx(styles.table)).children(
							h.thead.children(h.tr.children(model.preview.headers.map((cell, i) => h.th.key(String(i)).attrs({ scope: "col", ...sx(styles.th) }).children(cell)))),
							h.tbody.children(model.preview.rows.map((row, r) =>
								h.tr.key(String(r)).children(model.preview.headers.map((_, i) => h.td.key(String(i)).attrs(sx(styles.td)).children(row[i] ?? ""))))),
						),
					),
				h.div.key("actions").attrs(sx(styles.row)).children(
					Button(h, { tone: "primary" }).disabled(model.preview.count === 0).on("click", Message.ClickedImport())
						.children(model.preview.count === 0 ? "Nothing to import" : `Import ${formatCount(model.preview.count, "contact")}`),
					Button(h, { emphasis: "ghost" }).on("click", Message.ClickedStartOver()).children("Choose another file"),
				),
			],
			model._tag === "Imported" && [
				h.p.key("done").attrs({ role: "status", ...sx(styles.note) }).children(`Imported ${formatCount(model.count, "contact")} from ${model.name}.`),
				Button(h, { emphasis: "ghost" }).key("again").on("click", Message.ClickedStartOver()).children("Import another file"),
			],
		),
})
