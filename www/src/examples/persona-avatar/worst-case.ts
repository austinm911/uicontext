import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { PersonaAvatar, type PersonaState, personaFor } from "../../../../src/Persona.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { bot, germanLabel } from "../_shared/worst-data.ts"

const styles = stylex.create({
	list: { display: "grid", gap: space.md, margin: 0, padding: 0, listStyle: "none", inlineSize: "min(100%, 20rem)" },
	row: { display: "flex", alignItems: "center", gap: space.sm, minInlineSize: 0, fontSize: font.sm, color: color.fg },
	name: { minInlineSize: 0, overflowWrap: "anywhere" },
})

// faces made from ids with little to go on: one letter, an emoji, Chinese, Arabic, an empty id and a
// long unbroken name, each at 16px beside its name, so the faces stay decorative
const agents: ReadonlyArray<{ readonly id: string; readonly name: string; readonly state: PersonaState }> = [
	{ id: bot.id, name: bot.name, state: "working" },
	{ id: "j", name: "J", state: "idle" },
	{ id: "🦊", name: "🦊", state: "waiting" },
	{ id: "王秀英", name: "王秀英", state: "thinking" },
	{ id: "نور", name: "نور الهدى", state: "blocked" },
	{ id: "", name: "No id yet", state: "done" },
	{ id: germanLabel, name: `${germanLabel}assistent`, state: "waiting" },
]

export const PersonaAvatarWorstCase = <M>(h: Html.H<M>) =>
	h.ul.attrs(sx(styles.list)).children(
		agents.map((agent) =>
			h.li.key(agent.name).attrs(sx(styles.row)).children(
				PersonaAvatar(h, { persona: personaFor(agent.id), size: "xs", state: agent.state }),
				h.span.attrs({ dir: "auto", ...sx(styles.name) }).children(agent.name),
			)),
	)

export const example = { title: "Worst case" }
