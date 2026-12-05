import { Command, Component } from "effect/ui"
import { Effect } from "effect"
import { GetCustomer } from "./GetCustomer.ts"
import { GetOverview } from "./GetOverview.ts"
import { GetSettings } from "./GetSettings.ts"
import { ListCustomers } from "./ListCustomers.ts"
import { ListNotices } from "./ListNotices.ts"

/** Asks for every dashboard read again: a page's Try again after a failed load. */
export const ReloadDashboard = Command.make("dashboard/ReloadDashboard", {}, () =>
	Effect.as(Effect.all([
		ListCustomers.invalidate(), GetCustomer.invalidate(), GetOverview.invalidate(), ListNotices.invalidate(), GetSettings.invalidate(),
	]), Component.noop))
