import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { CopyButton } from "../../../../src/CopyButton.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longUrl } from "../_shared/worst-data.ts"

// a narrow list: a URL and a 2,048-character key with nowhere to break, a German button label,
// Arabic, emoji, and a value of one character
const styles = stylex.create({
	list: { display: "grid", gap: space.md, inlineSize: "min(100%, 300px)", margin: 0 },
	row: { display: "grid", gap: space.xs },
	detail: { display: "flex", alignItems: "center", gap: space.md, minWidth: 0, margin: 0 },
	term: { color: color.muted, fontSize: font.sm, overflowWrap: "anywhere" },
	value: {
		flexGrow: 1,
		minWidth: 0,
		paddingBlock: space.xs,
		paddingInline: space.sm,
		overflow: "hidden",
		textOverflow: "ellipsis",
		whiteSpace: "nowrap",
		borderRadius: corner.tag,
		backgroundColor: color.raised,
		fontSize: font.sm,
	},
})

const token = `acme_live_${"9f8e7d6c5b4a3210".repeat(127)}`

const values = [
	{ key: "url", label: "Webhook URL", value: longUrl, button: "Copy" },
	{ key: "token", label: "Secret key (2,048 characters)", value: token, button: "Copy" },
	{ key: "email", label: germanLabel, value: longEmail, button: "Kopieren" },
	{ key: "rtl", label: "رمز الدعوة", value: "ABCD-1234", button: "نسخ" },
	{ key: "emoji", label: "Reaction", value: "🎉", button: "📋" },
]

export const CopyButtonWorstCase = <M>(h: Html.H<M>) =>
	h.dl.attrs(sx(styles.list)).children(values.map((item) =>
		h.div.key(item.key).attrs(sx(styles.row)).children(
			h.dt.attrs(sx(styles.term)).children(item.label),
			h.dd.attrs(sx(styles.detail)).children(
				h.code.attrs(sx(styles.value)).children(item.value),
				CopyButton(h, { key: item.key, props: { value: item.value, label: item.button, accessibleName: `Copy the ${item.label}` } }),
			),
		)))

export const example = { title: "Worst case" }
