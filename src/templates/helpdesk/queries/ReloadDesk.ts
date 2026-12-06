import { Command, Component } from "effect/ui"
import { Effect } from "effect"
import { GetArticle } from "./GetArticle.ts"
import { GetCustomer } from "./GetCustomer.ts"
import { GetOrg } from "./GetOrg.ts"
import { GetSettings } from "./GetSettings.ts"
import { GetTicket } from "./GetTicket.ts"
import { ListArticles } from "./ListArticles.ts"
import { ListCustomers } from "./ListCustomers.ts"
import { ListFacts } from "./ListFacts.ts"
import { ListOrgs } from "./ListOrgs.ts"
import { ListTickets } from "./ListTickets.ts"

/** Asks for every read again: a page's Try again after a failed load. */
export const ReloadDesk = Command.make("helpdesk/ReloadDesk", {}, () =>
	Effect.as(Effect.all([
		ListTickets.invalidate(), GetTicket.invalidate(), ListCustomers.invalidate(), GetCustomer.invalidate(), ListOrgs.invalidate(), GetOrg.invalidate(),
		ListArticles.invalidate(), GetArticle.invalidate(), GetSettings.invalidate(), ListFacts.invalidate(),
	]), Component.noop))
