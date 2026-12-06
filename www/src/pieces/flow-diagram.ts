import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowdown", "arrowup"], does: "Move to the next or the previous step" },
		{ keys: ["home", "end"], does: "Go to the first or the last step" },
	],
	accessibility: [
		"Each step is a button that says its number, kind and title, and whether its setup is open (`aria-pressed`).",
		"A step moves from its handle without a pointer: press the handle to pick it up, the arrow keys move it, the handle again drops it and Escape cancels. Each move is announced.",
		"Removing a step asks first, and every add button names the step it adds after.",
		"The up and down arrows move between steps, and each step's menu duplicates, turns off, moves or deletes it without a pointer.",
		"The bar above the board announces how many steps need setup, and its button opens the next one.",
	],
	worstCase: "worst-case.ts",
}
