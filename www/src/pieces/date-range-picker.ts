import { overlayClose } from "./keys.ts"
import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowleft", "arrowright"], does: "Move a day" },
		{ keys: ["arrowup", "arrowdown"], does: "Move a week" },
		{ keys: ["pageup", "pagedown"], does: "Move a month" },
		{ keys: ["enter"], does: "Pick the start, then the end" },
		overlayClose,
	],
	accessibility: [
		"One button, named by the label and the range it shows, with `aria-haspopup=\"dialog\"` and `aria-expanded`. It opens a `dialog` named by the label, and focus moves to the calendar.",
		"Presets are buttons with `aria-pressed`; Start and End are DateFields; the range and its day count are read in a polite live region as they change. The app’s `error` shows in `role=\"status\"`.",
		"Agents can read the period, today and the presets, and apply a period by its first and last day; one that runs backwards or past the limits is refused with the reason.",
	],
	worstCase: "worst-case.ts",
}
