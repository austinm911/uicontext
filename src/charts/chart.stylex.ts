import * as stylex from "@stylexjs/stylex"

// Chart colors. Eight categorical slots in a fixed order: each pair of neighbours stays apart for
// the common color-vision deficiencies, in light and in dark, against the panel surface. Dark is its
// own set of steps, not an inversion. A series keeps its slot when others are hidden, so its color
// follows it. Light slots 2–5 sit under 3:1 on white, which is why every chart has a table view and
// a legend: color never carries identity alone.
//
// Theme a brand by replacing the slots with `stylex.createTheme(chart, { … })`, and check the new
// order for color-vision separation before shipping it.

export const chart = stylex.defineVars({
	s1: "light-dark(#257de0, #338ced)",
	s2: "light-dark(#f47230, #e76624)",
	s3: "light-dark(#00b894, #00a888)",
	s4: "light-dark(#f2a600, #d28e05)",
	s5: "light-dark(#ee7fac, #e24d8b)",
	s6: "light-dark(#008a17, #0aac23)",
	s7: "light-dark(#6a4ce2, #9887ef)",
	s8: "light-dark(#ec4647, #eb6263)",
	/** one hue, light to dark, for magnitude: a heatmap's cells */
	q0: "light-dark(#f0f0f2, #1c1c20)",
	q1: "light-dark(#b6d5f8, #0f4a96)",
	q2: "light-dark(#84b9f3, #1b64be)",
	q3: "light-dark(#519ced, #257de0)",
	q4: "light-dark(#2370cd, #519ced)",
	q5: "light-dark(#0e3d7e, #9dc8f7)",
	/** a hairline grid one step off the surface, never dashed */
	grid: "light-dark(#ececef, #232327)",
	/** the zero line and axis rule */
	axis: "light-dark(#c9c9cf, #45454d)",
	/** a series that's set back: the rest of a comparison, a sparkline's history */
	quiet: "light-dark(#c4c4cc, #4b4b55)",
})

/** The color of the series being drawn. Each slot theme sets it for the marks inside. */
export const series = stylex.defineVars({ color: "light-dark(#257de0, #338ced)" })

export const slot1 = stylex.createTheme(series, { color: chart.s1 })
export const slot2 = stylex.createTheme(series, { color: chart.s2 })
export const slot3 = stylex.createTheme(series, { color: chart.s3 })
export const slot4 = stylex.createTheme(series, { color: chart.s4 })
export const slot5 = stylex.createTheme(series, { color: chart.s5 })
export const slot6 = stylex.createTheme(series, { color: chart.s6 })
export const slot7 = stylex.createTheme(series, { color: chart.s7 })
export const slot8 = stylex.createTheme(series, { color: chart.s8 })
export const slotQuiet = stylex.createTheme(series, { color: chart.quiet })
export const step1 = stylex.createTheme(series, { color: chart.q1 })
export const step2 = stylex.createTheme(series, { color: chart.q2 })
export const step3 = stylex.createTheme(series, { color: chart.q3 })
export const step4 = stylex.createTheme(series, { color: chart.q4 })
export const step5 = stylex.createTheme(series, { color: chart.q5 })
