import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { FileCard, FileList } from "../../../../src/FileList.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { cameraFile, longFile } from "../_shared/worst-case.ts"
import { longName } from "../_shared/upload-worst-case.ts"

const styles = stylex.create({
	column: { display: "grid", gap: space.lg, inlineSize: "min(100%, 22rem)" },
	panel: { padding: space.sm, borderRadius: corner.card, borderWidth: 1, borderStyle: "solid", borderColor: color.line },
})

// names cut in the middle, one with nowhere to break, other scripts, no extension, an empty file, a
// 48 GB one, no size or source at all, and a task with no files yet
export const FilesWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.column)).children(
		h.div.attrs(sx(styles.panel)).children(FileList(h, {
			label: "Files",
			locale: "en-US",
			files: [
				{ id: "long", name: longName, size: 18_400_000, detail: "212 pages", source: "Made from every ledger the bank sent between July and September", href: "#long" },
				{ id: "deck", name: longFile, size: 8_400_000, detail: "31 pages", source: "From Aleksandra Wiśniewska-Kowalczyk's email", href: "#deck" },
				{ id: "camera", name: cameraFile, size: 3_100_000, source: "From your phone" },
				{ id: "cjk", name: "第三四半期の売上報告書（最終版）.xlsx", size: 1_284_000, source: "王秀英", href: "#cjk" },
				{ id: "rtl", name: "تقرير المبيعات الربع السنوي.pdf", size: 412_000, href: "#rtl" },
				{ id: "video", name: "site-walkthrough-north-field-drone.mov", size: 48_000_000_000, source: "Recorded by 🦊 Fox" },
				{ id: "empty", name: "notes.txt", size: 0 },
				{ id: "bare", name: "README" },
			],
		})),
		FileCard(h, { file: { id: "card", name: "invoice_2026_12_01_northwind_industries_holdings_final_signed_countersigned.pdf", size: 98_304, detail: "1 page", href: "#card" } }),
		h.div.attrs(sx(styles.panel)).children(FileList(h, { label: "Files", files: [] })),
	)

export const example = { title: "Worst case" }
