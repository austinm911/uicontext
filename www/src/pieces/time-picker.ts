import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"TimePicker is a `combobox` named by its label: type a time as people write it, or pick one from its list. The button that shows the list stays out of the Tab order.",
		"A time outside `min` and `max` marks the box `aria-invalid` and is said in a polite live region linked by `aria-describedby`. TimeField reads like DateField: a `group` of named `spinbutton` parts.",
		"Agents can read the time and its limits, and set it as a person types it (“930p”); a time outside the limits is refused with the reason.",
	],
	worstCase: "worst-case.ts",
}
