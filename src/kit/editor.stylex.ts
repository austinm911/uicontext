import * as stylex from "@stylexjs/stylex"

// K-EDITOR's component tokens: the knobs a document needs that the semantic set doesn't have
// (reading sizes larger than the app's UI type, and the indent step). A theme overrides them with
// stylex.createTheme(editor, {...}) like any other group.

export const editor = stylex.defineVars({
	/** body text of a document */
	body: "16px",
	/** body text of a compact editor (a comment, a description in a dense app) */
	bodyCompact: "14px",
	lineHeight: "1.5",
	h1: "1.875em",
	h2: "1.5em",
	h3: "1.25em",
	/** one nesting level */
	indent: "1.625em",
	/** the space between blocks */
	gap: "2px",
	/** the width of a list marker or check box */
	marker: "1.625em",
})
