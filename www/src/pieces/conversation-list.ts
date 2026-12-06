import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["escape"], does: "In the search, clear it" },
		{ keys: ["enter", "escape"], does: "Renaming a chat, keep the name or cancel" },
	],
	accessibility: [
		"Each group is a named section of links, and the open chat has `aria-current=\"page\"`. A row’s ⋯ button is named for its chat and opens a menu; Rename moves focus into a named title field.",
		"The search sits in a `search` landmark, and a status says how many chats match, or that none do. Project carets are buttons with `aria-expanded`, and their counts are read as “3 chats”.",
		"Agents can search, read the latest 20 chats and rename, pin, unpin or share one by id; deleting needs a person to confirm.",
	],
	worstCase: "worst-case.ts",
}
