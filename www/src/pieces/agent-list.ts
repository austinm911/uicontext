import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A list named by `label`. Each row is a link, or a button when the list isn’t routed, that reads the agent’s name, role, time and status; the open one is `aria-current`.",
		"Unread is said in words as well as the dot. The face is decorative and the current activity is only a hover title, so put anything people must know in the preview.",
		"A group is a list named by its heading. Pinned agents are links in a list named Pinned.",
	],
	worstCase: "worst-case.ts",
}
