import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { FileCard } from "../../../../src/kit/FileList.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "Attachment cards",
	description: "A file in a conversation: kind, name, what's in it and its size, and a download. Without a link there's nothing to press.",
	order: 2,
}

const styles = stylex.create({ column: { display: "flex", flexDirection: "column", gap: space.sm } })

export const Cards = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.column)).children(
		FileCard(h, { file: { id: "a", name: "Halcyon kickoff agenda.pdf", size: 1_240_000, detail: "12 pages", href: "#a" } }),
		FileCard(h, { file: { id: "b", name: "Invoices due Friday.csv", size: 4_200, href: "#b" } }),
		FileCard(h, { file: { id: "c", name: "2026-11-30.md", size: 4_700, detail: "Draft" } }),
	)
