import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { CopyButton } from "../../../../src/CopyButton.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	list: { display: "grid", gap: space.md, inlineSize: "min(100%, 30rem)", margin: 0 },
	row: { display: "grid", gridTemplateColumns: "6rem minmax(0, 1fr)", alignItems: "center", gap: space.md },
	// the button belongs to the value it copies, so it sits in the same <dd>
	detail: { display: "flex", alignItems: "center", gap: space.md, minWidth: 0, margin: 0 },
	term: { color: color.muted, fontSize: font.sm },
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

const values = [
	{ key: "webhook", label: "Webhook URL", value: "https://hooks.northpeak.example/in/7f3a9c" },
	{ key: "workspace", label: "Workspace ID", value: "ws_01HZK4M8Q2" },
]

export const CopyValues = <M>(h: Html.H<M>) =>
	h.dl.attrs(sx(styles.list)).children(values.map((item) =>
		h.div.key(item.key).attrs(sx(styles.row)).children(
			h.dt.attrs(sx(styles.term)).children(item.label),
			h.dd.attrs(sx(styles.detail)).children(
				h.code.attrs(sx(styles.value)).children(item.value),
				// the visible label is short; the accessible name says what it copies
				CopyButton(h, { key: item.key, props: { value: item.value, label: "Copy", accessibleName: `Copy the ${item.label}` } }),
			),
		)))

export const example = { title: "Copy values" }
