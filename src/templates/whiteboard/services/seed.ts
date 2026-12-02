import { inFrame, type Shape } from "../../../canvas/Scene.ts"
import { sampleNow } from "../../shared/clock.ts"
import type { Board, BoardMember, BoardThread } from "../domain/Board.ts"

// The sample board: a mobile team's sprint 14 retro. Three sections of sticky notes, a release flow
// drawn as a flowchart whose connectors stay attached, a quick sketch, and the three people on it.

const ink = "#1E1E1E"
const font = (size: number, weight = 400, align: "left" | "center" = "left") => ({ family: "Inter", size, weight, lineHeight: 1.3, letterSpacing: 0, align })
const note = (id: string, x: number, y: number, text: string, color: string): Shape =>
	({ id, kind: "sticky", name: "Sticky", x, y, w: 180, h: 180, text, fills: [{ id: `${id}-f`, color }], font: font(17) })
const section = (id: string, name: string, x: number, y: number, w: number, h: number, notes: ReadonlyArray<Shape>) =>
	inFrame({ id, kind: "frame", name, x, y, w, h, fills: [{ id: `${id}-f`, color: "#FFFFFF" }], radius: 12 }, notes)

const green = "#B8F2C9", orange = "#FFD6A5", blue = "#B9DDFF", yellow = "#FFE58F", pink = "#FFC8DD"

const box = (id: string, name: string, x: number, y: number, w: number, h: number, text: string, kind: "rect" | "ellipse" = "rect", fill = "#FFFFFF"): ReadonlyArray<Shape> => [
	{ id, kind, name, parent: "flow", x, y, w, h, radius: kind === "rect" ? 10 : 0, fills: [{ id: `${id}-f`, color: fill }], strokes: [{ id: `${id}-s`, color: ink }], strokeWidth: 2 },
	{ id: `${id}-label`, kind: "text", name: "Label", parent: id, x: x + 8, y: y + h / 2 - 12, w: w - 16, h: 24, text, fills: [{ id: `${id}-label-f`, color: ink }], font: font(16, 500, "center") },
]
const link = (id: string, from: string, to: string, route: "straight" | "elbow" | "curved" = "elbow"): Shape =>
	({ id, kind: "arrow", name: "Connector", x: 0, y: 0, w: 0, h: 0, from: { x: 0, y: 0, shape: from }, to: { x: 0, y: 0, shape: to }, route, strokes: [{ id: `${id}-s`, color: ink }], strokeWidth: 2 })

const flowX = 0, flowY = 760
const flow: ReadonlyArray<Shape> = [
	{ id: "flow", kind: "frame", name: "Release flow", x: flowX, y: flowY, w: 1400, h: 420, fills: [{ id: "flow-f", color: "#FFFFFF" }], radius: 12 },
	...box("f-merge", "Merge", flowX + 60, flowY + 170, 180, 80, "Merge to main", "ellipse", "#E6F4EA"),
	...box("f-build", "Build", flowX + 340, flowY + 170, 180, 80, "Build and test"),
	...box("f-qa", "QA", flowX + 620, flowY + 60, 180, 80, "QA sign-off"),
	...box("f-fix", "Fix", flowX + 620, flowY + 280, 180, 80, "Fix and retry", "rect", "#FDECEA"),
	...box("f-ship", "Ship", flowX + 900, flowY + 60, 180, 80, "Staged rollout"),
	...box("f-done", "Done", flowX + 1160, flowY + 170, 180, 80, "100% of users", "ellipse", "#E6F4EA"),
	link("l1", "f-merge", "f-build"),
	link("l2", "f-build", "f-qa"),
	link("l3", "f-build", "f-fix"),
	link("l4", "f-fix", "f-merge", "curved"),
	link("l5", "f-qa", "f-ship"),
	link("l6", "f-ship", "f-done"),
]

const title: Shape = { id: "title", kind: "text", name: "Title", x: 0, y: -210, w: 900, h: 52, text: "Sprint 14 retro — Habit app", fills: [{ id: "title-f", color: ink }], font: font(40, 700) }
const subtitle: Shape = { id: "subtitle", kind: "text", name: "Subtitle", x: 0, y: -146, w: 900, h: 28, text: "Add notes to each section. Vote with a dot. 20 minutes.", fills: [{ id: "subtitle-f", color: "#5E6470" }], font: font(20) }

const sketch: Shape = {
	id: "sketch", kind: "draw", name: "Drawing", x: 1500, y: 90, w: 200, h: 120,
	points: [[0, 100], [30, 60], [60, 80], [90, 30], [120, 50], [150, 10], [200, 0]],
	strokes: [{ id: "sketch-s", color: "#E5484D" }], strokeWidth: 4,
}
const sketchLabel: Shape = { id: "sketch-label", kind: "text", name: "Text", x: 1500, y: 230, w: 300, h: 24, text: "Crash-free sessions, up and to the right", fills: [{ id: "sketch-label-f", color: "#E5484D" }], font: font(16, 500) }

const shapes: ReadonlyArray<Shape> = [
	title, subtitle,
	...section("well", "Went well", 0, 0, 640, 520, [
		note("w1", 30, 40, "Release train left on time", green),
		note("w2", 230, 40, "Pairing on the streak logic", green),
		note("w3", 430, 40, "Fewer pages at night", green),
		note("w4", 30, 240, "Design review before build", green),
	]),
	...section("improve", "To improve", 700, 0, 640, 520, [
		note("i1", 30, 40, "Flaky checkout tests", orange),
		note("i2", 230, 40, "Too many meetings on Tuesday", orange),
		note("i3", 30, 240, "Specs changed after handoff", pink),
	]),
	...section("actions", "Actions", 1420, 400, 460, 260, [
		note("a1", 30, 40, "Quarantine flaky tests — Tom", blue),
		note("a2", 250, 40, "Freeze specs at handoff — Priya", yellow),
	]),
	sketch, sketchLabel,
	...flow,
]

export const members: ReadonlyArray<BoardMember> = [
	{ id: "priya", name: "Priya Raman", kind: "person", color: "#E5484D" },
	{ id: "tom", name: "Tom Okafor", kind: "person", color: "#30A46C" },
	{ id: "leah", name: "Leah Brandt", kind: "person", color: "#8E4EC6" },
]
export const me: BoardMember = { id: "alex", name: "Alex Kim", kind: "person", color: "#0090FF" }

const minutesAgo = (n: number) => new Date(Date.parse(sampleNow) - n * 60_000).toISOString()
const person = (m: BoardMember) => ({ id: m.id, name: m.name, kind: m.kind })

const threads: ReadonlyArray<BoardThread> = [
	{ id: "t-flaky", x: 900, y: 60, shape: "i1", comments: [
		{ id: "c1", actor: person(members[1]!), body: "Three of the five failures were the same date test.", at: minutesAgo(12) },
	] },
	{ id: "t-rollout", x: 1100, y: 840, shape: "f-ship", comments: [
		{ id: "c2", actor: person(members[2]!), body: "Should staged rollout start at 5% or 10%?", at: minutesAgo(6) },
	] },
]

export const seedBoard: Board = { id: "retro", name: "Sprint 14 retro", team: "Mobile", shapes, threads, members, me }
