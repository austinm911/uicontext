import type { View } from "effect/ui"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { sx } from "../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../src/tokens.stylex.ts"
import themeCss from "../../registry/tailwind-theme.css?raw"
import { CommandBlock, DocHeader, docNeighbors, Section } from "./Docs.ts"
import { Icon } from "./icons.ts"
import { PreviewTheme, previewThemes, ThemeDots, themeLabels } from "./Themes.ts"

// The Tailwind page: every theme variable the tailwind-theme item adds, read from the generated
// stylesheet itself, each with a swatch drawn from its token, under a theme you pick.

export const tailwindHref = "/docs/tailwind"

type Variable = { readonly name: string; readonly token: string }
type Group = { readonly title: string; readonly variables: ReadonlyArray<Variable> }

/** The stylesheet's groups: each comment starts one, each `--name: var(--uic-…);` adds to it. */
export const parseTheme = (css: string): ReadonlyArray<Group> => {
	const out: Array<{ title: string; variables: Array<Variable> }> = []
	for (const line of css.slice(css.indexOf("@theme")).split("\n")) {
		const title = /^\s*\/\* (.+?)(?::.*)? \*\/$/u.exec(line)?.[1]
		if (title !== undefined) out.push({ title, variables: [] })
		const variable = /^\s*(--[\w-]+): var\((--uic-[\w-]+)\);$/u.exec(line)
		// a type role's line height, tracking and weight come with its size
		if (variable !== null && !variable[1]!.includes("--", 2)) out.at(-1)?.variables.push({ name: variable[1]!, token: variable[2]! })
	}
	return out
}

/** The variables the tailwind-theme item adds, by group: the page and its Markdown twin list them. */
export const tailwindGroups = parseTheme(themeCss)
export const tailwindInstall = "npx shadcn@latest add checkfu/uicontext/tailwind-theme"
export const tailwindDescription = "UiContext's tokens as Tailwind theme variables. Your classes follow the theme, nested themes and light and dark, as the components do."

/** The utility a theme variable makes, as Tailwind names it. */
export const utilityOf = (name: string): string => {
	const rules: ReadonlyArray<readonly [string, string]> = [
		["--color-", "bg-"], ["--font-weight-", "font-"], ["--font-", "font-"], ["--text-", "text-"], ["--border-width-", "border-"],
		["--radius-", "rounded-"], ["--shadow-", "shadow-"], ["--blur-", "backdrop-blur-"], ["--opacity-", "opacity-"],
		["--spacing-", "h-"], ["--container-", "max-w-"], ["--transition-duration-", "duration-"], ["--ease-", "ease-"],
	]
	const [prefix, utility] = rules.find(([prefix]) => name.startsWith(prefix)) ?? ["--", ""]
	return utility + name.slice(prefix.length)
}

const styles = stylex.create({
	tokens: { display: "grid", gap: space.xl, minWidth: 0 },
	bar: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md, flexWrap: "wrap" },
	label: { color: color.muted, fontSize: font.sm },
	group: { display: "grid", gap: space.md, minWidth: 0 },
	heading: { margin: 0, fontSize: font.base, fontWeight: 600 },
	sample: { inlineSize: "4.5rem" },
	swatch: {
		display: "block",
		inlineSize: "2.5rem",
		blockSize: "1.5rem",
		borderRadius: corner.tag,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
	},
	length: { display: "block", blockSize: "0.375rem", maxInlineSize: "4.5rem", borderRadius: corner.pill, backgroundColor: color.accent },
	text: { display: "block", whiteSpace: "nowrap", overflow: "hidden" },
})

/** A small picture of what the variable sets, drawn from the token, so it follows the theme. */
const Sample = <M>(h: Html.H<M>, { name, token }: Variable): View.Content<M> => {
	const v = `var(${token})`
	if (name.startsWith("--color-")) return h.span.attrs({ ...sx(styles.swatch), style: `background: ${v}` })
	if (name.startsWith("--radius-")) return h.span.attrs({ ...sx(styles.swatch), style: `border-radius: ${v}; background: var(--uic-surface-subtle)` })
	if (name.startsWith("--shadow-")) return h.span.attrs({ ...sx(styles.swatch), style: `box-shadow: ${v}; background: var(--uic-surface-card); border-color: transparent` })
	if (name.startsWith("--border-width-")) return h.span.attrs({ ...sx(styles.swatch), style: `border-width: ${v}; border-color: var(--uic-color-fg)` })
	if (name.startsWith("--spacing-") || name.startsWith("--container-")) return h.span.attrs({ ...sx(styles.length), style: `inline-size: ${v}` })
	if (name.startsWith("--font-weight-")) return h.span.attrs({ ...sx(styles.text), style: `font-weight: ${v}` }).children("Aa")
	if (name.startsWith("--font-")) return h.span.attrs({ ...sx(styles.text), style: `font-family: ${v}` }).children("Aa")
	if (name.startsWith("--text-")) {
		const role = token.replace(/-size$/u, "")
		return h.span.attrs({ ...sx(styles.text), style: `font: var(${role}-weight) ${v} / var(${role}-line-height) var(${role}-family); letter-spacing: var(${role}-tracking)` }).children("Aa")
	}
	// durations, eases, blur and opacity have nothing to draw
	return h.span.attrs(sx(styles.text))
}

const Message = UiSchema.TaggedEnum({ PickedTheme: { theme: PreviewTheme } })

/** Every theme variable and its swatch, under the theme the reader picks. */
const ThemeVariables = Html.component({
	name: "TailwindThemeVariables",
	model: Schema.Struct({ theme: PreviewTheme }),
	message: Message,
}).make({
	init: () => ({ theme: "default" as const }),
	update: { PickedTheme: ($, { theme }) => $.evolve({ theme }) },
	view: (h, { theme }) =>
		h.div.attrs({ ...sx(styles.tokens, ...previewThemes[theme]), "data-tailwind-theme": theme }).children(
			h.div.attrs(sx(styles.bar)).children(
				h.span.attrs({ ...sx(styles.label), "aria-live": "polite" }).children(`Swatches in the ${themeLabels[theme]}`),
				ThemeDots(h, theme, (theme) => Message.PickedTheme({ theme })),
			),
			tailwindGroups.map((group) =>
				h.div.key(group.title).attrs(sx(styles.group)).children(
					h.h3.attrs(sx(styles.heading)).children(group.title),
					h.div.attr("class", "table-scroll").children(
						h.table.attr("class", "api-table").children(
							h.thead.children(h.tr.children(
								h.th.attrs({ scope: "col", ...sx(styles.sample) }).children(h.span.attr("class", "visually-hidden").children("Sample")),
								h.th.attr("scope", "col").children("Class"),
								h.th.attr("scope", "col").children("Reads"),
							)),
							h.tbody.children(group.variables.map((variable) =>
								h.tr.key(variable.name).children(
									h.td.attr("aria-hidden", "true").children(Sample(h, variable)),
									h.td.children(h.code.children(utilityOf(variable.name))),
									h.td.children(h.code.children(variable.token)),
								))),
						),
					),
				),
			),
		),
})

export function Tailwind<M>(h: Html.H<M>): View.Content<M> {
	const [previous, next] = docNeighbors(tailwindHref)
	return h.article.attrs({ class: "doc-page", "data-copy-page": "" }).children(
		DocHeader(h, {
			path: tailwindHref,
			trail: [{ href: "/docs", label: "Docs" }, { label: "Tailwind" }],
			title: "Tailwind",
			description: tailwindDescription,
			previous,
			next,
		}),
		Section(h, "install", "Install", [
			CommandBlock(h, tailwindInstall, "Copy the Tailwind theme command"),
			h.p.children("Then set up Vite and your stylesheet so Tailwind's utilities sit above the components' styles."),
			h.a.attr("href", "/docs/installation#tailwind").children("Using Tailwind", Icon(h, "arrow", 13)),
		]),
		Section(h, "variables", "Theme variables", [
			h.p.children("Each class reads a token's public name, so it changes wherever a theme does. Colors also work as text-, border- and ring-; heights also as w-, p- and size-."),
			ThemeVariables(h, { props: {} }),
		]),
	)
}

export const tailwindLinks = [
	["install", "Install"],
	["variables", "Theme variables"],
] as const
