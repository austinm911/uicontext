import { Command, Component } from "effect/ui"
import { Effect } from "effect"
import { GetSettings } from "./GetSettings.ts"
import { GetThread } from "./GetThread.ts"
import { ListContacts } from "./ListContacts.ts"
import { ListDrafts } from "./ListDrafts.ts"
import { ListLabels } from "./ListLabels.ts"
import { ListOutbox } from "./ListOutbox.ts"
import { ListThreads } from "./ListThreads.ts"

/** Asks for every read again: a page's Try again after a failed load. */
export const ReloadMail = Command.make("email/ReloadMail", {}, () =>
	Effect.as(Effect.all([
		ListThreads.invalidate(), ListLabels.invalidate(), ListDrafts.invalidate(), ListOutbox.invalidate(), ListContacts.invalidate(), GetSettings.invalidate(), GetThread.invalidate(),
	]), Component.noop))
