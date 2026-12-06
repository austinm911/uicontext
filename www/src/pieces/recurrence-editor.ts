import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A `section` named by its label. The rule in a sentence sits in `role=\"status\"`, so each change is read out.",
		"Weekdays are toggle buttons with `aria-pressed` and the day’s full name; the monthly choice and the end are radio groups; every number, time and select is named. The next runs are an ordered list.",
		"A cron line it can’t read marks the box `aria-invalid` and says why in the note linked by `aria-describedby`.",
	],
	worstCase: "worst-case.ts",
}
