import type { Shape } from "../../../canvas/Scene.ts"
import { sketchFonts } from "../../../canvas/Sketch.ts"

// "Make this a diagram": a short description becomes a flowchart of shapes joined by bound arrows.
// Write steps joined by arrows, one chain per line; a step that ends in "?" is a decision, and
// "yes:" or "no:" before a step labels the arrow into it.
//
//   Open the app -> Signed in? -> yes: Home feed
//   Signed in? -> no: Sign up -> Verify email -> Home feed
//
// Steps with the same words are one step, so chains join up. The layout is layered left to right by
// each step's longest path from the start; arrows that go back loop around as curves. It's pure and
// deterministic: the same words always draw the same diagram, which the board previews before
// anyone accepts it.

export interface DiagramStep {
	readonly key: string
	readonly text: string
	readonly decision: boolean
}

export interface DiagramLink {
	readonly from: string
	readonly to: string
	readonly label: string
}

export interface Diagram {
	readonly steps: ReadonlyArray<DiagramStep>
	readonly links: ReadonlyArray<DiagramLink>
}

const splitter = /\s*(?:->|→|=>|\bthen\b|;)\s*/iu

const tidy = (text: string) => {
	const t = text.trim().replace(/\s+/gu, " ").replace(/[.,]+$/u, "")
	return t.length === 0 ? t : t[0]!.toUpperCase() + t.slice(1)
}

/** The steps and links a description names. */
export const parseDiagram = (description: string): Diagram => {
	const steps = new Map<string, DiagramStep>()
	const links: Array<DiagramLink> = []
	const seen = new Set<string>()
	const chains = description.split(/\n+/u).map((line) => line.trim()).filter((line) => line !== "")
	// a single sentence-y line with no arrows reads as steps in order
	const lines = chains.length === 1 && !splitter.test(chains[0]!) ? [chains[0]!.split(/\.\s+|,\s*/u).join(" -> ")] : chains
	for (const line of lines) {
		let previous: string | null = null
		for (const raw of line.split(splitter)) {
			if (raw.trim() === "") continue
			const labelled = /^(yes|no|ok|fail|pass|else|error|done)\s*[:,-]\s*(.+)$/iu.exec(raw.trim())
			const label = labelled === null ? "" : labelled[1]!.toLowerCase()
			const text = tidy(labelled === null ? raw : labelled[2]!)
			if (text === "") continue
			const key = text.toLowerCase().replace(/\?$/u, "")
			if (!steps.has(key)) steps.set(key, { key, text, decision: text.endsWith("?") })
			if (previous !== null && previous !== key) {
				const id = `${previous}→${key}`
				if (!seen.has(id)) {
					seen.add(id)
					links.push({ from: previous, to: key, label })
				}
			}
			previous = key
		}
	}
	return { steps: [...steps.values()], links }
}

/** Each step's column: its longest distance from a start, ignoring the links that loop back. */
const layers = (diagram: Diagram) => {
	const order = diagram.steps.map((s) => s.key)
	const forward = diagram.links.filter((l) => order.indexOf(l.from) < order.indexOf(l.to))
	const depth = new Map<string, number>(order.map((k) => [k, 0]))
	// relax in step order: the links point forward in it, so one pass per step settles it
	for (let pass = 0; pass < order.length; pass++) {
		for (const l of forward) depth.set(l.to, Math.max(depth.get(l.to)!, depth.get(l.from)! + 1))
	}
	return depth
}

export interface DiagramStyle {
	readonly sketch: boolean
	readonly stroke: string
}

const W = 190, H = 84, GAP_X = 110, GAP_Y = 64

const fills = { start: "#D3F9D8", step: "#DBE4FF", decision: "#FFF3BF", end: "#FFE3E3" } as const

/**
 * The shapes of a diagram, with its top-left at `origin`. Ids start with `prefix`. Arrows are bound to
 * the shapes they join, so moving a step keeps them attached.
 */
export const diagramShapes = (diagram: Diagram, origin: { readonly x: number; readonly y: number }, prefix: string, style: DiagramStyle): ReadonlyArray<Shape> => {
	if (diagram.steps.length === 0) return []
	const depth = layers(diagram)
	const columns = new Map<number, Array<DiagramStep>>()
	for (const step of diagram.steps) {
		const d = depth.get(step.key)!
		columns.set(d, [...(columns.get(d) ?? []), step])
	}
	const tallest = Math.max(...[...columns.values()].map((c) => c.length))
	const outgoing = (key: string) => diagram.links.filter((l) => l.from === key).length
	const incoming = (key: string) => diagram.links.filter((l) => l.to === key).length
	const ids = new Map<string, string>()
	const shapes: Array<Shape> = []
	const family = style.sketch ? sketchFonts.hand : sketchFonts.sans
	diagram.steps.forEach((step, i) => ids.set(step.key, `${prefix}-s${i}`))
	for (const [d, column] of [...columns.entries()].sort((a, b) => a[0] - b[0])) {
		column.forEach((step, row) => {
			const id = ids.get(step.key)!
			// columns centre on the tallest one
			const y = origin.y + (row + (tallest - column.length) / 2) * (H + GAP_Y)
			const x = origin.x + d * (W + GAP_X)
			const terminal = !step.decision && (incoming(step.key) === 0 || outgoing(step.key) === 0)
			const kind = step.decision ? "diamond" : terminal ? "ellipse" : "rect"
			const fill = step.decision ? fills.decision : incoming(step.key) === 0 ? fills.start : outgoing(step.key) === 0 ? fills.end : fills.step
			const h = step.decision ? H + 30 : H
			shapes.push({
				id, kind, name: step.text, x, y: y - (h - H) / 2, w: W, h, radius: kind === "rect" ? 14 : 0,
				fills: [{ id: `${id}-f`, color: fill }], strokes: [{ id: `${id}-s`, color: style.stroke }], strokeWidth: 2,
				...(style.sketch && { fillStyle: "hachure" as const }),
			})
			shapes.push({
				id: `${id}-t`, kind: "text", name: "Label", parent: id, x: x + 14, y: y + H / 2 - 13, w: W - 28, h: 26,
				text: step.text, fills: [{ id: `${id}-t-f`, color: style.stroke }],
				font: { family, size: step.text.length > 22 ? 15 : 18, weight: 500, lineHeight: 1.3, letterSpacing: 0, align: "center" },
			})
		})
	}
	const order = diagram.steps.map((s) => s.key)
	diagram.links.forEach((link, i) => {
		const back = order.indexOf(link.to) <= order.indexOf(link.from) || depth.get(link.to)! <= depth.get(link.from)!
		const id = `${prefix}-a${i}`
		shapes.push({
			id, kind: "arrow", name: "Arrow", x: 0, y: 0, w: 0, h: 0,
			from: { x: 0, y: 0, shape: ids.get(link.from)! }, to: { x: 0, y: 0, shape: ids.get(link.to)! },
			route: back ? "curved" : "elbow", strokes: [{ id: `${id}-s`, color: style.stroke }], strokeWidth: 2,
			...(back && { dash: "dashed" as const }),
			...(link.label !== "" && { text: link.label, font: { family, size: 15, weight: 400, lineHeight: 1.25, letterSpacing: 0, align: "center" } }),
		})
	})
	return shapes
}

/** What a diagram adds, in words: "5 shapes and 5 arrows". */
export const diagramSummary = (diagram: Diagram) => {
	const count = (n: number, one: string, many: string) => `${new Intl.NumberFormat("en-US").format(n)} ${n === 1 ? one : many}`
	return `${count(diagram.steps.length, "shape", "shapes")} and ${count(diagram.links.length, "arrow", "arrows")}`
}

/** Starting points people can pick instead of typing. */
export const diagramExamples: ReadonlyArray<{ readonly label: string; readonly text: string }> = [
	{ label: "Sign-up flow", text: "Open the app -> Signed in? -> yes: Home feed\nSigned in? -> no: Sign up -> Verify email -> Code correct? -> yes: Home feed\nCode correct? -> no: Resend code -> Verify email" },
	{ label: "Release train", text: "Merge to main -> Build and test -> Tests pass? -> yes: Staged rollout -> 100% of users\nTests pass? -> no: Fix and retry -> Build and test" },
	{ label: "Support ticket", text: "Ticket opened -> Triage -> Bug? -> yes: File an issue -> Reply with a fix\nBug? -> no: Answer from the help center -> Reply with a fix -> Close the ticket" },
]
