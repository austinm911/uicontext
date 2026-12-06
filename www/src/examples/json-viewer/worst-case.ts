import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { JsonViewer } from "../../../../src/JsonViewer.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longTitle, longUrl } from "../_shared/worst-data.ts"

// A token and a URL with nowhere to break, keys in German, Arabic and Chinese, the largest safe
// integer and a tiny fraction, empty containers, nesting ten deep and a list of 10,000 rows. A lone value
// draws as one line.

const styles = stylex.create({ wrap: { display: "grid", gap: space.lg, inlineSize: "min(100%, 40rem)" } })

type Json = null | boolean | number | string | ReadonlyArray<Json> | { readonly [key: string]: Json }

const nested = (depth: number): Json => (depth === 0 ? "bottom" : { [`level_${depth}`]: nested(depth - 1) })

const value: Json = {
	id: "evt_9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e",
	title: longTitle,
	callback: longUrl,
	billing_email: longEmail,
	[germanLabel]: { email: true, push: false },
	"الاسم_القانوني": "شركة نورثويند للصناعات القابضة",
	"公司名称": "王秀英 🧾",
	x: 1,
	amount_due: 128_490_311_742,
	ratio: 0.000000001284,
	ledger_id: 9_007_199_254_740_991,
	refunded: null,
	tags: [],
	metadata: {},
	deep: nested(10),
	rows: Array.from({ length: 10_000 }, (_, i) => ({ id: i + 1, sku: `SKU-${String(i + 1).padStart(5, "0")}`, qty: (i * 7) % 13 })),
}

export const JsonViewerWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		JsonViewer(h, { key: "worst", props: { label: "Invoice payload", value, depth: 1, searchable: true } }),
		JsonViewer(h, { key: "lone", props: { label: "Signature", value: longUrl } }),
	)

export const example = { title: "Worst case" }
