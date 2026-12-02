import * as stylex from "@stylexjs/stylex"

// Component tokens for persona avatars: ten saturated colors that read as one family at 16px and in
// both themes (a touch brighter in dark), the eyes' white, and the curves their motion uses.
export const personaColor = stylex.defineVars({
	brown: "light-dark(#8b5e3c, #a87650)",
	red: "light-dark(#e5484d, #f2555a)",
	orange: "light-dark(#f76b15, #ff801f)",
	amber: "light-dark(#f5a524, #ffb224)",
	green: "light-dark(#30a46c, #3dd68c)",
	teal: "light-dark(#12a594, #0ac5b3)",
	blue: "light-dark(#3e7bfa, #5b8ffa)",
	purple: "light-dark(#8e4ec6, #a875ff)",
	pink: "light-dark(#e93d82, #f65aa0)",
	gray: "light-dark(#71717a, #8b8b94)",
	eye: "#ffffff",
})

export const personaMotion = stylex.defineVars({
	/** on-screen movement that starts and ends at rest: a bob, a glance */
	easeInOut: "cubic-bezier(0.77, 0, 0.175, 1)",
	/** things arriving: strong start, soft landing */
	easeOut: "cubic-bezier(0.23, 1, 0.32, 1)",
	/** a sheet or a panel following a finger */
	drawer: "cubic-bezier(0.32, 0.72, 0, 1)",
})
