import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { SiteNav } from "../../../../src/blocks/marketing/Nav.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner } from "../../../../src/tokens.stylex.ts"
import { brand, navItems, signIn, start } from "./sample.ts"

// The header over an empty page, so its panels and sheet have room to open.

const styles = stylex.create({
	page: { display: "flex", flexDirection: "column", minBlockSize: 420, backgroundColor: color.panel, overflow: "hidden", borderRadius: corner.card },
	below: { flexGrow: 1, minBlockSize: 356, backgroundColor: color.app },
})

// One header: plain links and links that open panels, the current page marked, folding into the
// phone menu below 768px of its own width.
export const HeaderPreview = Html.component({ name: "HeaderPreview", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: ({ model }) => model,
	view: (h) => h.div.attrs(sx(styles.page)).children(
		SiteNav(h, { props: { brand, items: navItems, signIn, primary: start, current: "#pricing" } }),
		h.div.attrs(sx(styles.below)),
	),
})
