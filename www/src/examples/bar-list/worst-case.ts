import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { BarList } from "../../../../src/BarList.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"
import { longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({
	grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 16rem), 1fr))", gap: space.lg, inlineSize: "100%" },
	card: { display: "grid", alignContent: "start", gap: space.sm, padding: space.md, borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel, minInlineSize: 0 },
	title: { margin: 0, paddingInline: space.sm, fontSize: font.sm, fontWeight: 600 },
})

// a URL with no space to break at, right-to-left and CJK names, emoji, one view, zero and a refund
const awkward = [
	{ id: "url", label: longUrl, value: 48_213_904, href: "#url" },
	{ id: "path", label: "/docs/getting-started/installation-and-configuration-for-self-hosted-deployments", value: 1_284_000, href: "#path" },
	{ id: "ar", label: "الصفحة الرئيسية", value: 9_120, href: "#ar" },
	{ id: "ja", label: "料金プラン", value: 1_284, href: "#ja" },
	{ id: "fox", label: "🦊", value: 1, href: "#fox" },
	{ id: "zero", label: "/careers", value: 0, href: "#zero" },
]

const revenue = [
	{ id: "enterprise", label: "Customers on the legacy annual enterprise agreement", value: 48_213_904_117 },
	{ id: "team", label: "Team", value: 1 },
	{ id: "refunds", label: "Refunds", value: -12_400_000 },
]

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact" })

// 1,284 referrers, of which the list draws ten
const referrers = Array.from({ length: 1_284 }, (_, i) => ({ id: `r${i}`, label: `referrer-${i + 1}.example.com`, value: 1_284 - i }))

// Labels with no spaces and right to left, billions beside one and a negative, 1,284 rows drawn ten, and none.
export const BarListWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.grid)).children(
		h.section.key("awkward").attrs(sx(styles.card)).children(
			h.h3.attrs(sx(styles.title)).children("Top pages"),
			BarList(h, { label: "Top pages", headings: ["Page", "Views"], items: awkward, share: true }),
		),
		h.section.key("revenue").attrs(sx(styles.card)).children(
			h.h3.attrs(sx(styles.title)).children("Revenue by plan"),
			BarList(h, { label: "Revenue by plan", headings: ["Plan", "Revenue"], items: revenue, format: (n) => usd.format(n), share: true }),
		),
		h.section.key("many").attrs(sx(styles.card)).children(
			h.h3.attrs(sx(styles.title)).children("Referrers"),
			BarList(h, { label: "Referrers", headings: ["Site", "Visits"], items: referrers, limit: 10 }),
		),
		h.section.key("none").attrs(sx(styles.card)).children(
			h.h3.attrs(sx(styles.title)).children("Countries"),
			BarList(h, { label: "Visitors by country", headings: ["Country", "Visitors"], items: [] }),
		),
	)

export const example = { title: "Worst case" }
