import { Component, Mount, type View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Tabs as HeadlessTabs } from "@effect/ui-kit"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema, Stream } from "effect"
import { type Style, sx } from "../Sx.ts"
import { color, corner, density, elevation, font, motion, space, stroke } from "../tokens.stylex.ts"

export interface TabItem<V extends string> {
	readonly value: V
	readonly label: string
	readonly glyph?: string | undefined
	readonly disabled?: boolean | undefined
	/** Keep this tab's panel mounted while another tab is selected. */
	readonly keepMounted?: boolean | undefined
}

const styles = stylex.create({
	root: { display: "flex", flexDirection: "column", gap: space.md, minWidth: 0 },
	toolbar: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.sm, minWidth: 0 },
	// one row that scrolls sideways when the tabs outgrow their container, fading at the edge that
	// hides more tabs
	scroller: {
		display: "flex",
		flexShrink: 1,
		minWidth: 0,
		maxWidth: "100%",
		overflowX: "auto",
		overscrollBehaviorX: "contain",
		scrollbarWidth: "none",
		scrollPaddingInline: space.xl,
		// room for a focus ring, which the scrolling box would clip
		padding: 3,
		margin: -3,
		"::-webkit-scrollbar": { display: "none" },
		maskImage: {
			default: null,
			":is([data-more-start][data-more-end])": "linear-gradient(90deg, transparent, black 24px, black calc(100% - 24px), transparent)",
			":is([data-more-start]:not([data-more-end]))": "linear-gradient(90deg, transparent, black 24px)",
			":is([data-more-end]:not([data-more-start]))": "linear-gradient(90deg, black calc(100% - 24px), transparent)",
		},
	},
	// a segmented track: the current tab is a lifted chip on a quiet gray well
	list: {
		display: "inline-flex",
		flexShrink: 0,
		flexWrap: "nowrap",
		alignItems: "center",
		gap: space.xxs,
		minWidth: 0,
		padding: 2,
		borderRadius: `calc(${corner.control} + 4px)`,
		backgroundColor: color.raised,
		boxShadow: `inset 0 0 0 ${stroke.hairline} ${color.line}`,
	},
	tab: {
		display: "inline-flex",
		alignItems: "center",
		gap: space.sm,
		// a 32px target, the kit's minimum for tabs; 40px for a finger
		minHeight: { default: density.control, "@media (pointer: coarse)": 40 },
		paddingInline: space.md,
		borderWidth: 0,
		borderRadius: `calc(${corner.control} - 2px)`,
		fontFamily: "inherit",
		fontSize: font.sm,
		fontWeight: 500,
		whiteSpace: "nowrap",
		color: { default: color.muted, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.fg } },
		backgroundColor: "transparent",
		cursor: { default: "pointer", ':is([aria-disabled="true"])': "not-allowed" },
		opacity: { default: 1, ':is([aria-disabled="true"])': 0.5 },
		transitionProperty: "background-color, color, box-shadow",
		transitionDuration: motion.fast,
		transitionTimingFunction: motion.ease,
		outline: { default: null, ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: 1,
	},
	current: {
		color: color.fg,
		backgroundColor: color.panel,
		boxShadow: `${elevation.control}, 0 0 0 ${stroke.hairline} ${color.line}`,
	},
})

/**
 * Keeps the selected tab in view in a row that scrolls, when it's picked by a click, the arrow keys
 * or the app, and marks which edges hide more tabs so they can fade.
 */
const FollowSelected = Mount.make(
	"Tabs.FollowSelected",
	{ args: { value: Schema.NullOr(Schema.String) } },
	(node: HTMLElement, _args, changes) =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const edges = () => {
					const more = node.scrollWidth - node.clientWidth > 1
					const start = Math.abs(node.scrollLeft)
					node.toggleAttribute("data-more-start", more && start > 1)
					node.toggleAttribute("data-more-end", more && start < node.scrollWidth - node.clientWidth - 1)
				}
				const reveal = (behavior: ScrollBehavior) => {
					const tab = node.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
					if (tab === null) return
					const left = tab.offsetLeft - node.offsetLeft
					if (left < node.scrollLeft || left + tab.offsetWidth > node.scrollLeft + node.clientWidth) {
						tab.scrollIntoView({ block: "nearest", inline: "nearest", behavior })
					}
				}
				const resize = new ResizeObserver(edges)
				resize.observe(node)
				node.addEventListener("scroll", edges, { passive: true })
				reveal("instant")
				edges()
				return { reveal, stop: () => (resize.disconnect(), node.removeEventListener("scroll", edges)) }
			}),
			({ stop }) => Effect.sync(stop),
		).pipe(
			Effect.andThen(({ reveal }) => Stream.runForEach(changes, () => Effect.sync(() => requestAnimationFrame(() => reveal("smooth"))))),
			Effect.as(Component.noop),
		),
)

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
		/** The tab list's accessible name: "Views". */
		readonly label: string
		/** The selected tab's value, or null for none. The caller keeps it. */
		readonly value: V | null
		/** The tabs, each with a value, a label and an optional glyph. */
		readonly items: ReadonlyArray<TabItem<V>>
		/** The message for a tab the person selected, by click or arrow keys. */
		readonly onSelect: (value: V) => M
		/** Draws the panel for a tab's value. */
		readonly panel: (value: V) => P
		/** `shared` keeps one panel mounted across tabs, for tabs that change the data of one continuing view; otherwise each tab has its own panel. */
		readonly panelMode?: "shared" | undefined
		/** Controls at the end of the tab row, such as a filter or a New button. */
		readonly actions?: A
		/** Content between the tab row and the panels, such as a toolbar. */
		readonly beforePanels?: B
		/** StyleX styles for the root. */
		readonly style?: Style
		/** StyleX styles for the row that holds the tabs and actions. */
		readonly toolbarStyle?: Style
		/** StyleX styles for the tab list. */
		readonly listStyle?: Style
		/** StyleX styles for every tab. */
		readonly tabStyle?: Style
		/** StyleX styles for the selected tab, applied last. */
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
					h.div.attrs(sx(styles.scroller)).onMount(FollowSelected({ value: options.value })).children(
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
