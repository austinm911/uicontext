import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowleft", "arrowright", "arrowup", "arrowdown"], does: "Move a new note’s pin" },
		{ keys: ["enter"], does: "Place the pin and write the note" },
		{ keys: ["mod+enter"], does: "Save the note" },
		{ keys: ["escape"], does: "Cancel the note" },
	],
	accessibility: [
		"The picture is a group named by `label` with your `alt` on its `img`; each pin is a toggle button (`aria-pressed`) read as its number, author and text, and says “resolved” when it is.",
		"“Add a note” drops a pin in the middle and focuses it; Enter places it and moves focus to the note’s text box. The notes beside the picture sit in a section named for it, and its heading is a status line, so the open count is announced as it changes.",
	],
	worstCase: "worst-case.ts",
}
