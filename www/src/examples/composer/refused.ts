import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { Composer } from "../../../../src/Composer.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.xl, inlineSize: "min(100%, 34rem)" },
})

const Message = UiSchema.TaggedEnum({
	SentToArchived: { request: Schema.optional(Schema.String) },
})

export const RefusedComposer = Html.component({
	name: "RefusedComposer",
	model: Schema.Struct({ outcome: Schema.NullOr(Outcome) }),
	message: Message,
}).make({
	init: () => ({ outcome: null }),
	update: {
		// the app refuses: the draft stays, with the reason under it
		SentToArchived: ($, { request }) =>
			request === undefined
				? $.model
				: $.evolve({ outcome: { _tag: "Refused", request, reason: "This channel was archived. Unarchive it to post." } }),
	},
	view: (h, { outcome }) =>
		h.div.attrs(sx(styles.stack)).children(
			Composer(h, {
				key: "archived",
				props: { agentId: "composer:refused", label: "Message #launch-review", placeholder: "Write a message and press Enter", outcome },
				onEmit: {
					RequestedSend: ({ request }) => Message.SentToArchived({ request }),
					RequestedAttach: () => undefined,
					RequestedStop: () => undefined,
					RequestedSchedule: () => undefined, RequestedPickShortcut: () => undefined, RequestedEditLast: () => undefined,
					RequestedDraft: () => undefined,
				},
			}),
			// a limit known in advance disables sending and says why
			Composer(h, {
				key: "limit",
				props: { agentId: "composer:limit", label: "Message Scout", placeholder: "Ask Scout…", disabledReason: "You've used this week's 500 agent messages. They reset on Monday." },
				onEmit: { RequestedSend: () => undefined, RequestedAttach: () => undefined, RequestedStop: () => undefined, RequestedSchedule: () => undefined, RequestedPickShortcut: () => undefined, RequestedEditLast: () => undefined, RequestedDraft: () => undefined },
			}),
		),
})

export const example = {
	title: "Refused and unavailable",
	description: "Send something in the first field: the app refuses and the draft stays. The second can't send at all, and says why.",
	order: 1,
}
