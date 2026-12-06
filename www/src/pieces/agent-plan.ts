import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"The plan is an ordered list, and each step is a native disclosure: Enter or Space on its title shows its input and result.",
		"Each step's status is said in words beside its title, never by color alone.",
		"A checklist is a live list, so screen readers hear the plan change as the agent works through it.",
	],
	worstCase: "worst-case.ts",
}
