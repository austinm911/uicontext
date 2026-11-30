import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "./Sx.ts"
import { color, radius, space } from "./tokens.stylex.ts"

const styles = stylex.create({
	base: {
		display: "grid",
		gap: space.xs,
		padding: space.lg,
		lineHeight: 1.5,
		overflowWrap: "anywhere",
		borderWidth: 1,
		borderStyle: "solid",
		borderRadius: radius.md,
	},
	info: { backgroundColor: color.raised, borderColor: color.lineStrong, color: color.fg },
	error: {
		backgroundColor: `color-mix(in srgb, ${color.danger} 8%, ${color.panel})`,
		borderColor: color.danger,
		color: color.danger,
	},
})

export const Callout = <M, C extends View.Input<M, unknown>>(
	h: Pick<Html.H<M>, "div">,
	tone: "info" | "error",
	content: C,
) => h.div.attrs({ role: tone === "error" ? "alert" : "note", ...sx(styles.base, styles[tone]) }).children(content)
