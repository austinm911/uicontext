import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["/"], does: "Open the block menu to insert or turn a block" },
		{ keys: ["@"], does: "Mention a person, a page or a date" },
		{ keys: ["mod+b", "mod+i", "mod+u"], does: "Bold, italic or underline the selection" },
		{ keys: ["mod+k"], does: "Link the selection" },
		{ keys: ["mod+z", "mod+shift+z"], does: "Undo or redo" },
		{ keys: ["escape"], does: "Select the blocks the caret is in" },
		{ keys: ["arrowup", "arrowdown"], does: "With blocks selected, move the selection" },
		{ keys: ["shift+arrowup", "shift+arrowdown"], does: "With blocks selected, extend it" },
		{ keys: ["alt+shift+arrowup", "alt+shift+arrowdown"], does: "Move the selected blocks" },
		{ keys: ["mod+d"], does: "Duplicate the selected blocks" },
		{ keys: ["backspace"], does: "Delete the selected blocks" },
		{ keys: ["enter"], does: "Go back to editing the text" },
		{ keys: ["mod+/"], does: "Open the menu for the block" },
	],
	accessibility: [
		"The page is one `textbox` with `aria-multiline`; the `/` and `@` menus keep focus in the text and mark the active option with `aria-activedescendant`.",
		"Escape chooses the blocks the caret is in: Up and Down move, Shift extends, Alt+Shift+Up and Down move them, Mod+D duplicates, Backspace deletes and Enter goes back to the text.",
		"Mod+/ opens the block menu, and Escape then Tab reaches the add button and the handle, so every pointer action has a keyboard path.",
		"Each comment bubble names how many comments it holds and the text they're about.",
	],
	worstCase: "worst-case.ts",
}
