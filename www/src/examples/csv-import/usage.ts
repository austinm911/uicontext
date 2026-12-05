import type { Html } from "effect/ui/html"
import { CsvImport } from "../../../../src/CsvImport.ts"

export const ImportProducts = <M>(h: Html.H<M>, onImport: (rows: ReadonlyArray<Record<string, string>>) => M) =>
	CsvImport(h, {
		props: {
			noun: "product",
			fields: [
				{ key: "sku", label: "SKU", required: true },
				{ key: "name", label: "Name", required: true },
				{ key: "price", label: "Price", kind: "number" },
			],
		},
		onEmit: { RequestedImport: ({ rows }) => onImport(rows) },
	})
