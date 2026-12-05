import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { Composer, ComposerFile } from "../../../../src/kit/Composer.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "Slash commands, files and a busy agent",
	description:
		"Type / for commands and @ to mention. Paste, drop or pick files. While the agent works, a message waits in the queue and Stop takes Send's place.",
	order: 2,
}

const forge: Actor = { id: "forge", name: "Forge", kind: "agent" }
const grace: Actor = { id: "grace", name: "Grace Hopper", kind: "person" }

const Sent = Schema.Struct({
	text: Schema.String,
	command: Schema.NullOr(Schema.String),
	files: Schema.Array(ComposerFile),
	queued: Schema.Boolean,
})

const Message = UiSchema.TaggedEnum({
	SentComposer: { sent: Sent, request: Schema.optional(Schema.String) },
	RequestedStopComposer: {},
	CompletedRun: {},
})

// Stands in for the agent working on a message: four seconds, then it's free again.
const Work = Command.make("WorkOnMessage", {}, () => Effect.sleep("4 seconds").pipe(Effect.as(Message.CompletedRun())))

const styles = stylex.create({
	frame: { display: "grid", gap: space.md, inlineSize: "min(100%, 36rem)" },
	log: { margin: 0, paddingInlineStart: space.xl, fontSize: font.sm, color: color.muted },
	strong: { color: color.fg },
})

export const CodingComposer = Html.component({
	name: "CodingComposer",
	model: Schema.Struct({ sent: Schema.Array(Sent), running: Schema.Boolean, outcome: Schema.NullOr(Outcome) }),
	message: Message,
}).make({
	init: () => ({ sent: [], running: false, outcome: null }),
	update: {
		// a queued message waits for the run to end; anything else starts one
		SentComposer: ($, { sent, request }) =>
			$.evolve({
				sent: (all) => [...all, sent],
				running: true,
				outcome: request === undefined ? null : { _tag: "Accepted", request },
			}).run(...(sent.queued ? [] : [Work.make({})])),
		RequestedStopComposer: ($) => $.evolve({ running: false }),
		CompletedRun: ($) => $.evolve({ running: false }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			model.sent.length > 0 &&
				h.ol.attrs({ "aria-label": "Sent", ...sx(styles.log) }).children(
					...model.sent.map((s, i) =>
						h.li.key(String(i)).children(
							h.span.attrs(sx(styles.strong)).children(s.command === null ? "Message" : `/${s.command}`),
							` ${s.text.replace(/^\/\S+\s*/u, "") === "" ? "" : `“${s.text.replace(/^\/\S+\s*/u, "")}”`}`,
							s.files.length > 0 ? ` with ${s.files.map((f) => f.name).join(", ")}` : "",
							s.queued ? " (queued)" : "",
						),
					),
				),
			h.p.attrs({ role: "status", ...sx(styles.log) }).children(model.running ? "Forge is working…" : "Forge is free."),
			Composer(h, {
				props: {
					agentId: "composer-commands",
					label: "Message Forge",
					placeholder: "Ask Forge to change code… / for commands, @ to mention",
					attachments: true,
					mentionables: [forge, grace],
					commands: [
						{ name: "test", description: "Run the test suite" },
						{ name: "review", description: "Review the open diff" },
						{ name: "plan", description: "Plan before changing code" },
						{ name: "undo", description: "Undo the last change" },
					],
					// while Forge works, Stop shows and a new message joins the queue
					running: model.running,
					busy: model.running,
					outcome: model.outcome,
				},
				onEmit: {
					RequestedSend: ({ text, command, files, queued, request }) =>
						Message.SentComposer({
							sent: { text, command: command ?? null, files: files ?? [], queued },
							...(request === undefined ? {} : { request }),
						}),
					// a real app uploads the new files here, keyed by their ids
					RequestedAttach: () => undefined,
					RequestedStop: () => Message.RequestedStopComposer(),
					RequestedSchedule: () => undefined, RequestedPickShortcut: () => undefined, RequestedEditLast: () => undefined,
					RequestedDraft: () => undefined,
				},
			}),
		),
})
