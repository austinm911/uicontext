import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowright", "arrowdown", "pagedown", "space"], does: "Go to the next page or slide" },
		{ keys: ["arrowleft", "arrowup", "pageup"], does: "Go to the previous one" },
		{ keys: ["home", "end"], does: "Go to the first or the last" },
	],
	accessibility: [
		"A section named for the file. The page itself is a focusable region (“slide viewer”) named with the title and the page number; the page count is a polite live region.",
		"Thumbnails are buttons read as “Slide 3, new”, the current one marked `aria-current`; every icon button is named, and a spreadsheet’s sheets are tabs.",
		"Agents can read which page shows, go to a page or sheet, zoom and download; closing and expanding stay with the person.",
	],
	worstCase: "worst-case.ts",
}
