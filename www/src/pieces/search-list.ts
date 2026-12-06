import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["letters"], does: "Type; the list follows" },
		{ keys: ["arrowdown", "arrowup"], does: "Move through the list" },
		{ keys: ["home", "end"], does: "Move the cursor to the start or end of the filter text", native: true },
		{ keys: ["enter"], does: "Pick the highlighted item" },
	],
	accessibility: [
		"A filter box named by `label` over a list of the same name; focus stays in the box while the arrows highlight rows, and the picked row shows a check and is marked selected. A locked row is `aria-disabled` and can’t be picked.",
		"Once something is typed, a hidden live region says how many results are left; when none are, the list says so in words.",
		"Agents can type to filter, read the rows they can pick and pick one by value; a value that isn’t in the list or is locked is refused with the reason.",
	],
	worstCase: "worst-case.ts",
}
