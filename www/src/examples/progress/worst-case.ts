import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Progress, ProgressCircle } from "../../../../src/Progress.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longFile } from "../_shared/worst-data.ts"

const styles = stylex.create({
	wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 22rem)" },
	rings: { display: "grid", gap: space.lg },
})

// a long file name and a long value, 0 and over the max, an unknown amount, Arabic, rings with long labels
export const ProgressWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		Progress(h, { key: "long", label: `Uploading ${longFile}`, value: 9_876_543_210, max: 10_000_000_000, valueText: "9,876,543,210 of 10,000,000,000 bytes" }),
		Progress(h, { key: "zero", label: "Syncing 10,000 contacts", value: 0, max: 10_000 }),
		Progress(h, { key: "over", label: "Storage", value: 132, max: 100, tone: "danger", valueText: "132 of 100 GB" }),
		Progress(h, { key: "unknown", label: "Reading Benachrichtigungseinstellungen-Export-2031.csv…", value: null }),
		Progress(h, { key: "rtl", label: "جارٍ رفع ١٢٨٤ ملفًا", value: 1, max: 1284, valueText: "١ من ١٢٨٤" }),
		h.div.attrs(sx(styles.rings)).children(
			ProgressCircle(h, { key: "ring-long", label: "Onboarding for Northwind Industries Holdings, all regions", value: 99.9, valueText: "Step 999 of 1,000" }),
			ProgressCircle(h, { key: "ring-zero", label: "Q", value: 0, size: "lg" }),
			ProgressCircle(h, { key: "ring-sm", label: "Indexing", value: null, size: "sm" }),
		),
	)

export const example = { title: "Worst case" }
