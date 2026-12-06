import { gridKeymap } from "../../../src/RecordKeys.ts"
import { records, shortcutRow } from "./keys.ts"
import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowup", "arrowdown", "arrowleft", "arrowright"], does: "Move between cells, the header row included" },
		{ keys: ["alt+arrowleft", "alt+arrowright"], does: "On a header, narrow or widen the column" },
		...gridKeymap,
		...records,
		shortcutRow,
	],
	accessibility: [
		"A grid: arrow keys move between cells and headers, Enter or F2 edits, typing starts an edit, Escape cancels, Tab saves and moves on.",
		"Mod+C copies the selected cells, and pasting tab-separated text fills a block.",
		"Shift+F10 on a header opens its column actions; Alt+Left and Alt+Right resize a column.",
		"A refused edit puts the old value back and says why.",
		"A cell that can't be edited is read-only, and says why as its description and in a tip under it while it has focus, by keyboard or touch.",
	],
	worstCase: "worst-case.ts",
}
