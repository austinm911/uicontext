import { Command, Component } from "effect/ui"
import { Effect } from "effect"
import { GetActivity } from "./GetActivity.ts"
import { GetConversation } from "./GetConversation.ts"
import { GetMe } from "./GetMe.ts"
import { GetRecap } from "./GetRecap.ts"
import { GetSaved } from "./GetSaved.ts"
import { GetScheduled } from "./GetScheduled.ts"
import { GetThread } from "./GetThread.ts"
import { GetTools } from "./GetTools.ts"
import { GetUnreads } from "./GetUnreads.ts"
import { GetWorkspace } from "./GetWorkspace.ts"
import { SearchChat } from "./SearchChat.ts"

/** Asks for every read again: Try again after a failed load. */
export const ReloadChat = Command.make("team-chat/ReloadChat", {}, () =>
	Effect.as(Effect.all([
		GetWorkspace.invalidate(), GetConversation.invalidate(), GetThread.invalidate(), GetMe.invalidate(), GetActivity.invalidate(),
		GetUnreads.invalidate(), GetSaved.invalidate(), GetScheduled.invalidate(), SearchChat.invalidate(), GetRecap.invalidate(), GetTools.invalidate(),
	]), Component.noop))
