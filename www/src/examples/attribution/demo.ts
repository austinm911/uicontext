import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { AiMark, Attribution } from "../../../../src/kit/Attribution.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"
import { ada, ben, scout } from "../_shared/team.ts"

// Under each outward action: who did it, for whom, how it came in and who approved it.

const styles = stylex.create({
	list: { display: "grid", gap: space.lg, inlineSize: "min(100%, 34rem)", margin: 0, padding: 0, listStyle: "none" },
	card: {
		display: "grid",
		gap: space.xs,
		padding: space.md,
		borderRadius: corner.control,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.panel,
	},
	text: { margin: 0, color: color.fg, fontSize: font.base },
	row: { display: "flex", alignItems: "center", gap: space.sm },
})

const nightly: Actor = { id: "nightly", name: "Nightly triage", kind: "routine", href: "#routine-nightly" }
const crm: Actor = { id: "crm", name: "Contacts sync", kind: "integration" }

export const Bylines = <M>(h: Html.H<M>) =>
	h.ul.attrs(sx(styles.list)).children(
		h.li.attrs(sx(styles.card)).children(
			h.p.attrs(sx(styles.text)).children("Hi Dana, your refund of $48.20 is on its way."),
			Attribution(h, {
				action: "Sent",
				actor: scout,
				onBehalfOf: ada,
				approvedBy: ben,
				at: "2026-12-01T10:02:00Z",
				href: "#run-412",
				hrefLabel: "View run",
				timeZone: "UTC",
			}),
		),
		h.li.attrs(sx(styles.card)).children(
			h.p.attrs(sx(styles.text)).children("Closed 9 duplicates of PAY-398."),
			Attribution(h, { actor: nightly, via: "the issue tracker", at: "2026-12-01T02:00:00Z", timeZone: "UTC" }),
		),
		h.li.attrs(sx(styles.card)).children(
			h.p.attrs(sx(styles.text)).children("Updated 214 contacts."),
			Attribution(h, { action: "Imported", actor: crm, via: "the API", timeZone: "UTC", at: "2026-11-30T18:30:00Z" }),
		),
		h.li.attrs(sx(styles.card)).children(
			h.div.attrs(sx(styles.row)).children(h.p.attrs(sx(styles.text)).children("Priority: High"), AiMark(h, { title: "Scout set this from the report's wording" })),
			Attribution(h, { action: "Edited", actor: ben, avatar: true, at: "2026-12-01T09:12:00Z", timeZone: "UTC" }),
		),
	)

export const example = { title: "Bylines" }
