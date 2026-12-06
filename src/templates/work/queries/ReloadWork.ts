import { Command, Component } from "effect/ui"
import { Effect } from "effect"
import { WatchOverview } from "./WatchOverview.ts"
import { WatchTask } from "./WatchTask.ts"

/** Asks for the overview and the open task again: Try again after a failed load. */
export const ReloadWork = Command.make("work/ReloadWork", {}, () =>
	Effect.as(Effect.all([WatchOverview.invalidate(), WatchTask.invalidate()]), Component.noop))
