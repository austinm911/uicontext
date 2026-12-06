import * as stylex from "@stylexjs/stylex"
import { color } from "./tokens.stylex.ts"

/**
 * The Gallery's card colors. Set them with `stylex.createTheme(galleryVars, { … })` on an element around the gallery.
 * @styling
 */
export const galleryVars = stylex.defineVars({
	/** a card's background */
	cardBackground: color.overlay,
	/** the box behind a cover, and behind a card's initial when it has none */
	coverBackground: color.raised,
})
