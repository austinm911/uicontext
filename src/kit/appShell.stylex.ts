import * as stylex from "@stylexjs/stylex"

// Component tokens for the app shell: the widths a person drags. The shell writes the dragged values
// on its frame through the CSSOM (a strict CSP allows that, unlike a style attribute); these are the
// widths before anyone drags, and what a server render shows.
export const shellVars = stylex.defineVars({
	sidebar: "244px",
	panel: "380px",
	/** the sidebar beside the page: "none" while it's collapsed */
	sidebarDisplay: "flex",
	/** the button that brings a collapsed sidebar back: "flex" while it's collapsed */
	toggleDisplay: "none",
})
