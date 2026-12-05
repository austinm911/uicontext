import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { canRedo, canUndo, commit, type Edit, emptyHistory, redo, SceneHistory, undo } from "../../../../src/canvas/History.ts"
import { alignChanges, moveChanges, Shape } from "../../../../src/canvas/Scene.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, motion, space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "Move, align and undo",
	description: "Each button commits a change to a scene in the Model. Undo and Redo walk its history.",
	order: 1,
	uses: "button",
}

const start: ReadonlyArray<Shape> = [
	{ id: "a", kind: "rect", name: "A", x: 16, y: 40, w: 72, h: 48 },
	{ id: "b", kind: "rect", name: "B", x: 112, y: 16, w: 72, h: 72 },
	{ id: "c", kind: "rect", name: "C", x: 208, y: 64, w: 72, h: 40 },
]
const ids = start.map((s) => s.id)

const Message = UiSchema.TaggedEnum({ ClickedNudge: {}, ClickedAlign: {}, ClickedUndo: {}, ClickedRedo: {} })

const styles = stylex.create({
	frame: { display: "grid", gap: space.lg, inlineSize: "min(100%, 22rem)" },
	stage: { position: "relative", blockSize: 128, borderRadius: corner.card, backgroundColor: color.raised, overflow: "hidden" },
	shape: {
		position: "absolute",
		// world coordinates run left to right in either direction
		top: 0,
		left: 0,
		display: "grid",
		placeItems: "center",
		borderRadius: corner.control,
		backgroundColor: color.accent,
		color: color.accentFg,
		fontSize: font.sm,
		fontWeight: 600,
		transitionProperty: "transform",
		transitionDuration: motion.move,
		transitionTimingFunction: motion.easeOut,
	},
	row: { display: "flex", flexWrap: "wrap", gap: space.sm },
	steps: { margin: 0, color: color.muted, fontSize: font.sm },
})

const place = stylex.create({ at: (x: number, y: number, w: number, h: number) => ({ transform: `translate(${x}px, ${y}px)`, inlineSize: w, blockSize: h }) })

export const CanvasModelDemo = Html.component({
	name: "CanvasModelDemo",
	model: Schema.Struct({ shapes: Schema.Array(Shape), selection: Schema.Array(Schema.String), history: SceneHistory }),
	message: Message,
}).make({
	init: (): Edit => ({ shapes: start, selection: ids, history: emptyHistory }),
	update: {
		ClickedNudge: ($) => $.evolve(commit($.model, [moveChanges($.model.shapes, ["a"], 16, 0)])),
		ClickedAlign: ($) => $.evolve(commit($.model, alignChanges($.model.shapes, ids, "top"))),
		ClickedUndo: ($) => $.evolve(undo($.model)),
		ClickedRedo: ($) => $.evolve(redo($.model)),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			h.div.attrs({ role: "img", "aria-label": model.shapes.map((s) => `${s.name} at ${s.x}, ${s.y}`).join("; "), ...sx(styles.stage) }).children(
				model.shapes.map((s) => h.div.key(s.id).attrs({ "aria-hidden": "true", ...sx(styles.shape, place.at(s.x, s.y, s.w, s.h)) }).children(s.name)),
			),
			h.div.attrs(sx(styles.row)).children(
				Button(h, { size: "sm" }).on("click", Message.ClickedNudge()).children("Nudge A right"),
				Button(h, { size: "sm" }).on("click", Message.ClickedAlign()).children("Align tops"),
				Button(h, { size: "sm", emphasis: "ghost" }).disabled(!canUndo(model.history)).on("click", Message.ClickedUndo()).children("Undo"),
				Button(h, { size: "sm", emphasis: "ghost" }).disabled(!canRedo(model.history)).on("click", Message.ClickedRedo()).children("Redo"),
			),
			h.p.attrs({ role: "status", ...sx(styles.steps) }).children(`${model.history.past.length} to undo · ${model.history.future.length} to redo`),
		),
})
