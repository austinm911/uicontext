import { Context, Effect, Layer, Ref } from "effect"
import { type Shape, settle } from "../../../canvas/Scene.ts"
import { roundTrip } from "../../shared/sample.ts"
import { type Board, BoardNotFound, type BoardThread } from "../domain/Board.ts"
import { seedBoard } from "./seed.ts"

// Every read and write the whiteboard makes: loading a board, saving its shapes as people draw, and
// its comment threads. Implement `Boards` against your sync engine and point `BoardsLive` at it.

export class Boards extends Context.Service<Boards, {
	readonly board: (id: string) => Effect.Effect<Board, BoardNotFound>
	readonly saveShapes: (id: string, shapes: ReadonlyArray<Shape>) => Effect.Effect<void, BoardNotFound>
	readonly saveThreads: (id: string, threads: ReadonlyArray<BoardThread>) => Effect.Effect<void, BoardNotFound>
}>()("whiteboard/Boards") {
	/** The sample board in memory, with a short delay on every call. */
	static readonly sample = Layer.effect(Boards, Effect.gen(function* () {
		const boards = yield* Ref.make<Readonly<Record<string, Board>>>({ [seedBoard.id]: { ...seedBoard, shapes: settle(seedBoard.shapes) } })
		const get = (id: string) => Effect.flatMap(Ref.get(boards), (all) => (all[id] === undefined ? Effect.fail(new BoardNotFound({ id })) : Effect.succeed(all[id])))
		const update = (id: string, f: (board: Board) => Board) => Effect.flatMap(get(id), (board) => Ref.update(boards, (all) => ({ ...all, [id]: f(board) })))
		return {
			board: (id) => roundTrip(get(id)),
			saveShapes: (id, shapes) => roundTrip(update(id, (b) => ({ ...b, shapes }))),
			saveThreads: (id, threads) => roundTrip(update(id, (b) => ({ ...b, threads }))),
		}
	}))
}

export const BoardsLive = Boards.sample
