import type { Html } from "@effect/ui/html"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Attribution } from "../../../../src/kit/Attribution.ts"

// a view function: it takes the actors and words, and draws one line
export const SentBy = <M>(h: Html.H<M>, reply: { readonly agent: Actor; readonly forPerson: Actor; readonly at: string }) =>
	Attribution(h, { action: "Sent", actor: reply.agent, onBehalfOf: reply.forPerson, at: reply.at })
