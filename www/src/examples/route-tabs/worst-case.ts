import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { RouteNav } from "../../../../src/RouteNav.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space, stroke } from "../../../../src/tokens.stylex.ts"
import { germanLabel } from "../_shared/worst-case.ts"

const styles = stylex.create({
	rows: { display: "grid", gap: space.xl, inlineSize: "min(100%, 40rem)" },
	bar: { paddingBlockEnd: space.md, borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line },
	narrow: { inlineSize: "min(100%, 320px)", padding: space.md, borderWidth: stroke.hairline, borderStyle: "dashed", borderColor: color.line, borderRadius: corner.control },
})

// more sections than the row has room for, the current one far along it: a German compound, "X",
// emoji, Arabic and Japanese labels; then Arabic sections, right to left, at a phone's width
const items = [
	{ id: "x", label: "X", href: "#x" },
	{ id: "general", label: "General", href: "#general" },
	{ id: "de", label: germanLabel, href: "#de", glyph: "🔔" },
	{ id: "members", label: "Members (1,284)", href: "#members" },
	{ id: "billing", label: "Billing and invoices", href: "#billing" },
	{ id: "ja", label: "セキュリティ設定", href: "#ja" },
	{ id: "connections", label: "Connections", href: "#connections" },
	{ id: "audit", label: "Audit log", href: "#audit", glyph: "🧾" },
]

const arabic = [
	{ id: "general", label: "عام", href: "#ar-general" },
	{ id: "members", label: "الأعضاء", href: "#ar-members" },
	{ id: "billing", label: "الفواتير والمدفوعات", href: "#ar-billing" },
	{ id: "security", label: "الأمان", href: "#ar-security" },
	{ id: "audit", label: "سجل التدقيق", href: "#ar-audit" },
]

export const RouteTabsWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.rows)).children(
		h.div.attrs(sx(styles.bar)).children(RouteNav(h, { label: "Workspace settings", current: "audit", items })),
		h.div.attrs({ dir: "rtl", ...sx(styles.narrow) }).children(RouteNav(h, { label: "إعدادات مساحة العمل", current: "audit", items: arabic })),
	)

export const example = { title: "Worst case" }
