import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Diff } from "../../../../src/kit/Diff.ts"
import { sx } from "../../../../src/Sx.ts"
import { checkoutAfter, checkoutBefore } from "./checkout.ts"

// Before on the left, after on the right, with the changed words marked. Unchanged stretches fold;
// open them 20 lines at a time or all at once. In a box narrower than 600px it shows one column.

const styles = stylex.create({ wide: { inlineSize: "100%", maxInlineSize: 960 } })

export const SideBySide = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wide)).children(
		Diff(h, {
			props: { id: "checkout-split", agentId: "diff-split", title: "src/billing/checkout.ts", before: checkoutBefore, after: checkoutAfter, layout: "split", context: 2 },
		}),
	)

export const example = {
	title: "Side by side",
	description: "`layout: \"split\"` pairs each removed line with the line that replaced it. Folds between changes open 20 lines up or down, or all at once.",
	order: 2,
}
