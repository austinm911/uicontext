import type { Html } from "effect/ui/html"
import { DescriptionList } from "../../../../src/DescriptionList.ts"

export const Invoice = <M>(h: Html.H<M>) =>
	DescriptionList(h, {
		items: [
			{ term: "Invoice", value: "INV-2026-0412", copy: "INV-2026-0412" },
			{ term: "Due", value: "4 January 2027" },
			{ term: "Amount", value: "€2,400.00" },
		],
	})
