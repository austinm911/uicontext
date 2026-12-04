import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Style, sx } from "./Sx.ts"
import { color, corner, density, elevation, font, motion, space, stroke } from "./tokens.stylex.ts"

// The frame work apps share: a sidebar on the window, the page in an inset panel, a header bar
// on each page, and empty states.

export const layout = stylex.create({
	frame: { display: "flex", height: "100%", backgroundColor: color.app, color: color.fg, fontSize: font.base },
	main: {
		flexGrow: 1,
		minWidth: 0,
		marginBlock: space.md,
		marginInlineEnd: space.md,
		overflow: "hidden",
		borderRadius: `calc(${corner.card} + 4px)`,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.panel,
		boxShadow: elevation.card,
	},
	sidebar: {
		display: "flex",
		flexDirection: "column",
		gap: space.xl,
		width: density.sidebar,
		flexShrink: 0,
		height: "100%",
		boxSizing: "border-box",
		paddingInline: space.md,
		paddingBlock: space.md,
	},
	navSection: { display: "flex", flexDirection: "column", gap: space.px },
	navTitle: {
		paddingInline: space.md,
		paddingBottom: space.xs,
		fontSize: font.xs,
		fontWeight: 500,
		color: color.faint,
		marginBlock: 0,
	},
	navItem: {
		display: "flex",
		alignItems: "center",
		gap: space.md,
		height: density.control,
		paddingInline: space.md,
		borderRadius: corner.control,
		fontSize: font.sm,
		fontWeight: 500,
		textDecoration: "none",
		color: { default: color.muted, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.fg } },
		backgroundColor: { default: "transparent", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		transitionProperty: "background-color, color",
		transitionDuration: motion.fast,
		transitionTimingFunction: motion.ease,
	},
	navItemActive: { color: color.fg, backgroundColor: { default: color.selected, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.selected } } },
	navIcon: { width: 16, textAlign: "center", fontSize: font.sm, opacity: 0.8 },
	page: { display: "flex", flexDirection: "column", height: "100%", minHeight: 0 },
	header: {
		display: "flex",
		alignItems: "center",
		gap: space.md,
		height: `calc(${density.header} - 4px)`,
		flexShrink: 0,
		paddingInline: space.xl,
		borderBottomWidth: stroke.hairline,
		borderBottomStyle: "solid",
		borderBottomColor: color.line,
	},
	headerTitle: { fontSize: font.sm, fontWeight: 500, color: color.fg },
	headerCrumb: { fontSize: font.sm, color: color.muted },
	headerSeparator: { color: color.faint },
	spacer: { flexGrow: 1 },
	scroll: { flexGrow: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain" },
	empty: {
		display: "flex",
		flexGrow: 1,
		flexDirection: "column",
		alignItems: "center",
		justifyContent: "center",
		gap: space.xs,
		textAlign: "center",
		padding: space.xxl,
	},
	emptyTitle: { margin: 0, fontSize: font.base, fontWeight: 600, letterSpacing: "-0.01em", color: color.fg },
	emptyHint: { margin: 0, fontSize: font.sm, color: color.muted },
	note: { padding: space.xxl, color: color.faint },
})

/** The window: a sidebar, and the page in an inset panel. */
export const AppFrame = <M, S extends View.Children<M>, P extends View.Children<M>>(
	h: Html.H<M>,
	options: {
		/** What runs down the left of the window, usually `NavSection`s of `NavItem`s. */
		readonly sidebar: S
		/** The current page, drawn in the inset panel. */
		readonly page: P
	},
) => h.div.attrs(sx(layout.frame)).children(options.sidebar, h.main.attrs(sx(layout.main)).children(options.page))

/** A link in the sidebar. */
export const NavItem = <M>(
	h: Html.H<M>,
	options: {
		/** Where the link goes. */
		readonly href: string
		/** The link's text. */
		readonly label: string
		/** A short mark before the label, such as an emoji or a character. */
		readonly icon: string
		/** Whether this link is the current page; it's highlighted and announced as current. */
		readonly active: boolean
	},
) =>
	h.a
		.attrs({
			href: options.href,
			"aria-current": options.active ? "page" : undefined,
			...sx(layout.navItem, options.active && layout.navItemActive),
		})
		.children(h.span.attrs(sx(layout.navIcon)).children(options.icon), options.label)

/** A titled group of sidebar links. */
export const NavSection = <M, C extends View.Children<M>>(
	h: Html.H<M>,
	options: {
		/** A small heading over the group. Leave it out for an untitled group. */
		readonly title?: string
		/** The group's links. */
		readonly children: C
	},
) =>
	h.div
		.attrs(sx(layout.navSection))
		.children(options.title !== undefined && h.h2.attrs(sx(layout.navTitle)).children(options.title), options.children)

/** A page: its header bar, then its body. */
export const Page = <M, H extends View.Children<M>, B extends View.Children<M>>(
	h: Html.H<M>,
	options: {
		/** What the header bar shows, such as `Crumbs` and actions. */
		readonly header: H
		/** The page's content, under the header. */
		readonly body: B
		/** StyleX styles for the page, applied after its own. */
		readonly style?: Style
	},
) =>
	h.section
		.attrs(sx(layout.page, options.style))
		.children(h.header.attrs(sx(layout.header)).children(options.header), options.body)

/** Breadcrumbs for a page header: "Team › Issues", with the current page, the last, in full color. */
export const Crumbs = <M>(h: Html.H<M>, crumbs: ReadonlyArray<string>) =>
	crumbs.flatMap((crumb, i) => [
		i > 0 && h.span.attrs({ "aria-hidden": "true", ...sx(layout.headerSeparator) }).children("›"),
		h.span.attrs(sx(i === crumbs.length - 1 ? layout.headerTitle : layout.headerCrumb)).children(crumb),
	])

/** Nothing here yet, and what to do about it. */
export const EmptyState = <M>(
	h: Html.H<M>,
	options: {
		/** What's missing, in a few words: "No projects yet". */
		readonly title: string
		/** What will fill it, or what to do next. */
		readonly hint?: string
	},
) =>
	h.div
		.attrs(sx(layout.empty))
		.children(
			h.p.attrs(sx(layout.emptyTitle)).children(options.title),
			options.hint !== undefined && h.p.attrs(sx(layout.emptyHint)).children(options.hint),
		)
