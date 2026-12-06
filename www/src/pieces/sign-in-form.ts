import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"A `<form>` named by its title, with real labelled inputs and `autocomplete` (`email`, `current-password` or `new-password`), so password managers fill it. The Show button sits outside the label, so the field is named “Password” alone, and it names the field it reveals with `aria-controls`.",
		"A refused sign-in is read as an alert. Once a link is sent, a “Check your email” region says where it went as a status.",
		"Agents get no contract here: they never type credentials.",
	],
	worstCase: "worst-case.ts",
}
