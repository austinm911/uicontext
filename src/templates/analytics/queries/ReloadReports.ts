import { Command, Component } from "effect/ui"
import { Effect } from "effect"
import { GetEvent } from "./GetEvent.ts"
import { GetFunnels } from "./GetFunnels.ts"
import { GetOverview } from "./GetOverview.ts"
import { GetUser } from "./GetUser.ts"
import { GetWorkspace } from "./GetWorkspace.ts"
import { ListEvents } from "./ListEvents.ts"
import { ListUsers } from "./ListUsers.ts"

/** Asks for every read again: a page's Try again after a failed load. */
export const ReloadReports = Command.make("analytics/ReloadReports", {}, () =>
	Effect.as(Effect.all([
		GetOverview.invalidate(), GetFunnels.invalidate(), ListEvents.invalidate(), GetEvent.invalidate(), ListUsers.invalidate(), GetUser.invalidate(), GetWorkspace.invalidate(),
	]), Component.noop))
