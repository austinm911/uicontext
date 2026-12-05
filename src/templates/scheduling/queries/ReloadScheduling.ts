import { Command, Component } from "effect/ui"
import { Effect } from "effect"
import { ListAvailability } from "./ListAvailability.ts"
import { ListBookings } from "./ListBookings.ts"
import { ListEvents } from "./ListEvents.ts"
import { ListEventTypes } from "./ListEventTypes.ts"
import { ListPeople } from "./ListPeople.ts"

/** Asks for every scheduling read again: a page's Try again after a failed load. */
export const ReloadScheduling = Command.make("scheduling/ReloadScheduling", {}, () =>
	Effect.as(Effect.all([ListPeople.invalidate(), ListEvents.invalidate(), ListAvailability.invalidate(), ListEventTypes.invalidate(), ListBookings.invalidate()]), Component.noop))
