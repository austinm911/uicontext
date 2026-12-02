import type { Html } from "@effect/ui/html"
import { Chip, DataTable } from "../../../../src/compact-dashboard/collection.ts"

const runs = [{ id: "run_001", title: "Daily digest", status: "Running" }]

export const RunsTable = <M>(h: Html.H<M>) =>
	DataTable(h, {
		label: "Recent runs",
		rows: runs,
		rowKey: (run) => run.id,
		columns: [
			{ key: "title", heading: "Workflow", cell: (run) => run.title },
			{ key: "status", heading: "Status", cell: (run) => Chip(h, run.status, "green", true) },
		],
		empty: "No runs yet.",
	})
