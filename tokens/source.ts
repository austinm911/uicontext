// The registry's design tokens: the one source for the StyleX variables (src/tokens.stylex.ts) and
// the Design Tokens Community Group JSON (tokens/dist). Edit here, then run `bun run tokens`.
//
// Three tiers:
// - primitive: raw scales, never used by components directly
// - semantic: roles (surface, text, border, accent, danger, focus ring, ...) in separate groups, so a
//   theme can swap color without touching density or radius
// - component: only where a component needs a knob the semantic set lacks (none yet)
//
// Every text color passes WCAG AA (4.5:1) on every surface, in both schemes and every theme,
// and the focus ring passes 3:1: run the contrast check after changing one.
//
// Colors carry a light and a dark value; the generated CSS uses `light-dark()`, so the page's
// `color-scheme` (the system's, or an explicit override) picks one.

export const primitive = {
	gray: {
		0: "#ffffff",
		25: "#fbfbfc",
		50: "#f7f7f8",
		100: "#f0f0f2",
		150: "#e9e9ec",
		200: "#e3e3e7",
		300: "#d2d3d8",
		400: "#a8aab1",
		500: "#7d7f87",
		600: "#5c5e66",
		700: "#3a3c42",
		750: "#2e3035",
		800: "#232428",
		850: "#1e1f23",
		875: "#1c1d21",
		900: "#17181b",
		925: "#0f1011",
		950: "#08090a",
		1000: "#000000",
	},
	indigo: { 400: "#8b9cff", 500: "#6b7bff", 600: "#4f5fe8" },
	red: { 400: "#f07171", 600: "#cf3b3b" },
	orange: { 400: "#f2994a", 600: "#c46512" },
	yellow: { 400: "#f2c94c", 600: "#a67c00" },
	green: { 400: "#4cb782", 600: "#23845a" },
	blue: { 400: "#5e9eff", 600: "#2f6fde" },
	violet: { 400: "#c792ea", 600: "#8e4fc1" },
	periwinkle: { 400: "#6e7bf2", 600: "#5160d6" },
} as const

const g = primitive.gray

/** A color with its light and dark values. */
export type Pair = { readonly light: string; readonly dark: string }
const pair = (light: string, dark: string): Pair => ({ light, dark })

const applicationColor = {
	// surfaces, from the window down to a popup
	app: pair(g[50], g[950]),
	panel: pair(g[0], g[925]),
	raised: pair(g[25], g[900]),
	overlay: pair(g[0], g[875]),
	hover: pair(g[100], g[850]),
	selected: pair(g[150], "#25262b"),
	line: pair(g[200], g[800]),
	lineStrong: pair(g[300], g[750]),
	controlLine: pair("#85858e", "#70737f"),
	// text
	fg: pair("#1b1c20", "#e4e5e8"),
	muted: pair(g[600], "#9b9ca3"),
	faint: pair("#66676e", "#8c8e96"),
	// one accent, used sparingly, and the focus ring that follows it
	accent: pair("#4455e7", primitive.indigo[400]),
	accentFg: pair(g[0], g[925]),
	focusRing: pair("#4455e7", primitive.indigo[400]),
	// meaning
	danger: pair("#c12f2f", primitive.red[400]),
	warning: pair("#a1530f", primitive.orange[400]),
	caution: pair("#826100", primitive.yellow[400]),
	info: pair("#2162d2", primitive.blue[400]),
	success: pair("#1f7650", primitive.green[400]),
	done: pair("#4b5ad5", "#7a86f3"),
	neutral: pair(g[500], "#8b8d94"),
	// agents get their own hue, so a person can tell at a glance who did what
	agent: pair("#8947be", primitive.violet[400]),
} as const

export const semantic = {
	color: {
		app: pair("#fafafa", "#121212"),
		panel: pair("#ffffff", "#171717"),
		raised: pair("#f7f7f7", "#1e1e1e"),
		overlay: pair("#ffffff", "#1e1e1e"),
		hover: pair("#f0f0f0", "#242424"),
		selected: pair("#ececec", "#2b2b2b"),
		line: pair("#e5e5e5", "#2d2d2d"),
		lineStrong: pair("#d4d4d4", "#424242"),
		controlLine: pair("#787878", "#818181"),
		fg: pair("#171717", "#f5f5f5"),
		muted: pair("#616161", "#a3a3a3"),
		faint: pair("#6b6b6b", "#a0a0a0"),
		accent: pair("#242424", "#ededed"),
		accentFg: pair("#ffffff", "#171717"),
		focusRing: pair("#737373", "#a3a3a3"),
		danger: pair("#b32424", "#f08b8b"),
		warning: pair("#825314", "#e8bc77"),
		caution: pair("#745919", "#e4c67b"),
		info: pair("#315d9c", "#9ebdec"),
		success: pair("#26644c", "#8ad1ad"),
		done: pair("#26644c", "#8ad1ad"),
		neutral: pair("#666666", "#a3a3a3"),
		agent: pair("#515e73", "#aab6ca"),
	},
	font: {
		sans: '"Inter Variable", "Inter", ui-sans-serif, system-ui, -apple-system, sans-serif',
		mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
		xs: "11px",
		sm: "13px",
		base: "14px",
		lg: "16px",
		xl: "20px",
		xxl: "26px",
	},
	space: { px: "1px", xxs: "2px", xs: "4px", sm: "6px", md: "8px", lg: "12px", xl: "16px", xxl: "24px" },
	radius: { sm: "4px", md: "6px", lg: "8px", xl: "12px", full: "9999px" },
	shadow: {
		sm: pair("0 1px 2px rgb(0 0 0 / 0.06)", "0 1px 2px rgb(0 0 0 / 0.4)"),
		md: pair("0 4px 12px rgb(0 0 0 / 0.08)", "0 4px 12px rgb(0 0 0 / 0.45)"),
		lg: pair("0 16px 48px rgb(0 0 0 / 0.14)", "0 16px 48px rgb(0 0 0 / 0.6)"),
	},
	motion: { fast: "100ms", base: "150ms", slow: "250ms", ease: "cubic-bezier(0.2, 0, 0, 1)" },
} as const

/**
 * The themes the registry ships. A theme overrides whole token values (StyleX themes replace a
 * group's values, they don't merge) and says which scheme it starts in.
 */
export const themes = {
	/** the issue tracker example: dense and dark, a lime accent */
	tracker: {
		scheme: "dark",
		color: {
			...applicationColor,
			accent: pair("#47730e", "#b9e65f"),
			accentFg: pair("#ffffff", "#0f1011"),
			focusRing: pair("#47730e", "#b9e65f"),
		},
		font: {},
	},
	/** the document workspace example: light, warm, roomier type */
	workspace: {
		scheme: "light",
		color: {
			...applicationColor,
			app: pair("#fbfaf8", "#191919"),
			panel: pair("#ffffff", "#1f1f1f"),
			accent: pair("#1868b7", "#529cca"),
			focusRing: pair("#1868b7", "#529cca"),
		},
		font: { sm: "12px", base: "15px", lg: "17px", xl: "22px", xxl: "32px" },
	},
	/** the automation builder example: bright orange accent on a neutral canvas */
	builder: {
		scheme: "system",
		color: {
			...applicationColor,
			accent: pair("#ae4603", "#ff8a3d"),
			accentFg: pair("#ffffff", "#0f1011"),
			focusRing: pair("#ae4603", "#ff8a3d"),
		},
		font: {},
	},
} as const
