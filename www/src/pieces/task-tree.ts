import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A `nav` named by `label`, with a section per heading. Every assistant and task is a link, and the open one is `aria-current`.",
		"Each assistant’s tasks are a list named for it. A routine’s clock and an unread dot are also said in words.",
		"The star is a toggle button (`aria-pressed`) that names its assistant; it shows on hover or focus until it’s on.",
	],
	worstCase: "worst-case.ts",
}
