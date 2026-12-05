import type { OpenTui } from "@effect/ui-opentui"
import { isAgentLike } from "../domain/Actor.ts"
import type { Message } from "../domain/Message.ts"
import { formatTime, type TimeFormat } from "../domain/Time.ts"
import { tone } from "./tone.ts"

// A conversation in a terminal: who wrote each message, when, and what. The reader's own messages
// say "You"; an agent's are marked ✦. An agent message with no words yet reads "Thinking…", one still
// arriving ends in a block cursor, and one that ended early says so. The list sticks to the newest
// message as new ones arrive, unless the person has scrolled up.
//
// It takes the domain's Message, so the browser conversation's messages fit as they are.

/** A message as the terminal shows it: the domain's Message, and how a reply is going. */
export interface ConversationLine extends Message {
	/** the body is still arriving */
	readonly streaming?: boolean | undefined
	/** a reply that ended early: stopped (by whom, in `reason`) or failed (why) */
	readonly end?: { readonly status: "stopped" | "failed"; readonly reason?: string | undefined } | undefined
	/** a short note after the time: the model that wrote it */
	readonly meta?: string | undefined
}

export interface ConversationOptions extends TimeFormat {
	readonly messages: ReadonlyArray<ConversationLine>
	/** the reader's own actor id: their messages say "You" */
	readonly me?: string | undefined
	/** what an empty conversation says */
	readonly empty?: string | undefined
}

const TIME: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" }

export const Conversation = <M>(h: OpenTui.H<M>, options: ConversationOptions) => {
	const format: TimeFormat = { locale: options.locale, timeZone: options.timeZone }
	return h.scrollbox.style({ flexGrow: 1, stickyScroll: true, stickyStart: "bottom" }).children(
		options.messages.length === 0
			? h.text.style({ fg: tone.muted }).children(options.empty ?? "No messages yet.")
			: options.messages.map((message) => {
					const agent = isAgentLike(message.actor)
					const mine = message.actor.id === options.me
					const thinking = agent && message.body.trim() === "" && message.end === undefined
					return h.box.key(message.id).style({ flexDirection: "column", marginBottom: 1 }).children(
						h.text.children(
							h.span.style({ fg: agent ? tone.accent : tone.fg }).children(h.b(mine ? "You" : agent ? `✦ ${message.actor.name}` : message.actor.name)),
							h.span
								.style({ fg: tone.muted })
								.children(
									`  ${formatTime(message.at, format, TIME)}${message.edited === true ? " · edited" : ""}${message.meta === undefined ? "" : ` · ${message.meta}`}`,
								),
						),
						thinking
							? h.text.style({ fg: tone.muted }).children("Thinking…")
							: h.text.style({ fg: tone.fg, wrapMode: "word" }).children(`${message.body}${message.streaming === true ? " ▍" : ""}`),
						message.end !== undefined &&
							h.text
								.style({ fg: message.end.status === "failed" ? tone.danger : tone.muted })
								.children(
									(message.end.status === "failed" ? "Failed" : "Stopped") +
										(message.end.reason === undefined ? "" : `: ${message.end.reason}`),
								),
					)
				}),
	)
}
