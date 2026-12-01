import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Style, sx } from "../Sx.ts"
import { color, font, radius, space } from "../tokens.stylex.ts"

export interface RouteNavItem {
	readonly id: string
	readonly label: string
	readonly href: string
}

export interface RouteNavOptions {
	readonly label: string
	readonly items: ReadonlyArray<RouteNavItem>
	readonly current?: string | undefined
	readonly style?: Style | undefined
}

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.xs, minWidth: 0 },
	link: {
		display: "inline-flex", alignItems: "center", minHeight: 32, paddingInline: space.md, whiteSpace: "nowrap",
		borderRadius: radius.md, fontSize: font.sm, fontWeight: 500, textDecoration: "none",
		color: { default: color.muted, ":hover": color.fg }, backgroundColor: { default: "transparent", ":hover": color.hover },
		outlineWidth: { default: 0, ":focus-visible": 2 }, outlineStyle: "solid", outlineColor: color.focusRing, outlineOffset: 2,
	},
	current: { color: color.fg, backgroundColor: { default: color.selected, ":hover": color.selected }, fontWeight: 600 },
})

/** Render app-printed route links in order. Compose actions beside the landmark. */
export const RouteNav = <M>(h: Html.H<M>, { label, items, current, style }: RouteNavOptions) => {
	const selected = items.findIndex(({ id }) => id === current)
	return h.nav.attrs({ "aria-label": label, ...sx(styles.row, style) }).children(items.map((item, index) =>
		h.a.key(item.id).attrs({ href: item.href, "aria-current": index === selected ? "page" : undefined,
			...sx(styles.link, index === selected && styles.current) }).children(item.label),
	))
}
