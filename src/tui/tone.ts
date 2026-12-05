import { RGBA } from "@opentui/core"

// The terminal's own palette, by index, so the person's theme picks the actual colors and light and
// dark terminals both read. The browser's tokens have no meaning here.
export const tone = {
	fg: RGBA.defaultForeground(),
	/** the terminal's own background, to cover what a box drawn on top would show through */
	background: RGBA.defaultBackground(),
	/** secondary text: hints, counts, group labels */
	muted: RGBA.fromIndex(8),
	/** the highlighted row's background */
	selected: RGBA.fromIndex(8),
	/** text on the highlighted row */
	selectedFg: RGBA.fromIndex(15),
	accent: RGBA.fromIndex(4),
	danger: RGBA.fromIndex(1),
	success: RGBA.fromIndex(2),
	warning: RGBA.fromIndex(3),
	line: RGBA.fromIndex(8),
}

/** Key hints, as a terminal app shows them along the bottom: "↑↓ move  ↵ run". */
export const hints = (pairs: ReadonlyArray<readonly [string, string]>) => pairs.map(([key, what]) => `${key} ${what}`).join("   ")

/**
 * The lines of a list that fit in `height`, keeping `focus` in view: centred while it can be, and
 * pinned to the top or the bottom at the ends. A terminal has no scrolling of its own to lean on.
 */
export const windowAround = (count: number, focus: number, height: number) => {
	if (count <= height) return { start: 0, end: count }
	const start = Math.max(0, Math.min(count - height, focus - Math.floor(height / 2)))
	return { start, end: start + height }
}
