import { overlayClose } from "./keys.ts"
import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["alt+arrowdown"], does: "In the field, open the calendar" },
		{ keys: ["arrowleft", "arrowright"], does: "Move a day" },
		{ keys: ["arrowup", "arrowdown"], does: "Move a week" },
		{ keys: ["pageup", "pagedown"], does: "Move a month" },
		{ keys: ["shift+pageup", "shift+pagedown"], does: "Move a year" },
		{ keys: ["home", "end"], does: "Go to the start or the end of the week" },
		{ keys: ["enter"], does: "Pick the focused day" },
		overlayClose,
	],
	accessibility: [
		"The field is a DateField. Beside it, a button named “Choose <label>” with `aria-haspopup=\"dialog\"` and `aria-expanded` opens the calendar, a `dialog` named by the label, and focus moves to its grid of days.",
		"The box for typed words says, in a polite live region, which day it reads or that it isn’t a date yet. The month and year menus and the previous and next buttons are named.",
		"Agents can read the date, today and the limits, and set it as a person types it (“next fri”); a day outside the limits is refused with the reason.",
	],
	worstCase: "worst-case.ts",
}
