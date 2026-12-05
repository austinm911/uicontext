import { Query } from "effect/ui"
import { Schema } from "effect"
import { Shape } from "../../../canvas/Scene.ts"
import { FileVersion } from "../../../canvas/VersionHistory.ts"
import { CanvasWire } from "../../../canvas/Viewport.ts"
import { CommentThread } from "../../../kit/Comments.ts"
import { Actor } from "../../../domain/Actor.ts"
import { formatNumber } from "../../../domain/Format.ts"

// A design file: its pages, each a scene of frames and layers; the design tokens with their light
// and dark values; prototype links between frames; comment threads pinned to the canvas; and its
// saved versions.

export const DesignPage = Schema.Struct({ id: Schema.String, name: Schema.String, shapes: Schema.Array(Shape) })
export type DesignPage = typeof DesignPage.Type

export const TokenMode = Schema.Literals(["light", "dark"])
export type TokenMode = typeof TokenMode.Type

export const ColorToken = Schema.Struct({ name: Schema.String, light: Schema.String, dark: Schema.String })
export type ColorToken = typeof ColorToken.Type
export const NumberToken = Schema.Struct({ name: Schema.String, value: Schema.Number })
export type NumberToken = typeof NumberToken.Type
export const TextToken = Schema.Struct({ name: Schema.String, size: Schema.Number, weight: Schema.Number, lineHeight: Schema.Number })
export type TextToken = typeof TextToken.Type

/** A comment thread pinned to a point on a page. */
export const PinnedThread = Schema.Struct({
	...CommentThread.fields,
	page: Schema.String,
	x: Schema.Number,
	y: Schema.Number,
	/** the layer it's about */
	shape: Schema.NullOr(Schema.String),
})
export type PinnedThread = typeof PinnedThread.Type

/** What starts a prototype link: a tap on the layer, or a wait on the frame. */
export const Trigger = Schema.Literals(["tap", "delay"])
export type Trigger = typeof Trigger.Type
/** How the next frame comes in. */
export const Animation = Schema.Literals(["instant", "dissolve", "slide", "smart"])
export type Animation = typeof Animation.Type

/** A prototype link with its interaction: on tap (or after `delay` ms), go to `to` with an animation. */
export const Interaction = Schema.Struct({
	...CanvasWire.fields,
	trigger: Trigger,
	/** milliseconds, for "delay" */
	delay: Schema.Number,
	animation: Animation,
})
export type Interaction = typeof Interaction.Type

export const triggerNames: Record<Trigger, string> = { tap: "On tap", delay: "After delay" }
export const animationNames: Record<Animation, string> = { instant: "Instant", dissolve: "Dissolve", slide: "Slide in", smart: "Smart animate" }
export const interactionLabel = (i: Pick<Interaction, "trigger" | "delay" | "animation">) =>
	`${i.trigger === "delay" ? `After ${formatNumber(i.delay, "en-US")} ms` : "On tap"} → ${animationNames[i.animation]}`

/** Where a frame is in handoff: ready for developers to build, then built. */
export const DevStatus = Schema.Literals(["ready", "completed"])
export type DevStatus = typeof DevStatus.Type

export const Collaborator = Schema.Struct({ ...Actor.fields, color: Schema.String })
export type Collaborator = typeof Collaborator.Type

export const DesignFile = Schema.Struct({
	id: Schema.String,
	name: Schema.String,
	project: Schema.String,
	pages: Schema.Array(DesignPage),
	colors: Schema.Array(ColorToken),
	numbers: Schema.Array(NumberToken),
	text: Schema.Array(TextToken),
	wires: Schema.Array(Interaction),
	/** each top-level frame's handoff status, by frame id; frames not in it are still in design */
	dev: Schema.Record(Schema.String, DevStatus),
	threads: Schema.Array(PinnedThread),
	versions: Schema.Array(FileVersion),
	/** each saved version's pages, by version id */
	snapshots: Schema.Record(Schema.String, Schema.Array(DesignPage)),
	collaborators: Schema.Array(Collaborator),
	me: Collaborator,
})
export type DesignFile = typeof DesignFile.Type

export class FileNotFound extends Schema.TaggedError<FileNotFound>()("FileNotFound", { id: Schema.String }) {}

export const FilesTag = Query.Tag("design-tool/Files")

/** A color token's value in a mode. */
export const tokenValue = (colors: ReadonlyArray<ColorToken>, name: string, mode: TokenMode) => {
	const token = colors.find((t) => t.name === name)
	return token === undefined ? undefined : token[mode]
}

/** The scene as a mode draws it: every paint that names a color token takes the token's value. */
export const resolveTokens = (shapes: ReadonlyArray<Shape>, colors: ReadonlyArray<ColorToken>, mode: TokenMode): ReadonlyArray<Shape> =>
	shapes.map((s) => {
		const fix = (paints: Shape["fills"]) => paints?.map((p) => (p.token === undefined ? p : { ...p, color: tokenValue(colors, p.token, mode) ?? p.color }))
		if (!(s.fills ?? []).some((p) => p.token !== undefined) && !(s.strokes ?? []).some((p) => p.token !== undefined)) return s
		return { ...s, ...(s.fills && { fills: fix(s.fills)! }), ...(s.strokes && { strokes: fix(s.strokes)! }) }
	})
