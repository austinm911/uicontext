import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Chip, DataTable, Description, DescriptionList, PageHeader } from "../../../../src/compact-dashboard/collection.ts"
import { Button, Field, Select } from "../../../../src/compact-dashboard/controls.ts"
import { sx } from "../../../../src/compact-dashboard/sx.ts"
import { color, font, space } from "../../../../src/compact-dashboard/tokens.stylex.ts"

const styles = stylex.create({
	dashboard: { display: "grid", gap: space.page, padding: space.page, minWidth: 0, backgroundColor: color.background, color: color.foreground, fontFamily: font.sans },
	tools: { display: "flex", flexWrap: "wrap", gap: space.md, alignItems: "end" },
	filter: { width: "10rem" },
})

const Status = Schema.Literals(["All", "Running", "Idle", "Failed"])
const Message = UiSchema.TaggedEnum({ ChangedStatus: { status: Status }, ClickedReset: {} })

const runs = [
	{ id: "run_01HZK4", title: "Daily digest", status: "Running", started: "09:00" },
	{ id: "run_01HZK3", title: "Document index", status: "Idle", started: "08:30" },
	{ id: "run_01HZK2", title: "Invoice sync", status: "Failed", started: "08:00" },
] as const

const tone = { Running: "green", Idle: "gray", Failed: "red" } as const

export const OpsDashboard = Html.component({
	name: "OpsDashboard",
	model: Schema.Struct({ status: Status }),
	message: Message,
}).make({
	init: () => ({ status: "All" }),
	update: {
		ChangedStatus: ($, { status }) => $.evolve({ status }),
		ClickedReset: ($) => $.evolve({ status: "All" }),
	},
	view: (h, { status }) =>
		h.div.attrs(sx(styles.dashboard)).children(
			PageHeader(h, { title: "Automations", id: "env_01HZK4M8Q2", description: "Workflows running in production." }),
			DescriptionList(h, [...Description(h, "Environment", ["Production"]), ...Description(h, "Schedule", ["Hourly, 09:00 to 18:00 UTC"])]),
			h.div.attrs(sx(styles.tools)).children(
				Field(h, { id: "ops-status", label: "Status", style: styles.filter }, (attrs) => [
					Select(h).attrs(attrs).value(status).on("change", ({ value }) =>
						Schema.is(Status)(value) ? Message.ChangedStatus({ status: value }) : undefined,
					).children(Status.literals.map((option) => h.option.key(option).attr("value", option).children(option))),
				]),
				Button(h, { variant: "outline" }).disabled(status === "All").on("click", Message.ClickedReset()).children("Reset"),
			),
			DataTable(h, {
				label: "Runs",
				rows: runs.filter((run) => status === "All" || run.status === status),
				rowKey: ({ id }) => id,
				columns: [
					{ key: "title", heading: "Workflow", cell: ({ title }) => title },
					{ key: "started", heading: "Started", cell: ({ started }) => started },
					{ key: "status", heading: "Status", cell: (run) => Chip(h, run.status, tone[run.status], run.status === "Running") },
				],
				empty: "No runs match this status.",
			}),
		),
})

export const example = { title: "Runs in production" }
