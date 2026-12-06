import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { answerCanvas, CanvasState, canvasState } from "../../../../src/canvas/Editor.ts"
import { inFrame, type Shape } from "../../../../src/canvas/Scene.ts"
import { type CanvasPeer, type CanvasPin, CanvasTool, CanvasViewport, CanvasViewportEvents } from "../../../../src/canvas/Viewport.ts"
import { sx } from "../../../../src/Sx.ts"
import { corner } from "../../../../src/tokens.stylex.ts"
import { aleksandra, christopher, germanLabel, j, longTitle, longUrl, xiuying } from "../_shared/worst-data.ts"

// A file that strains the canvas: a frame titled with a sentence and one with nowhere to break,
// text in Arabic and Chinese, a sticky full of a link, a frame of 2,000 shapes, a shape a million
// units away and one half a unit wide, collaborators with long names, and a thread of 1,284 comments.
const styles = stylex.create({ stage: { blockSize: 560, inlineSize: "100%", borderRadius: corner.card, overflow: "hidden" } })

const ink = "#18181B"
const font = (size: number, weight = 400, align: "left" | "center" | "right" = "left") => ({ family: "Inter", size, weight, lineHeight: 1.35, letterSpacing: 0, align })
const fill = (id: string, color: string) => [{ id: `${id}-fill`, color }]

const screen: ReadonlyArray<Shape> = inFrame({ id: "screen", kind: "frame", name: longTitle, x: 0, y: 0, w: 390, h: 844, fills: fill("screen", "#FFFFFF"), clip: true }, [
	{ id: "title", kind: "text", name: "عنوان", x: 24, y: 72, w: 342, h: 80, text: "مرحبًا بك في مساحة العمل الخاصة بفريق التصميم", fills: fill("title", ink), font: font(28, 700, "right") },
	{ id: "zh", kind: "text", name: "说明", x: 24, y: 180, w: 342, h: 60, text: "每天进步一点点，坚持记录你的三个习惯。", fills: fill("zh", "#5C5C66"), font: font(16) },
	{ id: "unbroken", kind: "text", name: germanLabel, x: 24, y: 260, w: 120, h: 40, text: `${germanLabel}überschrift`, fills: fill("unbroken", ink), font: font(18, 600) },
	{ id: "sliver", kind: "rect", name: "Hairline", x: 24, y: 320, w: 0.5, h: 400, fills: fill("sliver", "#E5484D") },
])

const german: ReadonlyArray<Shape> = inFrame({ id: "german", kind: "frame", name: `${germanLabel}bildschirm`, x: 470, y: 0, w: 390, h: 844, fills: fill("german", "#F6F6F8"), clip: true }, [
	{ id: "note", kind: "sticky", name: "Sticky", x: 24, y: 24, w: 180, h: 180, text: longUrl, fills: fill("note", "#FFE58F"), font: font(17) },
	{ id: "emoji", kind: "sticky", name: "Sticky", x: 186, y: 24, w: 180, h: 180, text: "🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥", fills: fill("emoji", "#FFC8DD"), font: font(17) },
	{ id: "x", kind: "text", name: "x", x: 24, y: 240, w: 12, h: 24, text: "x", fills: fill("x", ink), font: font(16) },
])

const grid: ReadonlyArray<Shape> = inFrame({ id: "grid", kind: "frame", name: "2,000 shapes", x: 0, y: 1000, w: 2000, h: 1000, fills: fill("grid", "#FFFFFF") },
	Array.from({ length: 2000 }, (_, i): Shape => ({
		id: `cell-${i}`, kind: i % 3 === 0 ? "ellipse" : "rect", name: `Cell ${i + 1}`, x: (i % 50) * 40 + 4, y: Math.floor(i / 50) * 25 + 4, w: 32, h: 17,
		fills: fill(`cell-${i}`, ["#3D5AFE", "#FFD166", "#30A46C", "#E5484D"][i % 4]!),
	})))

const faraway: Shape = { id: "far", kind: "rect", name: "Lost rectangle", x: 1_000_000, y: -1_000_000, w: 200, h: 120, fills: fill("far", "#8E4EC6") }

const shapes: ReadonlyArray<Shape> = [...screen, ...german, ...grid, faraway]

const peers: ReadonlyArray<CanvasPeer> = [
	{ id: "aleksandra", name: aleksandra.name, color: "#E5484D", cursor: { x: 640, y: 300 }, selection: ["note"] },
	{ id: "christopher", name: christopher.name, color: "#30A46C", cursor: { x: 250, y: 560 }, selection: ["title"] },
	{ id: "xiuying", name: xiuying.name, color: "#0090FF", cursor: { x: 380, y: 120 } },
	{ id: "j", name: j.name, color: "#F76B15", cursor: null },
]

const pins: ReadonlyArray<CanvasPin> = [
	{ id: "long", x: 820, y: 250, author: christopher.name, color: "#30A46C", count: 1284, preview: longTitle },
	{ id: "rtl", x: 330, y: 430, author: "ليلى حداد", count: 1, preview: "هل يمكن تقليل المسافة؟", resolved: true },
	{ id: "none", x: 120, y: 700, author: j.name, count: 0 },
]

const Message = UiSchema.TaggedEnum({ RequestedCanvas: { event: CanvasViewportEvents } })

const toolOf = Schema.decodeUnknownSync(CanvasTool)

export const CanvasWorstCase = Html.component({
	name: "CanvasWorstCase",
	model: Schema.Struct({ canvas: CanvasState, open: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ canvas: { ...canvasState(shapes), selection: ["title", "zh", "unbroken", "note"] }, open: "long" }),
	update: {
		RequestedCanvas: ($, { event }) =>
			event._tag === "RequestedOpenPin" ? $.evolve({ open: event.id }) : $.evolve({ canvas: (canvas) => answerCanvas(canvas, event, "copy") }),
	},
	view: (h, { canvas, open }) =>
		h.div.attrs(sx(styles.stage)).children(CanvasViewport(h, {
			props: {
				label: longTitle,
				shapes: canvas.shapes,
				selection: canvas.selection,
				tool: toolOf(canvas.tool),
				peers,
				pins,
				activePin: open,
				minimap: true,
				agentId: "canvas-worst-case",
			},
			onEmit: (event) => Message.RequestedCanvas({ event }),
		})),
})

export const example = { title: "Worst case", stage: "fill" }
