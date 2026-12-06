import { Command, Component } from "effect/ui"
import { Effect } from "effect"
import { GetChannel } from "./GetChannel.ts"
import { GetSettings } from "./GetSettings.ts"
import { GetThread } from "./GetThread.ts"
import { ListChannels } from "./ListChannels.ts"

/** Asks for every read again: a page's Try again after a failed load. */
export const ReloadTeam = Command.make("team-assistant/ReloadTeam", {}, () =>
	Effect.as(Effect.all([ListChannels.invalidate(), GetChannel.invalidate(), GetThread.invalidate(), GetSettings.invalidate()]), Component.noop))
