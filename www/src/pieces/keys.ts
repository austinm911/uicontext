import { collectionKeymap } from "../../../src/RecordKeys.ts"

// Key rows several pieces share. Keys are written as Kbd reads them: "mod+k", "shift+tab",
// "arrowleft"; "letters" and "digits" stand for typing. Left and Right follow the reading direction,
// so in right-to-left text they trade places.

export interface KeyRow {
	/** each a key or a combination; any of them does it */
	readonly keys: ReadonlyArray<string>
	readonly does: string
	/** the browser does it for the native element the component renders */
	readonly native?: true
}

// The record views take their keys from the keymaps they show people (RecordKeys.ts), so the page
// and the in-app legend can't disagree.
const sample = [{ key: "s", field: "status", label: "Status" }]
export const records = collectionKeymap(sample).filter((row) => !row.does.startsWith("Change Status"))
export const shortcutRow: KeyRow = { keys: ["s", "p", "a"], does: "Open the picker for a field the app gives a shortcut, on the focused or selected records" }
export const recordView = (own: ReadonlyArray<KeyRow>): ReadonlyArray<KeyRow> => [...own, ...records, shortcutRow]

// the charts move a highlight through their points, which the plot reads out
export const chartEnds: ReadonlyArray<KeyRow> = [
	{ keys: ["home", "end"], does: "Go to the first or the last" },
	{ keys: ["pagedown", "pageup"], does: "Go a tenth of the way on or back" },
]
export const chartKeys: ReadonlyArray<KeyRow> = [
	{ keys: ["arrowright", "arrowleft"], does: "Move to the next or the previous point" },
	{ keys: ["arrowdown", "arrowup"], does: "On sideways bars, move to the next or the previous bar" },
	...chartEnds,
	{ keys: ["enter", "space"], does: "Select the point" },
	{ keys: ["escape"], does: "Clear the highlight" },
]

export const overlayClose: KeyRow = { keys: ["escape"], does: "Close it, and put focus back on what opened it" }
