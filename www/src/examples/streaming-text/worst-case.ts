import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Stream, type StreamOptions } from "../../../../src/Stream.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { christopher, longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({
	rows: { display: "grid", gap: space.xl, inlineSize: "min(100%, 36rem)" },
	row: { display: "grid", gap: space.xs },
	label: { margin: 0, fontSize: font.xs, color: color.faint },
})

// a link and a hash with nowhere to break, cut off mid-table; a wide table
const unbroken = `Deployed to ${longUrl} from commit 9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e.

| Region | Invoices | Overcharged | Refunded |
| --- | ---: | ---: | ---: |
| Europe, Middle East and Africa | 1,284 | €1,234,567.89 | €0.00 |
| Asia Pacific | 0 | €0.00 | €0.00 |
| North Am`

const cases: ReadonlyArray<{ readonly key: string; readonly label: string; readonly options: StreamOptions<never> }> = [
	{
		key: "unbroken",
		label: "Streaming, cut off mid-table",
		options: { status: "streaming", text: unbroken, reasoning: { seconds: 3_725, text: "Compare every invoice since the 5 PM deploy against the ledger, region by region." } },
	},
	{ key: "rtl", label: "Right to left", options: { status: "succeeded", text: "تم إصدار **١٬٢٨٤** فاتورة منذ يوم الثلاثاء، ودُفع ٢١٢ منها ببطاقة.\n\n已退款给 212 位客户。🎉" } },
	{
		key: "waiting",
		label: "Waiting a long time",
		options: { status: "waiting", text: "", waitingLabel: "Reading 10,000 files in northwind-industries-holdings/customer-billing-platform…" },
	},
	{ key: "stopped", label: "Stopped after one word", options: { status: "stopped", text: "Sure", stoppedBy: christopher } },
	{
		key: "failed",
		label: "Failed with a long reason",
		options: {
			status: "failed",
			text: "",
			failure: "The model returned an error after 600 seconds: context_length_exceeded (requested 1,048,576 tokens, limit 200,000). Nothing was changed.",
		},
	},
]

export const StreamingTextWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.rows)).children(
		cases.map(({ key, label, options }) =>
			h.div.key(key).attrs(sx(styles.row)).children(
				h.p.attrs(sx(styles.label)).children(label),
				Stream<M>(h, { key: `worst-${key}`, ...options }),
			)),
	)

export const example = { title: "Worst case" }
