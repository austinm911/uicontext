import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowright", "arrowleft"], does: "Move along the bar; in an open menu, open the next or the previous one" },
		{ keys: ["home", "end"], does: "Go to the first or the last menu" },
		{ keys: ["enter", "space", "arrowdown"], does: "Open the menu" },
		{ keys: ["arrowdown", "arrowup"], does: "Move between items" },
		{ keys: ["letters"], does: "Jump to the next item that starts with what’s typed" },
		{ keys: ["escape"], does: "Close the menu and put focus back on its name" },
	],
	accessibility: [
		"A `menubar` named by `label`, with each name a `menuitem` that opens its menu: the bar is one Tab stop, and the arrow keys move along it.",
		"Its menus are Menu’s rows: checkbox and radio items say whether they’re checked, and shortcuts are read through `aria-keyshortcuts`. Closing a menu puts focus back on its name.",
	],
	worstCase: "worst-case.ts",
}
