import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Meter, MeterBreakdown } from "../../../../src/Meter.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longUrl } from "../_shared/worst-case.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 22rem)" } })

// a long label and long value words, over the max, empty, a battery nearly out, Arabic, six parts with long names and one of 0
export const MeterWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		Meter(h, {
			key: "long",
			label: "Shared drive for Northwind Industries Holdings, all regions",
			value: 9_876.5,
			max: 10_000,
			valueText: "9,876.5 of 10,000 TB",
			advice: `Archive old exports, or clean up ${longUrl}.`,
		}),
		Meter(h, { key: "over", label: "Seats", value: 1284, max: 1000, valueText: "1,284 of 1,000 seats" }),
		Meter(h, { key: "empty", label: "Memory", value: 0, max: 16, valueText: "0 of 16 GB" }),
		Meter(h, { key: "battery", label: "Battery", value: 3, low: true, advice: "Plug in the scanner at the front desk before the next shift." }),
		Meter(h, { key: "rtl", label: "مساحة التخزين", value: 41.2, max: 50, valueText: "٤١٫٢ من ٥٠ غيغابايت" }),
		MeterBreakdown(h, {
			key: "parts",
			label: "Storage",
			max: 50,
			unit: "GB",
			parts: [
				{ label: "Screen recordings from customer calls", value: 22.4 },
				{ label: "Benachrichtigungseinstellungen", value: 11.85 },
				{ label: "Photos", value: 8 },
				{ label: "文件", value: 4.3 },
				{ label: "مستندات", value: 2 },
				{ label: "Other", value: 0 },
			],
		}),
	)

export const example = { title: "Worst case" }
