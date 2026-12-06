import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["enter"], does: "Send" },
		{ keys: ["shift+enter"], does: "Start a new line" },
		{ keys: ["@"], does: "Mention someone; the arrows and Enter pick" },
		{ keys: ["escape"], does: "In an empty field, stop the agent’s reply" },
	],
	accessibility: [
		"Enter sends and Shift+Enter adds a line. The send button says why it's disabled when you can't send.",
		"A refused message keeps its draft, so the person can fix it and send again.",
	],
	worstCase: "worst-case.ts",
}
