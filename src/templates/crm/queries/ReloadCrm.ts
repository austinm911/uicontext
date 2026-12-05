import { Command, Component } from "effect/ui"
import { Effect } from "effect"
import { GetCompany } from "./GetCompany.ts"
import { GetDeal } from "./GetDeal.ts"
import { GetPerson } from "./GetPerson.ts"
import { ListCompanies } from "./ListCompanies.ts"
import { ListDeals } from "./ListDeals.ts"
import { ListEmails } from "./ListEmails.ts"
import { ListPeople } from "./ListPeople.ts"
import { ListTasks } from "./ListTasks.ts"
import { ListViews } from "./ListViews.ts"

/** Asks for every CRM read again: a page's Try again after a failed load. */
export const ReloadCrm = Command.make("crm/ReloadCrm", {}, () =>
	Effect.as(Effect.all([
		ListDeals.invalidate(), ListCompanies.invalidate(), ListPeople.invalidate(), ListEmails.invalidate(), ListTasks.invalidate(), ListViews.invalidate(),
		GetDeal.invalidate(), GetCompany.invalidate(), GetPerson.invalidate(),
	]), Component.noop))
