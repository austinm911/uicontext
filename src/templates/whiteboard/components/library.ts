import { Schema } from "effect"
import { type Box, union } from "../../../canvas/Geometry.ts"
import { boundsOf, indexScene, Shape, topmost } from "../../../canvas/Scene.ts"
import { sketchFonts } from "../../../canvas/Sketch.ts"

// The Library: sets of reusable shapes people drop onto the board, and their own saved pieces. An
// item is shapes drawn around (0, 0); placing it copies them with new ids, centred where asked, with
// labels and arrows still attached to the copies.

export const LibraryItem = Schema.Struct({ id: Schema.String, name: Schema.String, shapes: Schema.Array(Shape) })
export type LibraryItem = typeof LibraryItem.Type

export const LibrarySet = Schema.Struct({ id: Schema.String, name: Schema.String, items: Schema.Array(LibraryItem) })
export type LibrarySet = typeof LibrarySet.Type

const ink = "#1E1E1E"
const hand = sketchFonts.hand
const label = (id: string, parent: string, x: number, y: number, w: number, text: string, size = 18): Shape =>
	({ id, kind: "text", name: "Label", parent, x, y, w, h: Math.ceil(size * 1.3), text, fills: [{ id: `${id}-f`, color: ink }], font: { family: hand, size, weight: 400, lineHeight: 1.3, letterSpacing: 0, align: "center" } })
const outline = (id: string, kind: "rect" | "ellipse" | "diamond", w: number, h: number, fill: string | null, extra: Partial<Shape> = {}): Shape =>
	({ id, kind, name: kind === "rect" ? "Rectangle" : kind === "ellipse" ? "Ellipse" : "Diamond", x: 0, y: 0, w, h, radius: kind === "rect" ? 12 : 0, fills: fill === null ? [] : [{ id: `${id}-f`, color: fill }], strokes: [{ id: `${id}-s`, color: ink }], strokeWidth: 2, ...(fill !== null && { fillStyle: "hachure" as const }), ...extra })
const note = (id: string, color: string, text: string): Shape =>
	({ id, kind: "sticky", name: "Sticky note", x: 0, y: 0, w: 180, h: 180, text, fills: [{ id: `${id}-f`, color }], font: { family: hand, size: 20, weight: 400, lineHeight: 1.35, letterSpacing: 0, align: "center" } })

export const librarySets: ReadonlyArray<LibrarySet> = [
	{
		id: "flowchart", name: "Flowchart", items: [
			{ id: "start", name: "Start or end", shapes: [outline("a", "ellipse", 180, 80, "#B2F2BB"), label("t", "a", 10, 28, 160, "Start")] },
			{ id: "step", name: "Step", shapes: [outline("a", "rect", 180, 80, "#A5D8FF"), label("t", "a", 10, 28, 160, "Step")] },
			{ id: "decision", name: "Decision", shapes: [outline("a", "diamond", 180, 120, "#FFEC99"), label("t", "a", 20, 48, 140, "Yes or no?")] },
			{ id: "note", name: "Annotation", shapes: [{ id: "a", kind: "text", name: "Text", x: 0, y: 0, w: 200, h: 26, text: "Why this step?", fills: [{ id: "a-f", color: "#868E96" }], font: { family: hand, size: 20, weight: 400, lineHeight: 1.3, letterSpacing: 0, align: "left" } }] },
		],
	},
	{
		id: "retro", name: "Retro", items: [
			{ id: "well", name: "Went well", shapes: [note("a", "#B2F2BB", "Went well")] },
			{ id: "improve", name: "To improve", shapes: [note("a", "#FFD8A8", "To improve")] },
			{ id: "action", name: "Action item", shapes: [note("a", "#A5D8FF", "Action: owner, date")] },
			{ id: "vote", name: "Vote dot", shapes: [{ ...outline("a", "ellipse", 28, 28, "#E03131", { fillStyle: "solid" }), strokes: [] }] },
		],
	},
	{
		id: "wireframe", name: "Wireframe", items: [
			{ id: "button", name: "Button", shapes: [outline("a", "rect", 160, 48, null), label("t", "a", 8, 12, 144, "Continue")] },
			{ id: "field", name: "Text field", shapes: [outline("a", "rect", 280, 48, null, { radius: 8 }), { ...label("t", "a", 14, 12, 252, "Email", 18), font: { family: hand, size: 18, weight: 400, lineHeight: 1.3, letterSpacing: 0, align: "left" }, fills: [{ id: "t-f", color: "#868E96" }] }] },
			{ id: "image", name: "Image", shapes: [outline("a", "rect", 200, 140, null, { radius: 4 }), { id: "x1", kind: "line", name: "Line", x: 0, y: 0, w: 0, h: 0, from: { x: 0, y: 0 }, to: { x: 200, y: 140 }, strokes: [{ id: "x1-s", color: ink }], strokeWidth: 2 }, { id: "x2", kind: "line", name: "Line", x: 0, y: 0, w: 0, h: 0, from: { x: 200, y: 0 }, to: { x: 0, y: 140 }, strokes: [{ id: "x2-s", color: ink }], strokeWidth: 2 }] },
			{ id: "avatar", name: "Avatar", shapes: [outline("a", "ellipse", 64, 64, null)] },
			{ id: "phone", name: "Phone screen", shapes: [{ id: "a", kind: "frame", name: "Screen", x: 0, y: 0, w: 320, h: 560, fills: [{ id: "a-f", color: "#FFFFFF" }], radius: 24 }] },
		],
	},
]

/** The box an item's shapes cover. */
export const itemBounds = (shapes: ReadonlyArray<Shape>): Box => {
	const index = indexScene(shapes)
	return union((index.children.get(null) ?? []).map((s) => boundsOf(index, s))) ?? { x: 0, y: 0, w: 0, h: 0 }
}

/** Copies of shapes with fresh ids, moved so their middle sits at `at`; attachments follow the copies. */
export const placeShapes = (shapes: ReadonlyArray<Shape>, at: { readonly x: number; readonly y: number }, newId: (n: number) => string): ReadonlyArray<Shape> => {
	const b = itemBounds(shapes)
	const dx = Math.round(at.x - (b.x + b.w / 2)), dy = Math.round(at.y - (b.y + b.h / 2))
	const ids = new Map(shapes.map((s, i) => [s.id, newId(i)]))
	const end = (p: Shape["from"]) => p === undefined ? undefined : { x: p.x + dx, y: p.y + dy, ...(p.shape !== undefined && { shape: ids.get(p.shape) ?? p.shape }) }
	return shapes.map((s) => ({
		...s,
		id: ids.get(s.id)!,
		x: s.x + dx,
		y: s.y + dy,
		parent: s.parent === undefined || s.parent === null ? null : ids.get(s.parent) ?? null,
		...(s.from !== undefined && { from: end(s.from)! }),
		...(s.to !== undefined && { to: end(s.to)! }),
	}))
}

/** The selection as a library item: the shapes and what's inside them, moved to start at (0, 0). */
export const itemFrom = (shapes: ReadonlyArray<Shape>, selection: ReadonlyArray<string>, id: string, name: string): LibraryItem | null => {
	const index = indexScene(shapes)
	const roots = new Set(topmost(index, selection))
	if (roots.size === 0) return null
	const inside = (s: Shape): boolean => roots.has(s.id) || (s.parent !== undefined && s.parent !== null && index.byId.has(s.parent) && inside(index.byId.get(s.parent)!))
	const picked = shapes.filter(inside).map((s) => (roots.has(s.id) ? { ...s, parent: null } : s))
	const b = itemBounds(picked)
	return { id, name, shapes: placeShapes(picked, { x: b.w / 2, y: b.h / 2 }, (n) => `${id}-${n}`) }
}
