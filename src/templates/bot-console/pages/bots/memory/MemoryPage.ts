import { Command, Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { buttonStyle } from "../../../../../Button.ts"
import { accepted, Outcome, refused } from "../../../../../domain/Outcome.ts"
import { MemoryViewer } from "../../../../../kit/Memory.ts"
import { sx } from "../../../../../Sx.ts"
import { space } from "../../../../../tokens.stylex.ts"
import { frame, PageBar, TemplateIcon } from "../../../../shared/Frame.ts"
import { Bot, MemoryTag, timeZone } from "../../../domain/Bot.ts"
import { ListMemory } from "../../../queries/ListMemory.ts"
import { botHref } from "../../../routes.ts"
import { Bots, BotsLive, type MemoryChange } from "../../../services/Bots.ts"

// `/bots/:bot/memory`: what a bot remembers, grouped, with where each memory came from. Correct one
// in place, forget it, approve or reject what the bot proposes to remember, reset everything, or
// bring memories in from an export.

const MemoryAction = Schema.Literals(["Correct", "Forget", "Approve", "Reject", "Reset"])

export const MemoryPageMessage = UiSchema.TaggedEnum({
	RequestedMemoryChange: { action: MemoryAction, entry: Schema.optional(Schema.String), text: Schema.optional(Schema.String), request: Schema.optional(Schema.String) },
	SucceededChangeMemory: { request: Schema.optional(Schema.String) },
	FailedChangeMemory: { request: Schema.optional(Schema.String), reason: Schema.String },
})

export class ChangeMemory extends Command.Service<ChangeMemory>()("bot-console/ChangeMemory", {
	args: { bot: Schema.String, action: MemoryAction, entry: Schema.optional(Schema.String), text: Schema.optional(Schema.String), request: Schema.optional(Schema.String) },
	success: MemoryPageMessage,
	invalidates: () => [MemoryTag],
}) {
	static readonly layer = this.toLayer(Bots.useSync((bots) => ({ bot, action, entry, text, request }) => {
		const change: MemoryChange = action === "Reset" ? { _tag: "Reset" }
			: action === "Correct" ? { _tag: "Correct", entry: entry ?? "", text: text ?? "" }
			: { _tag: action, entry: entry ?? "" }
		return bots.changeMemory(bot, change).pipe(Effect.match({
			onSuccess: () => MemoryPageMessage.SucceededChangeMemory(request === undefined ? {} : { request }),
			onFailure: ({ reason }) => MemoryPageMessage.FailedChangeMemory(request === undefined ? { reason } : { request, reason }),
		}))
	}))
}

const styles = stylex.create({
	body: { width: "100%", maxWidth: 880, marginInline: "auto", boxSizing: "border-box", paddingBlock: space.xl,
		paddingInline: { default: space.xl, "@container (max-width: 640px)": space.lg } },
	link: { textDecoration: "none" },
})

const MemoryPageModel = Schema.Struct({
	pending: Schema.NullOr(Schema.Struct({ action: Schema.String, entry: Schema.optional(Schema.String) })),
	refusal: Schema.NullOr(Schema.String),
	outcome: Schema.NullOr(Outcome),
})

export const MemoryPageNoDeps = Html.component({
	name: "MemoryPage",
	props: Schema.Struct({ bot: Bot }),
	model: MemoryPageModel,
	message: MemoryPageMessage,
	queries: { memory: { query: ListMemory, args: ({ props }) => ({ bot: props.bot.id }) } },
	restore: () => ({ pending: null, refusal: null, outcome: null }),
}).make({
	init: () => ({ pending: null, refusal: null, outcome: null }),
	update: {
		RequestedMemoryChange: ($, change) => $.evolve({
			pending: { action: change.action.toLowerCase(), ...(change.entry === undefined ? {} : { entry: change.entry }) },
			refusal: null,
		}).run(ChangeMemory.make({ bot: $.props.bot.id, ...change }).pipe(Command.afterRefetch("3 seconds"))),
		SucceededChangeMemory: ($, { request }) => $.evolve({ pending: null, outcome: request === undefined ? $.model.outcome : accepted(request) }),
		FailedChangeMemory: ($, { request, reason }) => $.evolve({ pending: null, refusal: reason, outcome: request === undefined ? $.model.outcome : refused(request, reason) }),
	},
	view: (h, model) => {
		const { bot } = h.props
		const result = h.queries.memory
		const ask = (action: typeof MemoryAction.Type, entry?: string, text?: string, request?: string) =>
			MemoryPageMessage.RequestedMemoryChange({ action, ...(entry === undefined ? {} : { entry }), ...(text === undefined ? {} : { text }), ...(request === undefined ? {} : { request }) })
		return h.div.attrs(sx(frame.page)).children(
			PageBar(h, {
				trail: [{ label: bot.name, href: botHref("Chat", bot.id) }, { label: "Memory" }],
				actions: [h.a.attrs({ href: botHref("MemoryImport", bot.id), ...sx(...buttonStyle({ size: "sm" }), styles.link) })
					.children(TemplateIcon(h, "plus"), "Import memories")],
			}),
			h.div.attrs(sx(frame.scroll)).children(h.div.attrs(sx(styles.body)).children(MemoryViewer(h, {
				key: bot.id,
				props: {
					id: bot.id, label: `What ${bot.name} remembers`, agentId: `bot-console-memory:${bot.id}`,
					entries: AsyncResult.getOrElse(result, () => []), status: AsyncResult.isSuccess(result) ? "ready" : "loading",
					can: ["correct", "forget", "approve", "reset"], timeZone, locale: "en-US",
					empty: { title: `${bot.name} doesn't remember anything yet`, hint: "Teach it in the chat, or import memories from an export." },
					resetText: `Everything ${bot.name} remembers. It starts from nothing in its next chat.`,
					pending: model.pending, refusal: model.refusal, outcome: model.outcome,
				},
				onEmit: {
					RequestedCorrect: ({ entry, text, request }) => ask("Correct", entry, text, request),
					RequestedForget: ({ entry }) => ask("Forget", entry),
					RequestedApprove: ({ entry }) => ask("Approve", entry),
					RequestedReject: ({ entry }) => ask("Reject", entry),
					RequestedMemory: () => undefined,
					RequestedImport: () => undefined,
					RequestedReset: () => ask("Reset"),
				},
			}))),
		)
	},
})

export const MemoryPage = MemoryPageNoDeps.pipe(Component.provide(Layer.mergeAll(ListMemory.layer, ChangeMemory.layer).pipe(Layer.provide(BotsLive))))
