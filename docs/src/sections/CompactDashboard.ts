import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Chip, DataTable, Description, DescriptionList } from "../../../src/compact-dashboard/collection.ts"
import { Button, Field, Select } from "../../../src/compact-dashboard/controls.ts"
import { sx } from "../../../src/compact-dashboard/sx.ts"
import { color, font, space } from "../../../src/compact-dashboard/tokens.stylex.ts"
import { Section } from "../Section.ts"

const Status = Schema.Literals(["All", "Running", "Idle"])
const Message = UiSchema.TaggedEnum({
	ChangedStatus: { status: Status },
	ClickedReset: {},
})

const styles = stylex.create({
	dashboard: {
		display: "grid",
		gap: space.page,
		padding: space.page,
		minWidth: 0,
		backgroundColor: color.background,
		color: color.foreground,
		fontFamily: font.sans,
	},
	tools: { display: "flex", flexWrap: "wrap", gap: space.md, alignItems: "end" },
	filter: { width: "10rem" },
})

const runs = [
	{ id: "run_001", title: "Daily digest", status: "Running" },
	{ id: "run_002", title: "Document index", status: "Idle" },
] as const

export const CompactDashboardSection = Html.component({
	name: "CompactDashboardSection",
	model: Schema.Struct({ status: Status }),
	message: Message,
}).make({
	init: () => ({ status: "All" }),
	update: {
		ChangedStatus: ($, { status }) => $.evolve({ status }),
		ClickedReset: ($) => $.evolve({ status: "All" }),
	},
	view: (h, { status }) => Section(h, {
		title: "Compact dashboard",
		children: [h.div.attrs(sx(styles.dashboard)).children(
			h.div.attrs(sx(styles.tools)).children(
				Field(h, { id: "compact-dashboard-filter", label: "Status", style: styles.filter }, (attrs) => [
					Select(h).attrs(attrs).value(status).on("change", ({ value }) =>
						Schema.is(Status)(value) ? Message.ChangedStatus({ status: value }) : undefined,
					).children(Status.literals.map((option) => h.option.key(option).attr("value", option).children(option))),
				]),
				Button(h, { variant: "outline" }).on("click", Message.ClickedReset()).children("Reset"),
			),
			DescriptionList(h, [
				...Description(h, "Environment", ["Production"]),
				...Description(h, "Schedule", ["Daily at 09:00 UTC"]),
			]),
			DataTable(h, {
				rows: runs.filter((run) => status === "All" || run.status === status),
				rowKey: ({ id }) => id,
				columns: [
					{ key: "title", heading: "Workflow", cell: ({ title }) => title },
					{ key: "status", heading: "Status", cell: (run) =>
						Chip(h, run.status, run.status === "Running" ? "green" : "gray"),
					},
				],
				empty: "No matching runs.",
			}),
		)],
	}),
})
