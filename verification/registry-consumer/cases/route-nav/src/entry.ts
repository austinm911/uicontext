import { BrowserHost, Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import { RouteNav } from "./ui/uicontext/components/kit/RouteNav.ts"
import { sx } from "./ui/uicontext/components/Sx.ts"
import "./base.css"

const params = new URLSearchParams(location.search)
const appearance = params.get("theme") === "dark" ? "dark" : "light"
document.documentElement.style.colorScheme = appearance
const items = [
	{ id: "grid", label: "Project grid", glyph: "▦" },
	{ id: "board", label: "Planning board", glyph: "▥" },
	{ id: "calendar", label: "Delivery calendar", glyph: "▣" },
].map((item) => ({ ...item, href: `/?theme=${appearance}&view=${item.id}#layout` }))

const styles = stylex.create({
	strip: { display: "flex", width: 250, height: 32, alignItems: "center", backgroundColor: "light-dark(#e6ecff, #242e4d)" },
	links: { flexWrap: "nowrap", overflowX: "auto", scrollbarWidth: "none", gap: 2 },
	link: {
		flexShrink: 0, minHeight: 0, height: 28, paddingInline: 8, outlineOffset: -2,
		color: { default: "light-dark(#223b70, #dde7ff)", ":hover": "light-dark(#223b70, #dde7ff)" },
		backgroundColor: { default: "transparent", ":hover": "light-dark(#cedbfa, #35436a)" },
	},
	current: {
		color: { default: "light-dark(#252648, #edf0ff)", ":hover": "light-dark(#252648, #edf0ff)" },
		backgroundColor: { default: "light-dark(#ffffff, #131a30)", ":hover": "light-dark(#ffffff, #131a30)" },
	},
	glyph: { color: "light-dark(#1c56b7, #96b9ff)" },
	add: { flexShrink: 0 },
})

const App = Html.component({ name: "RegistryRouteNav", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: ({ model }) => model,
	view: (h) => h.div.attrs(sx(styles.strip)).children(
		RouteNav(h, {
			label: "Layouts", items, current: params.get("view") ?? "grid",
			style: styles.links, linkStyle: styles.link, currentStyle: styles.current, glyphStyle: styles.glyph,
		}),
		h.button.attrs({ type: "button", ...sx(styles.add) }).children("Add table"),
	),
})

Effect.runFork(Layer.launch(BrowserHost.mount(App, {}, document.querySelector("main")!)))
