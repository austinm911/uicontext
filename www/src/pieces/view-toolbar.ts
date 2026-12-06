import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["enter", "escape"], does: "Renaming a view, keep the name or cancel" },
	],
	accessibility: [
		"The filter bar is a `search` landmark named for its records; saved views are a `nav` of links with the open one marked `aria-current`, and an unsaved view says so.",
		"Each filter chip is a button named for the whole condition (\"Status is Done: edit filter\") with a Remove button beside it; a rating value is a radio group.",
		"The count of matching records is a status, so it's announced as filters change. Sort, group and fields are menus.",
		"Agents add and remove conditions, switch and save views, and get the reason when a field doesn't exist or can't group.",
	],
	worstCase: "worst-case.ts",
}
