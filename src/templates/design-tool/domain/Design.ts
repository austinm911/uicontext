import { Query } from "@effect/ui"
import { Schema } from "effect"
import { Shape } from "../../../canvas/Scene.ts"
import { FileVersion } from "../../../canvas/VersionHistory.ts"
import { CanvasWire } from "../../../canvas/Viewport.ts"
import { CommentThread } from "../../../kit/Comments.ts"
import { Actor } from "../../../domain/Actor.ts"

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
	wires: Schema.Array(CanvasWire),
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

/** A colour token's value in a mode. */
export const tokenValue = (colors: ReadonlyArray<ColorToken>, name: string, mode: TokenMode) => {
	const token = colors.find((t) => t.name === name)
	return token === undefined ? undefined : token[mode]
}

/** The scene as a mode draws it: every paint that names a colour token takes the token's value. */
export const resolveTokens = (shapes: ReadonlyArray<Shape>, colors: ReadonlyArray<ColorToken>, mode: TokenMode): ReadonlyArray<Shape> =>
	shapes.map((s) => {
		const fix = (paints: Shape["fills"]) => paints?.map((p) => (p.token === undefined ? p : { ...p, color: tokenValue(colors, p.token, mode) ?? p.color }))
		if (!(s.fills ?? []).some((p) => p.token !== undefined) && !(s.strokes ?? []).some((p) => p.token !== undefined)) return s
		return { ...s, ...(s.fills && { fills: fix(s.fills)! }), ...(s.strokes && { strokes: fix(s.strokes)! }) }
	})
