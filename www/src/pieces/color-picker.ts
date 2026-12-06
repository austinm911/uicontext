import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [
		{ keys: ["arrowright", "arrowleft"], does: "In the color area, more or less saturated; on a slider, move it" },
		{ keys: ["arrowup", "arrowdown"], does: "In the color area, lighter or darker; on a slider, move it" },
		{ keys: ["shift+arrowright", "shift+arrowup"], does: "Take a bigger step" },
		{ keys: ["enter"], does: "In a field, apply the value" },
	],
	accessibility: [
		"A group named “Color”. The square, hue and opacity are `slider`s: the square reads its saturation and brightness as text, opacity as a percentage.",
		"Each field is named and the format is a native select. Document colors and tokens are toggle buttons (`aria-pressed`) named by their name; the eyedropper is a toggle button too, disabled where the browser has none.",
	],
	worstCase: "worst-case.ts",
}
