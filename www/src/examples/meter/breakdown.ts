import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { MeterBreakdown } from "../../../../src/Meter.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 30rem)" } })

// a drive's storage by kind of file
export const StorageBreakdown = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		MeterBreakdown(h, {
			label: "Storage",
			max: 200,
			unit: "GB",
			parts: [
				{ label: "Videos", value: 84.6 },
				{ label: "Photos", value: 41.3 },
				{ label: "Documents", value: 12.8 },
				{ label: "Other", value: 6.1 },
			],
		}),
	)

export const example = {
	title: "What uses it",
	description: "`MeterBreakdown` splits the bar by part, with a legend that names each and what's free.",
	order: 1,
}
