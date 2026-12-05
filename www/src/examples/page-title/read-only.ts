import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { PageTitle } from "../../../../src/PageTitle.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

// A page shared with a guest: `can: []` shows the title as a heading, with no buttons to change the
// icon or the cover.

const styles = stylex.create({ frame: { inlineSize: "100%", paddingBlockEnd: space.xxl } })

export const SharedPolicy = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		PageTitle(h, {
			props: { id: "travel-policy", title: "Travel and expenses policy", icon: "🧾", cover: "gradient:tide", can: [] },
			onEmit: { RequestedTitle: () => undefined, RequestedIcon: () => undefined, RequestedCover: () => undefined },
		}),
	)

export const example = {
	title: "Read-only",
	description: "With `can: []` the title is a heading and the icon and cover can't change, for a guest or a locked page.",
	order: 3,
}
