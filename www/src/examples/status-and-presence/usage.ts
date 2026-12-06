import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { StatusPicker, type UserStatus } from "../../../../src/Presence.ts"

const Message = UiSchema.TaggedEnum({
	UpdatedStatus: { emoji: Schema.String, text: Schema.String, until: Schema.optional(Schema.String) },
	ClearedStatus: {},
	ToggledAway: { away: Schema.Boolean },
	Paused: { until: Schema.NullOr(Schema.String) },
})

// `until` is worked out from the reader's "Clear after" choice and `now`
export const Status = (h: Html.H<typeof Message.Type>, status: UserStatus | null, away: boolean, pausedUntil: string | null, now: string) =>
	StatusPicker(h, {
		props: { status, away, pausedUntil, now },
		onEmit: {
			RequestedStatus: (status) => Message.UpdatedStatus(status),
			RequestedClearStatus: () => Message.ClearedStatus(),
			RequestedAway: ({ away }) => Message.ToggledAway({ away }),
			RequestedPause: ({ until }) => Message.Paused({ until }),
		},
	})
