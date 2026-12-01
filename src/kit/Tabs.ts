import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Tabs as HeadlessTabs } from "@effect/ui-kit"
import * as stylex from "@stylexjs/stylex"
import { type Style, sx } from "../Sx.ts"
import { color, font, radius, space } from "../tokens.stylex.ts"

export interface TabItem<V extends string> {
	readonly value: V
	readonly label: string
	readonly glyph?: string | undefined
	readonly disabled?: boolean | undefined
	/** Keep this tab's panel mounted while another tab is selected. */
	readonly keepMounted?: boolean | undefined
}

const styles = stylex.create({
	root: { minWidth: 0 },
	toolbar: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.sm, minWidth: 0 },
	list: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.xs, minWidth: 0 },
	tab: {
		display: "inline-flex",
		alignItems: "center",
		gap: space.xs,
		minHeight: 32,
		paddingInline: space.md,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: "transparent",
		borderRadius: radius.md,
		fontFamily: "inherit",
		fontSize: font.sm,
		fontWeight: 500,
		whiteSpace: "nowrap",
		color: { default: color.muted, ":hover": color.fg },
		backgroundColor: { default: "transparent", ":hover": color.hover },
		cursor: { default: "pointer", ':is([aria-disabled="true"])': "not-allowed" },
		opacity: { default: 1, ':is([aria-disabled="true"])': 0.5 },
		outline: { default: null, ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: 2,
	},
	current: { color: color.fg, backgroundColor: { default: color.selected, ":hover": color.selected }, fontWeight: 600 },
})

/** Controlled tabs. Use a shared panel when tabs change the data in one continuing view. */
export const Tabs = <
	M,
	V extends string,
	P extends View.Input<M, unknown>,
	A extends View.Input<M, unknown> = undefined,
	B extends View.Input<M, unknown> = undefined,
>(
	h: Html.H<M>,
	options: {
		readonly label: string
		readonly value: V | null
		readonly items: ReadonlyArray<TabItem<V>>
		readonly onSelect: (value: V) => M
		readonly panel: (value: V) => P
		readonly panelMode?: "shared" | undefined
		readonly actions?: A
		readonly beforePanels?: B
		readonly style?: Style
		readonly toolbarStyle?: Style
		readonly listStyle?: Style
		readonly tabStyle?: Style
		readonly currentStyle?: Style
	},
) =>
	HeadlessTabs(h, {
		props: {
			value: options.value,
			tabs: options.items.map(({ value, disabled, keepMounted }) => ({
				value,
				disabled,
				keepMounted: options.panelMode === "shared" || keepMounted,
			})),
		},
		onEmit: {
			Selected: ({ value }) => {
				const item = options.items.find((item) => item.value === value)
				return item === undefined ? undefined : options.onSelect(item.value)
			},
		},
		view: (tabs) => {
			const shared = options.panelMode === "shared"
			return tabs.root(h.div.attrs(sx(styles.root, options.style))).children(
				h.div.attrs(sx(styles.toolbar, options.toolbarStyle)).children(
					tabs.list(h.div.attrs({ "aria-label": options.label, ...sx(styles.list, options.listStyle) })).children(
						options.items.map(({ value, label, glyph }) => {
							const current = value === options.value
							return tabs
								.tab({
									element: h.button.attrs(
										sx(styles.tab, current && styles.current, options.tabStyle, current && options.currentStyle),
									),
									value,
								})
								.children(glyph !== undefined && h.span.attr("aria-hidden", "true").children(glyph), label)
						}),
					),
					options.actions,
				),
				options.beforePanels,
				options.items.map(({ value }) => {
					const panel = tabs.panel({ element: h.div, value })
					return shared
						? panel
								?.key(value === options.value ? "shared-panel" : `inactive:${value}`)
								.children(value === options.value && options.panel(value))
						: panel?.children(options.panel(value))
				}),
			)
		},
	})
