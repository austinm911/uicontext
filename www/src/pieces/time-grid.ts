import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowup", "arrowdown"], does: "Move the cursor a time step" },
		{ keys: ["shift+arrowup", "shift+arrowdown"], does: "Shorten or lengthen the cursor" },
		{ keys: ["arrowleft", "arrowright"], does: "Move a day; on an event, go to the one beside it" },
		{ keys: ["home", "end"], does: "Go to the start or the end of the day" },
		{ keys: ["pageup", "pagedown"], does: "Go back or forward a period" },
		{ keys: ["enter", "space"], does: "Create an event at the cursor, or open the focused one" },
		{ keys: ["alt+arrowup", "alt+arrowdown", "alt+arrowleft", "alt+arrowright"], does: "Move the event a step or a day" },
		{ keys: ["shift+arrowup", "shift+arrowdown"], does: "On an event, change its end" },
		{ keys: ["delete", "backspace"], does: "Delete the event" },
		{ keys: ["escape"], does: "Cancel a drag" },
	],
	accessibility: [
		"A `section` named by its label. The hours are one tab stop: a `button` named for the day and the slot’s times, and the arrow keys land on events in the way. Each event is a button that reads its title, times, day, place and whether it repeats, `aria-expanded` while its details are open.",
		"A polite live region says where a move or resize put the event, or why a locked event can’t change; a refused change is an alert with a Dismiss button.",
		"Agents can show another day or view, open an event by id, and make or move events over two ISO instants; a locked event refuses the move with its reason, and a read-only grid offers neither.",
	],
	worstCase: "worst-case.ts",
}
