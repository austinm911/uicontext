import { Command, Component, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { StatusPicker, UserStatus } from "../../../Presence.ts"
import { SkeletonList } from "../../../Skeleton.ts"
import { MeTag, WorkspaceTag } from "../domain/Chat.ts"
import { GetMe } from "../queries/GetMe.ts"
import { Chat, ChatLive } from "../services/Chat.ts"
import { localeSource, timeZoneOf } from "../../../Locale.ts"

// The reader's status, availability and paused notifications: in a popover from their avatar on a
// wide screen, and on the You tab on a phone. A change shows at once; the service catches up.

const StatusPanelMessage = UiSchema.TaggedEnum({
	RequestedStatusPicker: { status: Schema.NullOr(UserStatus) },
	RequestedAwayPicker: { away: Schema.Boolean },
	RequestedPausePicker: { until: Schema.NullOr(Schema.String) },
})

const writes = () => [MeTag, WorkspaceTag]

export class SetStatus extends Command.Service<SetStatus>()("team-chat/SetStatus", { args: { status: Schema.NullOr(UserStatus) }, invalidates: writes }) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => ({ status }) => chat.setStatus(status)))
}
export class SetAway extends Command.Service<SetAway>()("team-chat/SetAway", { args: { away: Schema.Boolean }, invalidates: writes }) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => ({ away }) => chat.setAway(away)))
}
export class PauseNotifications extends Command.Service<PauseNotifications>()("team-chat/PauseNotifications", { args: { until: Schema.NullOr(Schema.String) }, invalidates: writes }) {
	static readonly layer = this.toLayer(Chat.useSync((chat) => ({ until }) => chat.pause(until)))
}

export const StatusPanelNoDeps = Html.component({
	name: "StatusPanel",
	props: Schema.Struct({ now: Schema.String, timeZone: Schema.optional(Schema.String) }),
	model: Schema.Struct({
		/** what the reader just chose, shown until the service agrees */
		status: Schema.optional(Schema.NullOr(UserStatus)),
		away: Schema.optional(Schema.Boolean),
		pausedUntil: Schema.optional(Schema.NullOr(Schema.String)),
	}),
	message: StatusPanelMessage,
	reads: { locale: localeSource },
	queries: { me: { query: GetMe, args: () => ({}) } },
}).make({
	init: () => ({}),
	update: {
		RequestedStatusPicker: ($, { status }) => $.evolve({ status }).run(SetStatus.make({ status })),
		RequestedAwayPicker: ($, { away }) => $.evolve({ away }).run(SetAway.make({ away })),
		RequestedPausePicker: ($, { until }) => $.evolve({ pausedUntil: until }).run(PauseNotifications.make({ until })),
	},
	view: (h, model) => {
		const me = AsyncResult.getOrElse(h.queries.me, () => undefined)
		if (me === undefined) return SkeletonList(h, { label: "Loading your status", shape: "rows", count: 3 })
		return StatusPicker(h, {
			props: {
				status: model.status !== undefined ? model.status : me.person.status ?? null,
				away: model.away ?? me.away,
				pausedUntil: model.pausedUntil !== undefined ? model.pausedUntil : me.pausedUntil,
				now: h.props.now,
				...(timeZoneOf(h, h.props.timeZone) === undefined ? {} : { timeZone: timeZoneOf(h, h.props.timeZone) }),
				agentId: "team-chat-status",
			},
			onEmit: {
				RequestedStatus: ({ emoji, text, until }) => StatusPanelMessage.RequestedStatusPicker({ status: { emoji, text, ...(until === undefined ? {} : { until }) } }),
				RequestedClearStatus: () => StatusPanelMessage.RequestedStatusPicker({ status: null }),
				RequestedAway: ({ away }) => StatusPanelMessage.RequestedAwayPicker({ away }),
				RequestedPause: ({ until }) => StatusPanelMessage.RequestedPausePicker({ until }),
			},
		})
	},
})

export const StatusPanel = StatusPanelNoDeps.pipe(Component.provide(
	Layer.mergeAll(GetMe.layer, SetStatus.layer, SetAway.layer, PauseNotifications.layer).pipe(Layer.provide(ChatLive)),
))
