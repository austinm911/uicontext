import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { PersonaAvatar, type PersonaState } from "../../../../src/kit/Persona.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "What it's doing",
	description: "Idle blinks, thinking glances, working bobs, waiting shows an amber dot, blocked a red one. Under reduced motion the faces hold still and the dots stay.",
	order: 2,
}

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", justifyContent: "center", gap: space.xl },
	cell: { display: "flex", flexDirection: "column", alignItems: "center", gap: space.sm, color: color.muted, fontSize: font.sm },
})

const states: ReadonlyArray<readonly [PersonaState, string]> = [
	["idle", "Idle"], ["thinking", "Thinking"], ["working", "Working"], ["waiting", "Needs you"], ["blocked", "Blocked"], ["done", "Done"],
]

export const States = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children(states.map(([state, label]) =>
		h.div.key(state).attrs(sx(styles.cell)).children(PersonaAvatar(h, { persona: { shape: "circle", color: "purple" }, size: "lg", state }), label)))
