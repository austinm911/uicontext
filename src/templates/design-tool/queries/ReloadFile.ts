import { Command, Component } from "effect/ui"
import { Effect } from "effect"
import { GetFile } from "./GetFile.ts"

/** Asks for the file again: Try again after a failed load. */
export const ReloadFile = Command.make("design-tool/ReloadFile", {}, () => Effect.as(GetFile.invalidate(), Component.noop))
