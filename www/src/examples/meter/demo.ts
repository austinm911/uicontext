import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Meter } from "../../../../src/Meter.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.xl, inlineSize: "min(100%, 26rem)" } })

// a server's resources on its detail page: plenty left, getting full, almost out
export const ServerResources = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		Meter(h, { key: "cpu", label: "CPU", value: 38 }),
		Meter(h, { key: "memory", label: "Memory", value: 13.1, max: 16, valueText: "13.1 of 16 GB", advice: "Restart the queue worker or move to a larger machine." }),
		Meter(h, { key: "disk", label: "Disk", value: 487, max: 500, valueText: "487 of 500 GB", advice: "Writes fail when it's full. Rotate the logs in /var/log." }),
	)

export const example = { title: "A server's resources" }
