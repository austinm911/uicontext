import * as stylex from "@stylexjs/stylex"

// The marketing sections' own scale, on top of the app tokens: display type that grows with the
// section's width (`cqi` resolves against the section, each of which is a container), the space
// between and inside sections, and the widths their layouts change at.

/** Container widths the sections change layout at. Every section root is an inline-size container. */
export const at = stylex.defineConsts({
	sm: "@container (min-width: 560px)",
	md: "@container (min-width: 768px)",
	lg: "@container (min-width: 1024px)",
})

export const type = stylex.defineVars({
	/** a hero's headline */
	display: "clamp(2.125rem, 1.35rem + 3.6cqi, 4rem)",
	/** a section's headline */
	title: "clamp(1.625rem, 1.2rem + 1.9cqi, 2.625rem)",
	/** a card's or a row's headline */
	heading: "clamp(1.0625rem, 1rem + 0.35cqi, 1.25rem)",
	/** the sentence under a headline */
	lede: "clamp(1rem, 0.95rem + 0.25cqi, 1.1875rem)",
	/** reading text in an article */
	prose: "clamp(1rem, 0.97rem + 0.15cqi, 1.0625rem)",
	/** headlines draw tighter than text */
	tight: "-0.025em",
})

export const rhythm = stylex.defineVars({
	/** above and below a section */
	section: "clamp(3.5rem, 2.4rem + 5cqi, 7rem)",
	/** between a section's header and its content */
	header: "clamp(2rem, 1.5rem + 2.4cqi, 3.5rem)",
	/** the gutter at the section's sides */
	gutter: "clamp(1.25rem, 0.6rem + 3cqi, 2.5rem)",
	/** the widest a section's content runs */
	page: "1200px",
})
