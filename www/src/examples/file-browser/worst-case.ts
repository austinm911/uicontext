import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { only } from "../../../../src/Emit.ts"
import { FileBrowser, type FileItem } from "../../../../src/FileBrowser.ts"
import { sx } from "../../../../src/Sx.ts"
import { cameraFile, germanLabel, longFile } from "../_shared/worst-data.ts"
import { longName } from "../_shared/upload-worst-case.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 52rem)" } })

// eight folders deep, each with a long name, so the path has to give
const depth = [
	"Northwind Industries Holdings",
	"Finance and Accounting (shared with external auditors)",
	"2026",
	"Q4 close — October, November and December",
	germanLabel,
	"Vendor invoices",
	"Archived",
	"Needs review before the board meeting",
]
const folders: ReadonlyArray<FileItem> = depth.map((name, i): FileItem => ({ id: `d${i}`, name, kind: "folder", parent: i === 0 ? null : `d${i - 1}`, modified: "2026-11-30" }))
const deepest = `d${depth.length - 1}`

const items: ReadonlyArray<FileItem> = [
	...folders,
	{ id: "scans", name: "Scans", kind: "folder", parent: deepest, modified: "2026-12-01" },
	{ id: "empty", name: "Empty", kind: "folder", parent: deepest },
	{ id: "long", name: longName, kind: "file", parent: deepest, size: 18_400_000, modified: "2026-12-01" },
	{ id: "nobreak", name: "invoice_line_item_adjustments_northwind_industries_holdings_2026_q4_final_reviewed.xlsx", kind: "file", parent: deepest, size: 0, modified: "1999-01-01" },
	{ id: "camera", name: cameraFile, kind: "file", parent: deepest, size: 48_320_112_000, modified: "2099-12-31" },
	{ id: "deck", name: longFile, kind: "file", parent: deepest, size: 1, modified: "2026-11-02" },
	{ id: "zh", name: "季度财务报告（最终版）.pdf", kind: "file", parent: deepest, size: 212_904, modified: "2026-10-14" },
	{ id: "ar", name: "تقرير الربع الرابع.pdf", kind: "file", parent: deepest, size: 198_330, modified: "2026-10-15" },
	{ id: "emoji", name: "🦊.png", kind: "file", parent: deepest, size: 3_412 },
	{ id: "x", name: "x", kind: "file", parent: deepest },
	// a folder of 1,284 files
	...Array.from({ length: 1_284 }, (_, i): FileItem => ({ id: `scan${i}`, name: `Scan ${i + 1}.pdf`, kind: "file", parent: "scans", size: 240_000 + i * 97, modified: "2026-12-01" })),
]

const Message = UiSchema.TaggedEnum({ Browsed: { folder: Schema.NullOr(Schema.String) } })

export const FileBrowserWorstCase = Html.component({
	name: "FileBrowserWorstCase",
	model: Schema.Struct({ folder: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ folder: deepest }),
	update: { Browsed: ($, { folder }) => $.evolve({ folder }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			FileBrowser(h, {
				key: "worst",
				props: { id: "worst", label: "Shared drive of Northwind Industries Holdings", items, value: model.folder },
				onEmit: only({ RequestedChange: ({ value }) => Message.Browsed({ folder: value }) }),
			}),
		),
})

export const example = { title: "Worst case", uses: "domain" }
