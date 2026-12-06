import { Context, Effect, Layer, Ref } from "effect"
import { type Shape, settle } from "../../../canvas/Scene.ts"
import { read, roundTrip, type Unreachable } from "../../shared/sample.ts"
import type { LibraryItem } from "../components/library.ts"
import { type Board, BoardNotFound, type BoardSummary, type BoardThread, type LinkAccess } from "../domain/Board.ts"
import { seedBoards } from "./seed.ts"

// Every read and write the whiteboard makes: the list of boards, loading one, saving its shapes as
// people draw, its comment threads, its look, who the link lets in, and the team's Library. Implement
// `Boards` against your sync engine and point `BoardsLive` at it.

export class Boards extends Context.Service<Boards, {
	readonly list: Effect.Effect<ReadonlyArray<BoardSummary>, Unreachable>
	readonly board: (id: string) => Effect.Effect<Board, BoardNotFound | Unreachable>
	readonly create: (id: string, name: string) => Effect.Effect<Board, BoardNotFound>
	readonly rename: (id: string, name: string) => Effect.Effect<void, BoardNotFound>
	readonly saveShapes: (id: string, shapes: ReadonlyArray<Shape>) => Effect.Effect<void, BoardNotFound>
	readonly saveThreads: (id: string, threads: ReadonlyArray<BoardThread>) => Effect.Effect<void, BoardNotFound>
	readonly saveLook: (id: string, look: { readonly sketch: boolean; readonly access: LinkAccess }) => Effect.Effect<void, BoardNotFound>
	readonly saveLibrary: (id: string, library: ReadonlyArray<LibraryItem>) => Effect.Effect<void, BoardNotFound>
}>()("whiteboard/Boards") {
	/** The sample boards in memory, with a short delay on every call. */
	static readonly sample = Layer.effect(Boards, Effect.gen(function* () {
		const boards = yield* Ref.make<ReadonlyArray<Board>>(seedBoards.map((b) => ({ ...b, shapes: settle(b.shapes) })))
		const get = (id: string) => Effect.flatMap(Ref.get(boards), (all) => {
			const found = all.find((b) => b.id === id)
			return found === undefined ? Effect.fail(new BoardNotFound({ id })) : Effect.succeed(found)
		})
		const update = (id: string, f: (board: Board) => Board) => Effect.flatMap(get(id), () => Ref.update(boards, (all) => all.map((b) => (b.id === id ? f(b) : b))))
		return {
			list: read(Effect.map(Ref.get(boards), (all) => all.map((b) => ({ id: b.id, name: b.name, team: b.team, shapes: b.shapes.length })))),
			board: (id) => read(get(id)),
			create: (id, name) => roundTrip(Effect.gen(function* () {
				const first = (yield* Ref.get(boards))[0]!
				const board: Board = { ...first, id, name, shapes: [], threads: [], library: first.library }
				yield* Ref.update(boards, (all) => [...all.filter((b) => b.id !== id), board])
				return board
			})),
			rename: (id, name) => roundTrip(update(id, (b) => ({ ...b, name }))),
			saveShapes: (id, shapes) => roundTrip(update(id, (b) => ({ ...b, shapes }))),
			saveThreads: (id, threads) => roundTrip(update(id, (b) => ({ ...b, threads }))),
			saveLook: (id, look) => roundTrip(update(id, (b) => ({ ...b, ...look }))),
			saveLibrary: (id, library) => roundTrip(update(id, (b) => ({ ...b, library }))),
		}
	}))
}

export const BoardsLive = Boards.sample
