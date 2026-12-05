import type { Html } from "effect/ui/html"
import { type Shift, type ShiftPerson, ShiftPlanner } from "../../../../src/ShiftPlanner.ts"

export const Rota = <M>(h: Html.H<M>, days: ReadonlyArray<string>, people: ReadonlyArray<ShiftPerson>, shifts: ReadonlyArray<Shift>, onChange: (shifts: ReadonlyArray<Shift>) => M) =>
	ShiftPlanner(h, {
		props: { label: "This week", days, people, value: shifts },
		onEmit: { RequestedChange: ({ value }) => onChange(value) },
	})
