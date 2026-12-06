import { itemGuides } from "../components.ts"
import type { KeyRow } from "./keys.ts"

// One record per piece, `pieces/<slug>.ts`: what its docs page says about using it beyond the
// examples. The page and its Markdown twin render from it, and test/pieces.test.ts fails when a
// piece has no record or is missing a part it needs.
//
// Two more parts come from the piece's source, so they can't drift from it, and show in its API
// reference: its styling surface (the `style` option and the var groups tagged `@styling`) and what
// agents may do (its `Agent.contract`).

export type { KeyRow }

export interface Piece {
	/**
	 * The keys it answers beyond the browser's own, written from its key handlers;
	 * test/keyboard.test.ts checks each against them. Empty when it handles no keys itself.
	 */
	readonly keyboard: ReadonlyArray<KeyRow>
	/** What keyboard, screen reader and agent users meet, in plain sentences. */
	readonly accessibility: ReadonlyArray<string>
	/**
	 * `worst-case.ts`: its examples folder has the demo fed the worst realistic data (long, missing,
	 * right-to-left, thousands), behind the demo's data switch. Otherwise, why there's no data to strain.
	 */
	readonly worstCase: "worst-case.ts" | { readonly none: string }
}

/** Pages about the kit as a whole (setup, the locale, testing) and items whose docs are a guide (the
 * language dictionaries), not a piece put on a screen: no record. */
export const kitPages: ReadonlySet<string> = new Set(["app-setup", "app-bootstrap", "locale", "theme-spec", ...Object.keys(itemGuides)])
