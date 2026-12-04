import * as stylex from "@stylexjs/stylex"
import type { PersonaColor } from "../../../kit/Persona.ts"
import { personaColor } from "../../../kit/persona.stylex.ts"
import { color } from "../../../tokens.stylex.ts"

// A bot's color, carried from its face into its bubbles and cards: a soft wash of the persona color
// for a bubble, and the color itself for a rule or a dot. Both read in light and dark.

const wash = (c: string) => `color-mix(in oklab, ${c} 13%, ${color.panel})`

export const tint = stylex.create({
	brown: { backgroundColor: wash(personaColor.brown) },
	red: { backgroundColor: wash(personaColor.red) },
	orange: { backgroundColor: wash(personaColor.orange) },
	amber: { backgroundColor: wash(personaColor.amber) },
	green: { backgroundColor: wash(personaColor.green) },
	teal: { backgroundColor: wash(personaColor.teal) },
	blue: { backgroundColor: wash(personaColor.blue) },
	purple: { backgroundColor: wash(personaColor.purple) },
	pink: { backgroundColor: wash(personaColor.pink) },
	gray: { backgroundColor: wash(personaColor.gray) },
}) satisfies Record<PersonaColor, unknown>

export const ink = stylex.create({
	brown: { color: personaColor.brown, borderColor: personaColor.brown },
	red: { color: personaColor.red, borderColor: personaColor.red },
	orange: { color: personaColor.orange, borderColor: personaColor.orange },
	amber: { color: personaColor.amber, borderColor: personaColor.amber },
	green: { color: personaColor.green, borderColor: personaColor.green },
	teal: { color: personaColor.teal, borderColor: personaColor.teal },
	blue: { color: personaColor.blue, borderColor: personaColor.blue },
	purple: { color: personaColor.purple, borderColor: personaColor.purple },
	pink: { color: personaColor.pink, borderColor: personaColor.pink },
	gray: { color: personaColor.gray, borderColor: personaColor.gray },
}) satisfies Record<PersonaColor, unknown>

export const fill = stylex.create({
	brown: { backgroundColor: personaColor.brown },
	red: { backgroundColor: personaColor.red },
	orange: { backgroundColor: personaColor.orange },
	amber: { backgroundColor: personaColor.amber },
	green: { backgroundColor: personaColor.green },
	teal: { backgroundColor: personaColor.teal },
	blue: { backgroundColor: personaColor.blue },
	purple: { backgroundColor: personaColor.purple },
	pink: { backgroundColor: personaColor.pink },
	gray: { backgroundColor: personaColor.gray },
}) satisfies Record<PersonaColor, unknown>
