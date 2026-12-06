import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A `figure` named by its label. Each bar is a button showing its name and value, in reading order: stage by stage, then top to bottom.",
		"Focusing or pointing at a bar fills a polite live line with its total, the share that stops there and where the rest goes; the bar points to that line with `aria-describedby`.",
		"Show as table (`aria-expanded`) lists every flow with its amount and share.",
	],
	worstCase: "worst-case.ts",
}
