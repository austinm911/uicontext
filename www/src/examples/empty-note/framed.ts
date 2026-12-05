import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { EmptyNote } from "../../../../src/EmptyNote.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.md, inlineSize: "min(100%, 26rem)" } })

const Pin = <M>(h: Html.H<M>) =>
	h.svg.attrs({ width: "16", height: "16", viewBox: "0 0 16 16", fill: "none" }).children(
		h.path.attrs({ d: "M6 2h4l-.5 4 2.5 2v1.5H4V8l2.5-2L6 2zM8 9.5V14", stroke: "currentColor", "stroke-width": "1.5", "stroke-linejoin": "round" }),
	)

// slots waiting to be filled: a channel's pinned messages and a dashboard's empty widget
export const WaitingSlots = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		EmptyNote(h, { text: "No pinned messages. Pin one from its menu to keep it here.", icon: Pin(h), framed: true }),
		EmptyNote(h, { text: "No data for the last 7 days.", action: { label: "Show 30 days", href: "#range-30" }, framed: true }),
	)

export const example = { title: "Framed", description: "`framed` draws a dashed outline and centers the note, for a slot waiting to be filled.", order: 1 }
