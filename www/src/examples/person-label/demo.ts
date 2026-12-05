import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { PersonLabel } from "../../../../src/PersonLabel.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	panel: { display: "grid", gap: space.md, inlineSize: "min(100%, 20rem)", padding: space.lg, borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel },
	field: { display: "grid", gap: space.xs },
	name: { fontSize: font.xs, color: color.muted },
})

const field = <M>(h: Html.H<M>, name: string, value: View.Content<M>) =>
	h.div.key(name).attrs(sx(styles.field)).children(h.span.attrs(sx(styles.name)).children(name), value)

// a support ticket's side panel: who asked, who has it, who's watching
export const TicketPeople = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.panel)).children(
		field(h, "Requester", PersonLabel(h, { person: { id: "mk", name: "Marisol Kowalczyk-Hernández" }, meta: "marisol@harborview.example · Enterprise" })),
		field(h, "Assignee", PersonLabel(h, { person: { id: "ada", name: "Ada Okafor", presence: "active" }, meta: "Support, Tier 2", href: "#ada" })),
		field(h, "Agent", PersonLabel(h, { person: { id: "triage", name: "Triage bot", agent: true }, meta: "Tagged it Billing 4m ago", size: "sm" })),
	)

export const example = { title: "A ticket's people" }
