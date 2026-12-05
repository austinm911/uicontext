import { Schema } from "effect"
import { Tone } from "../variants.ts"

/** Why something is read-only, paused or refused, with an optional next step: show it with Callout. */
export const Notice = Schema.Struct({
	tone: Tone,
	text: Schema.String,
	/** a link to the setting or page that would fix it */
	href: Schema.optional(Schema.String),
	linkLabel: Schema.optional(Schema.String),
})
export type Notice = typeof Notice.Type
