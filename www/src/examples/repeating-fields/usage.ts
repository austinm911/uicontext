import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { RepeatingFields } from "../../../../src/forms/RepeatingFields.ts"

// Each row has an `id`, so its errors and focus follow it when it moves. The rows live in the form:
// `addRow`, `removeRow` and `moveRow` from Form.ts change them.
export const Links = <M, C extends View.Children<M>>(
	h: Html.H<M>,
	rows: ReadonlyArray<{ readonly id: string; readonly url: string }>,
	field: (row: { readonly id: string; readonly url: string }, index: number) => C,
	on: { readonly add: M; readonly remove: (id: string) => M; readonly move: (id: string, to: number) => M },
) =>
	RepeatingFields(h, {
		id: "links",
		legend: "Links",
		noun: "link",
		rows,
		max: 5,
		columns: "minmax(0, 1fr)",
		row: field,
		onAdd: on.add,
		onRemove: on.remove,
		onMove: on.move,
	})
