import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["tab", "shift+tab"], does: "Move between its controls; focus stays inside", native: true },
		{ keys: ["escape"], does: "Ask to close it; the app decides" },
	],
	accessibility: [
		"A modal `<dialog>` in the top layer: focus moves inside and stays there, and the page behind takes no presses and is hidden from screen readers.",
		"Escape and a click on the dimmed page call `onOpenChange(false)`; your Model decides whether it closes. An alert dialog closes only on Escape or its buttons.",
		"Menus opened from inside it and toasts posted while it's open show above it and stay usable.",
		"Its `title` names it and its `description` describes it; the ids that link them are generated. `hideTitle` keeps the name for screen readers only.",
		"With `onSubmit`, the body and footer are one form: Enter in a field, the submit button or Cmd/Ctrl+Enter sends it.",
	],
	worstCase: "worst-case.ts",
}
