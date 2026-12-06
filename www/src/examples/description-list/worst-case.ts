import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { DescriptionList } from "../../../../src/DescriptionList.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { christopher, germanLabel, longEmail, longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 36rem)" } })

// a name, an email and a key with nowhere to break, a huge total, a German label, Arabic, Japanese, a one-letter value
export const DescriptionListWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		DescriptionList(h, {
			label: "Order details",
			boxed: true,
			items: [
				{ term: "Order", value: "#10482-NW-2026-000000001284", copy: "10482-NW-2026-000000001284" },
				{ term: "Customer", value: christopher.name, hint: longEmail },
				{ term: "Total", value: "$1,284,000,000.00", hint: "Paid in 1,284 installments, the last on 1 March 2099" },
				{ term: germanLabel, value: "Alle aus" },
				{ term: "عنوان الشحن", value: "شارع الملك فهد، حي العليا، الرياض ١٢٢١١، المملكة العربية السعودية" },
				{ term: "Webhook", value: longUrl, copy: longUrl },
				{ term: "Tier", value: "x" },
			],
		}),
		DescriptionList(h, {
			label: "Server",
			layout: "columns",
			items: [
				{ term: "Region", value: "東京 (ap-northeast-1)" },
				{ term: "API key", value: "acme_live_9f8e7d6c5b4a39281f0e9d8c7b6a5f4e3d2c1b0a", copy: "acme_live_9f8e7d6c5b4a39281f0e9d8c7b6a5f4e3d2c1b0a" },
				{ term: "Uptime", value: "0 days" },
				{ term: "Requests", value: "10,000,000,000" },
			],
		}),
	)

export const example = { title: "Worst case" }
