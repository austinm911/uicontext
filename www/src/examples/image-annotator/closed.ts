import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ImageAnnotator } from "../../../../src/ImageAnnotator.ts"
import { sx } from "../../../../src/Sx.ts"
import { checkoutScreen } from "../_shared/checkout-screen.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 44rem)" } })

// a bug report's screenshot, read by the engineer who picks it up: notes to read, not to add
export const BugScreenshot = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		ImageAnnotator(h, {
			key: "bug",
			props: {
				label: "Screenshot attached to BUG-3120",
				src: checkoutScreen,
				alt: "The checkout page as the customer saw it",
				readOnly: true,
				notes: [
					{ id: "b1", x: 0.42, y: 0.75, author: "Customer", text: "Pressed Pay three times, nothing happened." },
					{ id: "b2", x: 0.9, y: 0.6, author: "Support", text: "Total is right; the card was charged once." },
				],
			},
		}),
	)

export const example = { title: "Read only", description: "`readOnly` keeps the notes for reading: no adding, no resolving.", order: 1 }
