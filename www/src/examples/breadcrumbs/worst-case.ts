import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Breadcrumbs } from "../../../../src/Breadcrumbs.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space, stroke } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longFile, longTitle } from "../_shared/worst-data.ts"

const styles = stylex.create({
	rows: { display: "grid", gap: space.xl, inlineSize: "100%" },
	narrow: { inlineSize: "min(100%, 320px)", padding: space.md, borderWidth: stroke.hairline, borderStyle: "dashed", borderColor: color.line, borderRadius: corner.control },
})

// nine levels deep with a long title and a German compound with nowhere to break, a file name as the
// page, "x", Hebrew, a page with no trail above it, and the deep trail again at a phone's width
const deep = [
	{ id: "acme", label: "Northwind Industries Holdings", icon: "🏢" },
	{ id: "eng", label: "Engineering" },
	{ id: "platform", label: germanLabel, icon: "🧱" },
	{ id: "x", label: "x" },
	{ id: "he", label: "מדריכי תפעול" },
	{ id: "zh", label: "王秀英的会议记录" },
	{ id: "long", label: longTitle },
	{ id: "y2", label: "2026" },
	{ id: "file", label: longFile, icon: "📎" },
]

export const BreadcrumbsWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.rows)).children(
		Breadcrumbs(h, { key: "deep", props: { trail: deep } }),
		Breadcrumbs(h, { key: "rtl", props: { label: "مسار التنقل", trail: [{ id: "home", label: "الرئيسية" }, { id: "ar", label: "تقارير الإيرادات الشهرية حسب المنطقة" }] } }),
		Breadcrumbs(h, { key: "one", props: { trail: [{ id: "only", label: "Home" }] } }),
		h.div.attrs(sx(styles.narrow)).children(Breadcrumbs(h, { key: "narrow", props: { trail: deep } })),
	)

export const example = { title: "Worst case" }
