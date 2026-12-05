import type { CanvasPeer } from "../../../canvas/Viewport.ts"
import type { Shape } from "../../../canvas/Scene.ts"
import type { BoardMember } from "../domain/Board.ts"

// The people on the board, played back from a script so the sample feels alive and stays the same on
// every run: each collaborator drifts between the notes and shapes they're working on, pauses there
// with it selected, then moves on. Swap this for your presence channel: it only has to produce a
// `CanvasPeer` per person.

const DWELL = 14

const landmarks = (shapes: ReadonlyArray<Shape>) =>
	shapes.filter((s) => s.kind === "sticky" || s.kind === "rect" || s.kind === "ellipse" || s.kind === "diamond" || s.kind === "image")

type Box = { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
const hits = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/**
 * What a cursor or a pin must never cover: every note, shape and line of text, and each frame's name
 * above it. Words are what people read on a board, so marks sit in the space around them.
 */
export const obstacles = (shapes: ReadonlyArray<Shape>): ReadonlyArray<Box> => shapes.flatMap((s): ReadonlyArray<Box> =>
	s.kind === "frame" ? [{ x: s.x, y: s.y - 32, w: s.w, h: 32 }]
	: s.kind === "text" || landmarks([s]).length > 0 ? [{ x: s.x, y: s.y, w: s.w, h: s.h }]
	: [])

/** How much board a cursor and its name take, at half size: the smallest zoom the board opens at. */
export const cursorBox = (cursor: { readonly x: number; readonly y: number }, name: string): Box =>
	({ x: cursor.x - 8, y: cursor.y - 8, w: (40 + 8 * name.length) * 2, h: 40 * 2 })

const WOBBLE = { x: 6, y: 4 }
const GAP = 16

/** A spot beside `at` (right, below, left, above) where the cursor and its name cover nothing. */
const besideOf = (at: Shape, name: string, blocked: ReadonlyArray<Box>) => {
	const size = cursorBox({ x: 0, y: 0 }, name)
	const spots = [
		{ x: at.x + at.w + GAP, y: at.y + at.h / 2 },
		{ x: at.x + at.w / 2, y: at.y + at.h + GAP },
		{ x: at.x - GAP - size.w, y: at.y + at.h / 2 },
		{ x: at.x + at.w / 2, y: at.y - GAP - size.h },
	]
	return spots.find((p) => {
		const box = cursorBox(p, name)
		const reach = { x: box.x - WOBBLE.x, y: box.y - WOBBLE.y, w: box.w + WOBBLE.x * 2, h: box.h + WOBBLE.y * 2 }
		return !blocked.some((b) => hits(reach, b))
	})
}

/** Where each collaborator's cursor is at `tick`, and what they have selected. */
export const peersAt = (shapes: ReadonlyArray<Shape>, members: ReadonlyArray<BoardMember>, tick: number): ReadonlyArray<CanvasPeer> => {
	const marks = landmarks(shapes).filter((s) => s.w >= 60 && s.h >= 40)
	const blocked = obstacles(shapes)
	return members.map((member, i) => {
		const name = member.name.split(" ")[0]!
		const idle = { id: member.id, name, color: member.color, cursor: { x: -240, y: -240 - i * 90 }, selection: [] }
		if (marks.length === 0) return idle
		// each person keeps their own pace and their own part of the board, beside what they're on
		const t = tick + i * 5
		const stop = Math.floor(t / DWELL)
		const phase = (t % DWELL) / DWELL
		for (let k = 0; k < marks.length; k++) {
			const at = marks[(stop * (i + 2) + i * 3 + k) % marks.length]!
			const spot = besideOf(at, name, blocked)
			if (spot === undefined) continue
			const cursor = { x: Math.round(spot.x + Math.cos(t * 0.45 + i) * WOBBLE.x), y: Math.round(spot.y + Math.sin(t * 0.6 + i * 2) * WOBBLE.y) }
			return { id: member.id, name, color: member.color, cursor, selection: phase > 0.25 && phase < 0.85 ? [at.id] : [] }
		}
		return idle
	})
}
