import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type SavedView, viewOf } from "../../../../src/domain/Record.ts"
import { ViewToolbar } from "../../../../src/Filter.ts"
import { sx } from "../../../../src/Sx.ts"
import { issueFields } from "../_shared/issues.ts"
import { germanLabel, longTitle, worstPeople } from "../_shared/worst-case.ts"

// a dozen saved views with long, one-letter, German, Chinese, Arabic and emoji names; five
// conditions with many values and a far-off date; an unsaved view; 1,284 of 10,000 records
const fields = issueFields.map((f) => (f.key === "assignee" ? { ...f, options: worstPeople } : f))

const names = [longTitle, "x", germanLabel, "王秀英的待办", "طلبات العملاء المفتوحة", "🔥 On fire", "Q3", "Everything assigned to Christopher Alexander Montgomery III", "A", "Bugs", "Design review", "Archive 2019–2026"]

const views: ReadonlyArray<SavedView> = names.map((label, i) => ({
	id: `v${i}`,
	label,
	shared: i % 2 === 0,
	view: viewOf({ groupBy: "status" }, i % 3 === 0 ? "board" : "list"),
}))

const view = viewOf(
	{
		filter: {
			match: "all",
			conditions: [
				{ key: "assignee", op: "is", value: ["christopher", "aleksandra", "ngoc-han", "fox", "relay"] },
				{ key: "labels", op: "hasAll", value: ["bug", "feature", "design"] },
				{ key: "estimate", op: "gt", value: 1284 },
				{ key: "due", op: "before", value: "2099-12-31" },
				{ key: "customer", op: "isNotEmpty", value: null },
			],
		},
		sort: [{ key: "priority", direction: "asc" }, { key: "due", direction: "desc" }, { key: "estimate", direction: "desc" }],
		groupBy: "assignee",
		hidden: ["customer", "impact", "estimate"],
	},
	"list",
)

const styles = stylex.create({ frame: { inlineSize: "100%" } })

export const ViewToolbarWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		ViewToolbar(h, {
			props: {
				label: "Issues",
				fields,
				view,
				views,
				active: null,
				layouts: ["list", "board", "table", "calendar", "gallery", "timeline"],
				count: { shown: 1284, total: 10000 },
				can: ["shareViews", "editFields"],
				locale: "en-US",
			},
		}),
	)

export const example = { title: "Worst case" }
