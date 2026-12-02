import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { PersonaAvatar, personaColors, personaShapes } from "../../../../src/kit/Persona.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "Shapes and colors",
	description: "Eight shapes in ten colors. A dozen agents stay apart by face alone, and every face reads at 16px.",
	order: 1,
}

const styles = stylex.create({
	grid: { display: "grid", gridTemplateColumns: "repeat(8, 32px)", gap: space.md, justifyContent: "center" },
})

export const ShapesAndColors = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.grid)).children(
		personaColors.flatMap((color) => personaShapes.map((shape) => PersonaAvatar(h, { persona: { shape, color }, size: "md" }).key(`${color}-${shape}`))),
	)
