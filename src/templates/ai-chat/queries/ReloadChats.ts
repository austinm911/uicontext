import { Command, Component } from "effect/ui"
import { Effect } from "effect"
import { GetConversation } from "./GetConversation.ts"
import { GetProject } from "./GetProject.ts"
import { GetSettings } from "./GetSettings.ts"
import { ListChats } from "./ListChats.ts"

/** Asks for every read again: Try again after a failed load. */
export const ReloadChats = Command.make("ai-chat/ReloadChats", {}, () =>
	Effect.as(Effect.all([ListChats.invalidate(), GetConversation.invalidate(), GetProject.invalidate(), GetSettings.invalidate()]), Component.noop))
