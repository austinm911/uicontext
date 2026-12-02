import { Query } from "@effect/ui"
import { Schema } from "effect"
import { Shape } from "../../../canvas/Scene.ts"
import { CommentThread } from "../../../kit/Comments.ts"
import { Actor } from "../../../domain/Actor.ts"

// A whiteboard: one infinite page of notes, shapes, ink and connectors, split into sections by
// frames; the people on it; and comment threads pinned where they were left.

export const BoardThread = Schema.Struct({ ...CommentThread.fields, x: Schema.Number, y: Schema.Number, shape: Schema.NullOr(Schema.String) })
export type BoardThread = typeof BoardThread.Type

export const BoardMember = Schema.Struct({ ...Actor.fields, color: Schema.String })
export type BoardMember = typeof BoardMember.Type

export const Board = Schema.Struct({
	id: Schema.String,
	name: Schema.String,
	team: Schema.String,
	shapes: Schema.Array(Shape),
	threads: Schema.Array(BoardThread),
	members: Schema.Array(BoardMember),
	me: BoardMember,
})
export type Board = typeof Board.Type

export class BoardNotFound extends Schema.TaggedError<BoardNotFound>()("BoardNotFound", { id: Schema.String }) {}

export const BoardsTag = Query.Tag("whiteboard/Boards")
