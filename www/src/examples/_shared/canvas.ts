import { inFrame, type Shape } from "../../../../src/canvas/Scene.ts"

// Sample scenes the canvas examples share: two screens of a habit tracker, and a retro board.

const ink = "#18181B"
const font = (size: number, weight = 400) => ({ family: "Inter", size, weight, lineHeight: 1.35, letterSpacing: 0, align: "left" as const })
const fill = (id: string, color: string) => [{ id: `${id}-fill`, color }]

const welcome: ReadonlyArray<Shape> = inFrame(
	{ id: "welcome", kind: "frame", name: "Onboarding / 1 Welcome", x: 0, y: 0, w: 390, h: 844, fills: fill("welcome", "#FFFFFF"), clip: true }, [
	{ id: "welcome-art", kind: "ellipse", name: "Sun", parent: "welcome", x: 95, y: 150, w: 200, h: 200, fills: fill("welcome-art", "#FFD166") },
	{ id: "welcome-title", kind: "text", name: "Title", parent: "welcome", x: 32, y: 420, w: 326, h: 88, text: "Small steps,\nevery day", fills: fill("welcome-title", ink), font: font(32, 700) },
	{ id: "welcome-body", kind: "text", name: "Body", parent: "welcome", x: 32, y: 524, w: 326, h: 44, text: "Track three habits and watch your streaks grow.", fills: fill("welcome-body", "#5C5C66"), font: font(15) },
	{ id: "welcome-cta", kind: "rect", name: "Button", parent: "welcome", x: 32, y: 724, w: 326, h: 52, radius: 14, fills: fill("welcome-cta", "#3D5AFE") },
	{ id: "welcome-cta-label", kind: "text", name: "Get started", parent: "welcome", x: 32, y: 739, w: 326, h: 22, text: "Get started", fills: fill("welcome-cta-label", "#FFFFFF"), font: { ...font(16, 600), align: "center" } },
])

const home: ReadonlyArray<Shape> = inFrame({ id: "home", kind: "frame", name: "Home — light", x: 470, y: 0, w: 390, h: 844, fills: fill("home", "#F6F6F8"), clip: true }, [
	{ id: "home-title", kind: "text", name: "Today", parent: "home", x: 24, y: 72, w: 200, h: 40, text: "Today", fills: fill("home-title", ink), font: font(30, 700) },
	{ id: "home-card-1", kind: "rect", name: "Habit card", parent: "home", x: 24, y: 136, w: 342, h: 88, radius: 16, fills: fill("home-card-1", "#FFFFFF"),
		effects: [{ id: "home-card-1-shadow", kind: "drop-shadow", x: 0, y: 2, blur: 8, spread: 0, color: "#0000001A" }] },
	{ id: "home-card-2", kind: "rect", name: "Habit card", parent: "home", x: 24, y: 240, w: 342, h: 88, radius: 16, fills: fill("home-card-2", "#FFFFFF"),
		effects: [{ id: "home-card-2-shadow", kind: "drop-shadow", x: 0, y: 2, blur: 8, spread: 0, color: "#0000001A" }] },
	{ id: "home-card-3", kind: "rect", name: "Habit card", parent: "home", x: 24, y: 344, w: 342, h: 88, radius: 16, fills: fill("home-card-3", "#FFFFFF"),
		effects: [{ id: "home-card-3-shadow", kind: "drop-shadow", x: 0, y: 2, blur: 8, spread: 0, color: "#0000001A" }] },
])

export const habitScreens: ReadonlyArray<Shape> = [...welcome, ...home]

const note = (id: string, x: number, y: number, text: string, color: string, parent: string): Shape =>
	({ id, kind: "sticky", name: "Sticky", parent, x, y, w: 180, h: 180, text, fills: fill(id, color), font: font(17) })

export const retroBoard: ReadonlyArray<Shape> = [
	...inFrame({ id: "went-well", kind: "frame", name: "Went well", x: 0, y: 0, w: 640, h: 460, fills: fill("went-well", "#FFFFFF"), clip: true }, [
	note("n1", 32, 40, "Release train left on time", "#B8F2C9", "went-well"),
	note("n2", 232, 40, "Pairing on the importer", "#B8F2C9", "went-well"),
	note("n3", 432, 40, "Fewer pages at night", "#B8F2C9", "went-well"),
	]),
	...inFrame({ id: "to-change", kind: "frame", name: "To change", x: 720, y: 0, w: 640, h: 460, fills: fill("to-change", "#FFFFFF"), clip: true }, [
	note("n4", 32, 40, "Flaky checkout tests", "#FFD6A5", "to-change"),
	note("n5", 232, 40, "Too many meetings on Tuesday", "#FFD6A5", "to-change"),
	]),
	{ id: "a1", kind: "arrow", name: "Arrow", x: 0, y: 0, w: 0, h: 0, from: { x: 0, y: 0, shape: "n3" }, to: { x: 0, y: 0, shape: "n4" }, route: "curved",
		strokes: [{ id: "a1-s", color: ink }], strokeWidth: 2 },
]
