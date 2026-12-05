import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Prose } from "../../../../src/kit/Prose.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"

// What a stranger might paste into a support ticket: raw HTML stays text, a `javascript:` link loses
// its target but keeps its words, and a very long address wraps instead of widening the page.

const styles = stylex.create({
	frame: {
		inlineSize: "min(28rem, 100%)",
		padding: space.xl,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
	},
})

const ticket = [
	"Hi, the export page shows this when I click the button: <img src=x onerror=alert(1)>",
	"",
	"I also tried [this workaround](javascript:alert(document.cookie)) from a forum, with no luck.",
	"",
	"Our callback is https://northwind-freight.example/integrations/webhooks/exports/completed?account=nw-4471&retry=true&signature=7f3a9c2e8b1d4f6a",
].join("\n")

export const SupportTicket = <M>(h: Html.H<M>) => h.div.attrs(sx(styles.frame)).children(Prose(h, ticket))

export const example = {
	title: "Text from a stranger",
	description: "Raw HTML shows as text, an unsafe link keeps only its words, and a long address wraps.",
	order: 1,
}
