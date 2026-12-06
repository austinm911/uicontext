import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { EmptyNote } from "../../../../src/EmptyNote.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longTitle, longUrl } from "../_shared/worst-data.ts"

// a narrow column: a long sentence and a German action, an address with nowhere to break, Arabic
// and Chinese, and a note of one character
const styles = stylex.create({ wrap: { display: "grid", gap: space.md, inlineSize: "min(100%, 240px)" } })

export const EmptyNoteWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		EmptyNote(h, { text: `No open deals linked to “${longTitle}”.`, action: { label: germanLabel, href: "#settings" } }),
		EmptyNote(h, { text: `No replies from ${longEmail} yet.`, action: { label: "Open the thread", href: longUrl }, framed: true }),
		EmptyNote(h, { text: "لا توجد ملاحظات بعد.", action: { label: "اكتب ملاحظة", href: "#notes" } }),
		EmptyNote(h, { text: "暂无任务。", framed: true }),
		EmptyNote(h, { text: "—" }),
	)

export const example = { title: "Worst case" }
