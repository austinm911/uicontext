import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { createAppTheme, themeAttrs } from "../../../../src/AppTheme.ts"
import { Button } from "../../../../src/Button.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"

// Accents a brand might really ask for, and what each one misses: a pale yellow that vanishes on
// white, a gray too close to both surfaces, text forced onto an accent it can't be read on, and one
// that passes, so the list can be empty.

const cases = [
	{ key: "yellow", label: "Pale yellow", theme: createAppTheme({ accent: { light: "#ffe14d", dark: "#ffe14d" } }) },
	{ key: "gray", label: "Mid gray", theme: createAppTheme({ accent: { light: "#8a8f98", dark: "#5c6066" } }) },
	{ key: "forced", label: "White text forced on lime", theme: createAppTheme({ accent: { light: "#9be15d", dark: "#9be15d" }, accentFg: "#ffffff" }) },
	{ key: "pass", label: "Deep blue", theme: createAppTheme({ accent: { light: "#0b4fa8", dark: "#7ab8ff" } }) },
]

const styles = stylex.create({
	grid: { display: "grid", gap: space.lg, gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 16rem), 1fr))" },
	card: {
		display: "grid",
		gap: space.md,
		alignContent: "start",
		padding: space.lg,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
		color: color.fg,
	},
	label: { margin: 0, fontSize: font.sm, fontWeight: 600 },
	link: { color: color.accent, fontSize: font.sm },
	issues: { margin: 0, paddingInlineStart: space.lg, display: "grid", gap: space.xs, fontSize: font.xs, color: color.muted, fontVariantNumeric: "tabular-nums" },
	pass: { margin: 0, fontSize: font.xs, color: color.muted },
})

export const ThemesWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.grid)).children(
		cases.map(({ key, label, theme }) =>
			h.section.key(key).attrs({ "aria-label": label, ...themeAttrs(theme, sx(styles.card)) }).children(
				h.p.attrs(sx(styles.label)).children(label),
				h.div.children(Button(h, { tone: "accent", emphasis: "solid", size: "sm" }).children("Publish")),
				h.a.attrs({ href: "#", ...sx(styles.link) }).children("A link in the accent"),
				theme.issues.length === 0
					? h.p.attrs(sx(styles.pass)).children("Passes WCAG AA in light and dark.")
					: h.ul.attrs(sx(styles.issues)).children(theme.issues.map((issue) => h.li.key(issue).children(issue))),
			)),
	)

export const example = { title: "Worst case", uses: "button" }
