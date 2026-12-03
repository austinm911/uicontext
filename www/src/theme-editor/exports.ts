import { type Pair, semantic } from "../../../tokens/source.ts"
import { chartDefaults, cssValues, type Tokens } from "./derive.ts"
import { fonts, type ThemeSpec } from "./spec.ts"

// What the editor hands over: a StyleX theme file for an app, the same values as a tokens/source.ts
// theme, and a registry item the CLI installs. Only the groups the theme changes are written, and
// each one whole, because a StyleX theme replaces every variable of its group.

type Group = keyof Tokens
const groups: ReadonlyArray<Group> = ["color", "status", "priority", "choice", "font", "space", "radius", "shadow", "chart", "series"]
const chartGroups: ReadonlyArray<Group> = ["chart", "series"]

const lit = (s: string) => JSON.stringify(s)
const capital = (s: string) => s[0]!.toUpperCase() + s.slice(1)

const defaults = cssValues({
	color: semantic.color,
	status: semantic.status,
	priority: semantic.priority,
	choice: semantic.choice,
	font: semantic.font,
	space: semantic.space,
	radius: semantic.radius,
	shadow: semantic.shadow,
	chart: chartDefaults,
	series: { color: chartDefaults.s1 },
} as Tokens)

/** The groups whose values differ from the token set's. */
export const changedGroups = (tokens: Tokens): ReadonlyArray<Group> => {
	const values = cssValues(tokens)
	return groups.filter((g) => Object.entries(values[g]).some(([k, v]) => defaults[g][k] !== v))
}

export const themeFileName = "theme.stylex.ts"
export const themeTarget = `~/src/ui/uicontext/components/${themeFileName}`

/** A StyleX file of `createTheme` calls, one per changed group, and the list to apply them all. */
export const styleXFile = (spec: ThemeSpec, tokens: Tokens, link: string): string => {
	const values = cssValues(tokens)
	const changed = changedGroups(tokens)
	const href = fonts[spec.font].href
	const lines = [
		"// A UiContext theme. Open it in the editor:",
		`//   ${link}`,
		"//",
		"// Apply it to the element your app renders into, and everything inside follows:",
		"//   h.div.attrs(sx(...theme)).children(...)",
		"// Colors switch with the element's color-scheme, so light and dark both come from here.",
		...(href === null ? [] : ["//", `// ${fonts[spec.font].label} loads from a stylesheet. Add it to index.html's <head>:`, `//   <link rel="stylesheet" href="${href}">`]),
		`import * as stylex from "@stylexjs/stylex"`,
		...(changed.some((g) => !chartGroups.includes(g)) ? [`import { ${changed.filter((g) => !chartGroups.includes(g)).join(", ")} } from "./tokens.stylex.ts"`] : []),
		// the chart palette lives with the charts: drop it if the app has none
		...(changed.some((g) => chartGroups.includes(g)) ? [`import { chart, series } from "./charts/chart.stylex.ts"`] : []),
		"",
		...changed.flatMap((g) => [
			`export const theme${capital(g)} = stylex.createTheme(${g}, {`,
			...Object.entries(values[g]).map(([k, v]) => `\t${k}: ${lit(v)},`),
			"})",
			"",
		]),
		"/** Every group the theme sets, for `sx(...theme)` or `stylex.props(...theme)`. */",
		`export const theme = [${changed.map((g) => `theme${capital(g)}`).join(", ")}] as const`,
		"",
	]
	return lines.join("\n")
}

const pairLine = (k: string, v: Pair) => `\t\t\t${k}: pair(${lit(v.light)}, ${lit(v.dark)}),`

/** The theme as an entry of `themes` in tokens/source.ts, for a fork of the token set. */
export const sourceEntry = (tokens: Tokens, name = "brand"): string => {
	// the chart palette isn't part of tokens/source.ts
	const changed = changedGroups(tokens).filter((g) => !chartGroups.includes(g))
	const body = changed.flatMap((g) => {
		const values = tokens[g] as Readonly<Record<string, string | Pair>>
		return [
			`\t\t${g}: {`,
			...Object.entries(values).map(([k, v]) => (typeof v === "string" ? `\t\t\t${k}: ${lit(v)},` : pairLine(k, v))),
			"\t\t},",
		]
	})
	return [
		"// tokens/source.ts: add to `themes`, then run `bun run tokens`.",
		"export const themes = {",
		`\t${name}: {`,
		'\t\tscheme: "system",',
		...body,
		"\t},",
		"} as const",
		"",
	].join("\n")
}

export const registryFileName = "uicontext-theme.json"

/** A registry item that writes the theme file beside the installed tokens. */
export const registryItem = (file: string): string =>
	JSON.stringify(
		{
			$schema: "https://ui.shadcn.com/schema/registry-item.json",
			name: "uicontext-theme",
			type: "registry:item",
			title: "UiContext theme",
			description: "A theme made in the UiContext theme editor.",
			files: [{ path: themeFileName, type: "registry:file", target: themeTarget, content: file }],
		},
		null,
		"\t",
	) + "\n"

export const installCommand = `npx shadcn@latest add checkfu/uicontext/themes ./${registryFileName}`
