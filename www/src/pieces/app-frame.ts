import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"The page sits in a `main` landmark named by `mainLabel`, and the sidebar is a `nav` named for the app.",
		"The link for `current` is `aria-current=\"page\"`. PageBar's breadcrumbs are a `nav` named Breadcrumb, and the separators are hidden from screen readers.",
		"On a phone the sidebar is a drawer that closes with Escape or a press outside; ⌘. toggles the side panel.",
	],
	worstCase: "worst-case.ts",
}
