import { Command, Component } from "effect/ui"
import { Effect } from "effect"
import { GetBoard } from "./GetBoard.ts"
import { ListBoards } from "./ListBoards.ts"

/** Asks for the board and the board list again: Try again after a failed load. */
export const ReloadBoards = Command.make("whiteboard/ReloadBoards", {}, () =>
	Effect.as(Effect.all([GetBoard.invalidate(), ListBoards.invalidate()]), Component.noop))
