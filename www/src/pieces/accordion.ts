import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["tab", "shift+tab"], does: "Move between section headings", native: true },
		{ keys: ["enter", "space"], does: "Open or close the focused section" },
	],
	accessibility: [
		"Each title is a button inside a heading (level 3 by default, `headingLevel` to fit the page), with `aria-expanded`; an open panel is a `region` named by its title. Tab moves between the headings.",
		"A closed panel stays in the page, hidden until found, so the browser’s find in page reaches its text and opens it. Disclosure is the same button and panel, alone.",
	],
	worstCase: "worst-case.ts",
}
