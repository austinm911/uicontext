import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../Sx.ts"
import { color, font, motion, radius, space } from "../tokens.stylex.ts"

// Prompt Suggestions: what an empty chat offers to start with. A few cards, each a short title and
// the rest of the prompt, that send (or fill in) the prompt when pressed. Two columns where there's
// room, one on a phone. Keep them to four, and make them about what this app does best.
//
//   PromptSuggestions(h, { suggestions, onPick: (s) => Msg.PickedSuggestion({ prompt: s.prompt }) })

export interface PromptSuggestion {
	readonly id: string
	/** the bold first words: "Plan a launch" */
	readonly title: string
	/** the rest, muted: "for a mobile app in six weeks" */
	readonly detail?: string
	/** what gets sent; the title and detail when left out */
	readonly prompt?: string
}

const styles = stylex.create({
	grid: {
		containerType: "inline-size",
		display: "grid",
		gridTemplateColumns: { default: "repeat(2, minmax(0, 1fr))", "@container (max-width: 480px)": "minmax(0, 1fr)" },
		gap: space.md,
		width: "100%",
		margin: 0,
		padding: 0,
		listStyle: "none",
	},
	// on a phone only the first two show: the keyboard needs the room
	extra: { display: { default: "block", "@media (max-width: 480px)": "none" } },
	card: {
		boxSizing: "border-box",
		display: "flex",
		flexDirection: "column",
		gap: 2,
		width: "100%",
		minHeight: { default: 64, "@media (pointer: coarse)": 56 },
		paddingBlock: space.md,
		paddingInline: space.lg,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: radius.lg,
		backgroundColor: { default: color.panel, ":hover": color.hover },
		color: color.fg,
		fontFamily: "inherit",
		textAlign: "start",
		cursor: "pointer",
		transform: { default: "none", ":active": `scale(${motion.press})` },
		transitionProperty: "background-color, transform",
		transitionDuration: motion.fast,
		transitionTimingFunction: motion.ease,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: 2,
	},
	title: { fontSize: font.sm, fontWeight: 600, overflowWrap: "anywhere" },
	detail: { color: color.muted, fontSize: font.sm, lineHeight: 1.45, overflowWrap: "anywhere" },
})

/** The prompt a suggestion sends: its own, or its title and detail as one sentence. */
export const promptOf = (suggestion: PromptSuggestion) =>
	suggestion.prompt ?? (suggestion.detail === undefined ? suggestion.title : `${suggestion.title} ${suggestion.detail}`)

export const PromptSuggestions = <M>(
	h: Html.H<M>,
	options: {
		readonly suggestions: ReadonlyArray<PromptSuggestion>
		readonly onPick: (suggestion: PromptSuggestion) => M
		/** the list's accessible name: "Suggestions" by default */
		readonly label?: string
	},
) =>
	h.ul.attrs({ "aria-label": options.label ?? "Suggestions", ...sx(styles.grid) }).children(
		...options.suggestions.map((suggestion, index) =>
			h.li.key(suggestion.id).attrs(sx(index >= 2 && styles.extra)).children(
				h.button.attrs({ type: "button", ...sx(styles.card) }).on("click", options.onPick(suggestion)).children(
					h.span.attrs(sx(styles.title)).children(suggestion.title),
					suggestion.detail !== undefined && h.span.attrs(sx(styles.detail)).children(suggestion.detail),
				),
			)
		),
	)
