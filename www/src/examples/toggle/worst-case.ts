import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Toggle } from "../../../../src/Toggle.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail } from "../_shared/worst-data.ts"

// a narrow bar that has to wrap: a German compound, an address with nowhere to break, emoji, Chinese, Arabic, one letter
const styles = stylex.create({
	bar: { display: "flex", flexWrap: "wrap", gap: space.xs, inlineSize: "min(100%, 260px)" },
})

const toggles = [
	{ key: "german", label: germanLabel, pressed: true },
	{ key: "email", label: `Notify ${longEmail}`, pressed: false },
	{ key: "emoji", label: "📌 Pin", pressed: true },
	{ key: "cjk", label: "置顶", pressed: false },
	{ key: "rtl", label: "تثبيت في الأعلى", pressed: true },
	{ key: "one", label: "B", pressed: false },
]

export const ToggleWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs({ role: "toolbar", "aria-label": "Options", ...sx(styles.bar) }).children(
		toggles.map(({ key, label, pressed }) => Toggle(h, { pressed, size: "sm" }).key(key).children(label)),
	)

export const example = { title: "Worst case" }
