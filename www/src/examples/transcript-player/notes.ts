import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { TranscriptPlayer } from "../../../../src/TranscriptPlayer.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { standup, standupAudio } from "../_shared/standup.ts"

const styles = stylex.create({
	page: {
		display: "grid",
		gridTemplateColumns: { default: "minmax(0, 1fr) minmax(0, 22rem)", "@media (max-width: 760px)": "minmax(0, 1fr)" },
		gap: space.xl,
		alignItems: "start",
		inlineSize: "100%",
	},
	notes: { display: "grid", gap: space.sm, fontSize: font.sm, color: color.fg },
	heading: { margin: 0, fontSize: font.lg, fontWeight: 600 },
	list: { margin: 0, paddingInlineStart: space.lg, display: "grid", gap: space.xs },
	meta: { margin: 0, color: color.muted },
})

// meeting notes with the recording beside them, so any point can be checked against what was said
export const MeetingNotes = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.page)).children(
		h.article.attrs(sx(styles.notes)).children(
			h.h2.attrs(sx(styles.heading)).children("Standup notes"),
			h.p.attrs(sx(styles.meta)).children("4 March · Ada, Wei, Priya"),
			h.ul.attrs(sx(styles.list)).children(
				h.li.children("Export timeout fixed: a missing index. Exports under 2 s."),
				h.li.children("Wei reruns three customers' jobs; Priya replies on their tickets."),
				h.li.children("Checkout redesign: review notes fixed, card marks tomorrow."),
				h.li.children("Ship checkout on Thursday."),
			),
		),
		TranscriptPlayer(h, { key: "notes", props: { id: "notes-recording", label: "Recording", src: standupAudio, segments: standup } }),
	)

export const example = { title: "Beside the notes", description: "In a narrow column the controls wrap and the lines keep their times.", order: 1 }
