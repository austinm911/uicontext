import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["mod+s"], does: "In the file editor, save" },
	],
	accessibility: [
		"The file tree is a `nav`: folders open and close as disclosures, and the open file is marked `aria-current`.",
		"The terminal is a focusable `log`, so new lines are announced and the keyboard can scroll it.",
		"The editor is a labelled text area; Mod+S saves. The pane switcher is a row of toggle buttons (`aria-pressed`).",
	],
	worstCase: "worst-case.ts",
}
