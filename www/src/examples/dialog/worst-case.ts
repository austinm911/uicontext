import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button } from "../../../../src/Button.ts"
import { DialogBody, DialogPreview } from "../../../../src/Dialog.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longFile, longTitle } from "../_shared/worst-case.ts"

const styles = stylex.create({
	stack: { display: "grid", justifyItems: "center", gap: space.xl, inlineSize: "100%" },
	text: { margin: 0, color: color.muted, fontSize: font.sm, overflowWrap: "anywhere" },
})

// a title that wraps to three lines, an address and a file name with nowhere to break, one German
// word, Arabic right to left, and a title alone with nothing under it
export const DialogWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		DialogPreview(h, {
			title: `Delete “${longTitle}”?`,
			description: `${longEmail} and 1,284 other watchers lose access. This can't be undone.`,
			size: "sm",
			children: [DialogBody(h, [h.p.attrs(sx(styles.text)).children(`Attachments go too, including ${longFile}.`)])],
			footer: [Button(h, { emphasis: "outline" }).children("Keep it"), Button(h, { tone: "danger" }).children("Delete issue and 12 attachments")],
		}),
		DialogPreview(h, {
			title: germanLabel,
			description: "Wählen Sie, worüber wir Sie per E-Mail benachrichtigen.",
			size: "sm",
			children: [],
			footer: [Button(h, { emphasis: "outline" }).children("Abbrechen"), Button(h, { tone: "primary" }).children("Änderungen speichern")],
		}),
		h.div.attrs({ dir: "rtl" }).children(
			DialogPreview(h, {
				title: "أرشفة هذا المشروع؟",
				description: "تبقى مهامه وسجل تشغيله متاحة للبحث.",
				size: "sm",
				children: [],
				footer: [Button(h, { emphasis: "outline" }).children("إلغاء"), Button(h, { tone: "danger" }).children("أرشفة")],
			}),
		),
		DialogPreview(h, { title: "Leave?", size: "sm", children: [], footer: [Button(h, { tone: "primary" }).children("OK")] }),
	)

export const example = { title: "Worst case" }
