import type { Html } from "effect/ui/html"
import { PivotTable, type PivotRecord } from "../../../../src/PivotTable.ts"

export const Revenue = <M>(h: Html.H<M>, deals: ReadonlyArray<PivotRecord>) =>
	PivotTable(h, {
		props: {
			label: "Revenue",
			records: deals,
			fields: [
				{ key: "region", label: "Region" },
				{ key: "quarter", label: "Quarter" },
				{ key: "amount", label: "Amount", measure: true, format: "currency" },
			],
			rows: "region",
			columns: "quarter",
			value: "amount",
		},
	})
