import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { FileList } from "../../../../src/FileList.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "A task's files",
	description: "Newest first, each with its kind, its size and the step that made or fetched it. Long names are cut in the middle so the version and extension stay.",
	order: 1,
}

const styles = stylex.create({ panel: { width: "min(100%, 26rem)", padding: space.sm, borderRadius: corner.card, borderWidth: 1, borderStyle: "solid", borderColor: color.line } })

export const TaskFiles = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.panel)).children(FileList(h, {
		label: "Files",
		locale: "en-US",
		files: [
			{ id: "csv", name: "operating-november.csv", size: 12_800, source: "Downloaded from the bank", href: "#csv" },
			{ id: "remit", name: "remittance-4410.pdf", size: 98_304, source: "From Priya Anand's email", href: "#remit" },
			{ id: "deck", name: "Q3 Board Deck — FINAL (revised) v12 [approved by legal].pdf", size: 8_400_000, detail: "31 pages", source: "Made from the ledger", href: "#deck" },
			{ id: "photo", name: "IMG_20250914_183022_HDR_portrait_edited_edited.HEIC", size: 3_100_000, source: "From your phone" },
		],
	}))
