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

/** Where each collaborator's cursor is at `tick`, and what they have selected. */
export const peersAt = (shapes: ReadonlyArray<Shape>, members: ReadonlyArray<BoardMember>, tick: number): ReadonlyArray<CanvasPeer> => {
	const marks = landmarks(shapes)
	return members.map((member, i) => {
		const name = member.name.split(" ")[0]!
		if (marks.length === 0) return { id: member.id, name, color: member.color, cursor: { x: 200 + i * 180, y: 120 + i * 60 }, selection: [] }
		// each person keeps their own pace and their own part of the board
		const t = tick + i * 5
		const stop = Math.floor(t / DWELL)
		const at = marks[(stop * (i + 2) + i * 3) % marks.length]!
		const phase = (t % DWELL) / DWELL
		const wobble = { x: Math.cos(t * 0.45 + i) * 18, y: Math.sin(t * 0.6 + i * 2) * 12 }
		const cursor = { x: Math.round(at.x + at.w * (0.55 + 0.1 * i) + wobble.x), y: Math.round(at.y + at.h * 0.6 + wobble.y) }
		return { id: member.id, name, color: member.color, cursor, selection: phase > 0.25 && phase < 0.85 ? [at.id] : [] }
	})
}
