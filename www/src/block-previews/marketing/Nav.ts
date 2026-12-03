import type { View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { SiteNav } from "../../../../src/blocks/marketing/Nav.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, radius } from "../../../../src/tokens.stylex.ts"
import { brand, navItems, signIn, simpleNavItems, start } from "./sample.ts"

// The header previews: the bar over an empty page, so its panels and sheet have room to open.

const styles = stylex.create({
	page: { blockSize: 420, backgroundColor: color.panel, overflow: "hidden", borderRadius: radius.lg },
	phone: {
		inlineSize: "min(100%, 390px)",
		marginInline: "auto",
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
	},
	below: { blockSize: 356, backgroundColor: color.app },
})

const Page = (name: string, phone: boolean, make: (h: Html.H<never>) => View.Content<never>) =>
	Html.component({ name, model: Schema.Struct({}), message: Schema.Never }).make({
		init: () => ({}),
		update: ({ model }) => model,
		view: (h) => h.div.attrs(sx(styles.page, phone && styles.phone)).children(make(h), h.div.attrs(sx(styles.below))),
	})

export const NavBarPreview = Page("NavBarPreview", false, (h) =>
	SiteNav(h, { props: { brand, items: simpleNavItems, signIn, primary: start, current: "#pricing" } }))

export const NavMegaMenuPreview = Page("NavMegaMenuPreview", false, (h) =>
	SiteNav(h, { props: { brand, items: navItems, signIn, primary: start } }))

export const NavMobilePreview = Page("NavMobilePreview", true, (h) =>
	SiteNav(h, { props: { brand, items: navItems, signIn, primary: start, current: "#pricing", compact: true } }))
