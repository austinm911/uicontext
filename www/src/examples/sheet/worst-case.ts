import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button } from "../../../../src/Button.ts"
import { SheetPreview } from "../../../../src/Sheet.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { longEmail, longTitle, worstActors } from "../_shared/worst-case.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.xl, inlineSize: "100%" },
	list: { display: "grid", gap: space.sm, margin: 0, padding: 0, listStyle: "none", fontSize: font.sm },
	item: { overflowWrap: "anywhere" },
	muted: { color: color.muted },
})

// 60 rows, so the body scrolls between a fixed heading and footer
const activity = Array.from({ length: 60 }, (_, i) => {
	const actor = worstActors[i % worstActors.length]
	return { id: `a${i}`, text: `${actor?.name ?? "Someone"} changed the status`, when: `${i + 1}h ago` }
})

// a title that wraps, an address with nowhere to break, a body that scrolls, a narrow sheet, Arabic
// right to left
export const SheetWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		SheetPreview(h, {
			size: "sm",
			title: longTitle,
			description: `Reported by ${longEmail}`,
			children: [
				h.ul.attrs(sx(styles.list)).children(
					activity.map((row) => h.li.key(row.id).attrs(sx(styles.item)).children(row.text, " ", h.span.attrs(sx(styles.muted)).children(row.when))),
				),
			],
			footer: [Button(h, { emphasis: "ghost" }).attr("tabindex", "-1").children("Cancel"), Button(h, { tone: "primary" }).attr("tabindex", "-1").children("Save and notify 1,284 watchers")],
		}),
		h.div.attrs({ dir: "rtl" }).children(
			SheetPreview(h, {
				title: "عوامل التصفية",
				description: "تضييق المهام في هذه اللوحة.",
				children: [h.p.attrs(sx(styles.muted)).children("لا توجد عوامل تصفية بعد.")],
				footer: [Button(h, { tone: "primary" }).attr("tabindex", "-1").children("تطبيق")],
			}),
		),
	)

export const example = { title: "Worst case" }
