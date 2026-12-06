import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { NavigationMenu, type NavigationMenuItem } from "../../../../src/NavigationMenu.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, stroke, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longTitle, longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({
	header: {
		inlineSize: "min(100%, 40rem)",
		minInlineSize: 0,
		paddingBlock: space.xs,
		paddingInline: space.md,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
	},
})

// more links than the bar has room for: a German compound, "X", Arabic and Japanese labels, a panel
// of 24 links with long descriptions and a URL with nowhere to break, and a panel of one
const items: ReadonlyArray<NavigationMenuItem> = [
	{ _tag: "Link", label: "X", href: "#x" },
	{
		_tag: "Group",
		value: "reports",
		label: "Reports and dashboards",
		links: [
			{ label: longTitle, href: "#reports/long", description: "Shared by the finance team with everyone in Northwind Industries Holdings" },
			{ label: germanLabel, href: "#reports/de", description: longUrl },
			{ label: "R", href: "#reports/r" },
			{ label: "تقرير الإيرادات الشهري", href: "#reports/ar", description: "الإيرادات حسب الشهر والمنطقة" },
			{ label: "月次売上レポート", href: "#reports/ja", description: "地域別・月別の売上" },
			...Array.from({ length: 19 }, (_, i) => ({ label: `Saved report ${i + 1}`, href: `#reports/saved-${i + 1}`, description: `Updated ${i + 1} days ago` })),
		],
	},
	{ _tag: "Group", value: "one", label: germanLabel, links: [{ label: "Allgemein", href: "#settings/general" }] },
	{ _tag: "Link", label: "لوحة التحكم", href: "#ar" },
	{ _tag: "Link", label: "ヘルプセンター", href: "#ja" },
	{ _tag: "Link", label: "Integrations marketplace", href: "#integrations" },
	{ _tag: "Link", label: "Changelog 🚀", href: "#changelog" },
]

export const NavigationMenuWorstCase = <M>(h: Html.H<M>) =>
	h.header.attrs(sx(styles.header)).children(
		NavigationMenu(h, { props: { label: "Main", current: "#reports/de", items } }),
	)

export const example = { title: "Worst case", stage: "fill" }
