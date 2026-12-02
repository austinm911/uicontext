import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Terminal } from "../../../../src/kit/Shell.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "Before anything runs",
	description: "While the session starts the terminal shows a placeholder; with nothing run yet it says so and what comes next.",
	order: 2,
}

const styles = stylex.create({
	grid: { display: "grid", gap: space.lg, gridTemplateColumns: "repeat(auto-fit, minmax(16rem, 1fr))", inlineSize: "100%" },
	pane: { display: "grid", gap: space.xs, blockSize: 200, alignContent: "start" },
	label: { margin: 0, fontSize: font.xs, color: color.faint },
})

export const TerminalStates = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.grid)).children(
		h.div.attrs(sx(styles.pane)).children(
			h.p.attrs(sx(styles.label)).children("Starting"),
			Terminal(h, { label: "Terminal", entries: [], status: "loading" }),
		),
		h.div.attrs(sx(styles.pane)).children(
			h.p.attrs(sx(styles.label)).children("Nothing run yet"),
			Terminal(h, {
				label: "Terminal",
				entries: [],
				empty: { title: "Nothing has run yet", hint: "Commands the agent runs show here with their output." },
			}),
		),
	)
