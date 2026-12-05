import type { Html } from "effect/ui/html"
import { LineItems, type LineItem } from "../../../../src/LineItems.ts"

export const InvoiceLines = <M>(h: Html.H<M>, lines: ReadonlyArray<LineItem>, onChange: (lines: ReadonlyArray<LineItem>, total: number) => M) =>
	LineItems(h, {
		props: { label: "Invoice lines", value: lines, currency: "EUR", taxRates: [0, 0.07, 0.19] },
		onEmit: { RequestedChange: ({ value, total }) => onChange(value, total) },
	})
