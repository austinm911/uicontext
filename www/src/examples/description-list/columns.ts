import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Badge } from "../../../../src/Badge.ts"
import { DescriptionList } from "../../../../src/DescriptionList.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 44rem)" } })

// a database's summary at the top of its page: the pairs flow into as many columns as fit
export const DatabaseSummary = <M>(h: Html.H<M>) =>
		h.div.attrs(sx(styles.wrap)).children(
			DescriptionList(h, {
				label: "Database",
				layout: "columns",
				items: [
					{ term: "Status", value: Badge(h, { tone: "success", dot: true }).children("Available") },
					{ term: "Region", value: "eu-central-1", hint: "Frankfurt" },
					{ term: "Engine", value: "Postgres 17.2" },
					{ term: "Size", value: "db.r6g.xlarge", hint: "4 vCPU · 32 GB" },
					{ term: "Storage", value: "412 GB of 1 TB" },
					{ term: "Backups", value: "Daily at 03:00 UTC", hint: "Kept 14 days" },
				],
			}),
		)

export const example = {
	title: "Columns",
	description: "`layout: \"columns\"` sets the pairs side by side and wraps them as the space narrows.",
	order: 1,
	uses: "badge",
}
