import * as stylex from "@stylexjs/stylex"

// The chat app's display type: a serif for its greeting and its project titles, so the first thing
// people read is calm and set apart from the interface around it. The system's own serif, with
// common ones after it; swap it for your brand's.

export const chatType = stylex.create({
	serif: { fontFamily: 'ui-serif, "New York", "Iowan Old Style", "Source Serif 4", Georgia, serif' },
})
