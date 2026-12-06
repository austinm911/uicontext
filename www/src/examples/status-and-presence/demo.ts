import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { StatusPicker, UserStatus } from "../../../../src/Presence.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { now } from "../_shared/chat.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 24rem)", padding: space.lg, borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel },
})

const Message = UiSchema.TaggedEnum({
	UpdatedStatus: { status: Schema.NullOr(UserStatus) },
	ToggledAway: { away: Schema.Boolean },
	Paused: { until: Schema.NullOr(Schema.String) },
})

// Pick a suggestion or write your own, choose when it clears, go away, or pause notifications
export const MyStatus = Html.component({
	name: "MyStatus",
	model: Schema.Struct({ status: Schema.NullOr(UserStatus), away: Schema.Boolean, pausedUntil: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ status: null, away: false, pausedUntil: null }),
	update: {
		UpdatedStatus: ($, { status }) => $.evolve({ status }),
		ToggledAway: ($, { away }) => $.evolve({ away }),
		Paused: ($, { until }) => $.evolve({ pausedUntil: until }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(StatusPicker(h, {
			props: { status: model.status, away: model.away, pausedUntil: model.pausedUntil, now, timeZone: "America/Los_Angeles" },
			onEmit: {
				RequestedStatus: ({ emoji, text, until }) => Message.UpdatedStatus({ status: { emoji, text, ...(until === undefined ? {} : { until }) } }),
				RequestedClearStatus: () => Message.UpdatedStatus({ status: null }),
				RequestedAway: ({ away }) => Message.ToggledAway({ away }),
				RequestedPause: ({ until }) => Message.Paused({ until }),
			},
		})),
})

export const example = { title: "Set a status", uses: "domain" }
