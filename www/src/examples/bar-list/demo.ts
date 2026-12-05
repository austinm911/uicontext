import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { BarList } from "../../../../src/BarList.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 16rem), 1fr))", gap: space.lg, inlineSize: "100%" },
	card: { display: "grid", alignContent: "start", gap: space.sm, padding: space.md, borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel, minInlineSize: 0 },
	title: { margin: 0, paddingInline: space.sm, fontSize: font.sm, fontWeight: 600 },
})

const pages = [
	{ id: "home", label: "/", value: 18_420, href: "#home" },
	{ id: "pricing", label: "/pricing", value: 6_210, href: "#pricing" },
	{ id: "docs", label: "/docs/getting-started", value: 4_985, href: "#docs" },
	{ id: "changelog", label: "/changelog", value: 1_302, href: "#changelog" },
	{ id: "careers", label: "/careers/senior-product-designer-remote-europe", value: 418, href: "#careers" },
]

const countries = [
	{ id: "de", label: "Germany", value: 9_120 },
	{ id: "us", label: "United States", value: 8_806 },
	{ id: "br", label: "Brazil", value: 3_410 },
	{ id: "jp", label: "Japan", value: 2_270 },
	{ id: "eg", label: "Egypt", value: 640 },
]

// a site's analytics: pages link to their own report; countries show their share
export const TopPages = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.grid)).children(
		h.section.attrs(sx(styles.card)).children(
			h.h3.attrs(sx(styles.title)).children("Top pages"),
			BarList(h, { label: "Top pages", headings: ["Page", "Views"], items: pages }),
		),
		h.section.attrs(sx(styles.card)).children(
			h.h3.attrs(sx(styles.title)).children("Visitors by country"),
			BarList(h, { label: "Visitors by country", headings: ["Country", "Visitors"], items: countries, share: true }),
		),
	)

export const example = { title: "Top pages and countries" }
