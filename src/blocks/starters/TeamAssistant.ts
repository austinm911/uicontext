import { Command, Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Actor } from "../../domain/Actor.ts"
import { FormField, Input, Textarea } from "../../FormControls.ts"
import { AgentMark } from "../../Glyph.ts"
import { Switch } from "../../Switch.ts"
import { sx } from "../../Sx.ts"
import { Approval, ApprovalState } from "../../kit/Approval.ts"
import { Channel, ChannelMessage } from "../../kit/Channel.ts"
import { Composer } from "../../kit/Composer.ts"
import { toggleReaction } from "../../kit/Reactions.ts"
import { ThreadPane } from "../../kit/ThreadPane.ts"
import { color, font, radius, space } from "../../tokens.stylex.ts"
import { AssistantSettings, Channel as ChannelData, channels, me, members, moveApproval, replyTo, scout, settings, threads } from "./TeamAssistant.data.ts"
import { StarterIcon, StarterLink, StarterShell, sampleNow, starter, starterClock } from "./StarterShell.ts"

// Team Assistant: channels where a team and its agent work together. Mention @Scout and it shows its
// run as it works, answers in the channel, asks before it changes anything (an approval card in the
// timeline), replies privately when only you need to know, and takes part in threads. Its settings
// say what it may do. Replace ReplyFromScout with your agent service.

const Message = UiSchema.TaggedEnum({
	Ticked: { now: Schema.String },
	OpenedChannel: { channel: Schema.String },
	OpenedSettings: {},
	SentMessage: { text: Schema.String, mentions: Schema.Array(Actor) },
	SentReply: { text: Schema.String },
	StoppedScout: {},
	RepliedScout: { turn: Schema.Number, body: Schema.String },
	ReactedChannel: { message: Schema.String, emoji: Schema.String, on: Schema.Boolean },
	OpenedThread: { message: Schema.String },
	ClosedThread: {},
	DismissedMessage: { message: Schema.String },
	ChoseMove: { choice: Schema.String },
	ChangedSetting: { field: Schema.Literals(["mentionsOnly", "askBeforeChanges", "privateReplies"]), on: Schema.Boolean },
	EditedInstructions: { text: Schema.String },
	EditedName: { text: Schema.String },
})
export { Message as TeamAssistantMessage }

/** Supply your agent service: it gets what was asked and where, and answers with the reply's text. */
export class ReplyFromScout extends Command.Service<ReplyFromScout>()("TeamAssistant/Reply", {
	args: { turn: Schema.Number, text: Schema.String, channel: Schema.String }, success: Message,
}) {
	static readonly sample = this.toLayer(({ turn, text, channel }) =>
		Effect.sleep("1400 millis").pipe(Effect.as(Message.RepliedScout({ turn, body: replyTo(text, channel) }))))
}

const stacked = "@container (max-width: 760px)"
const styles = stylex.create({
	head: {
		display: "flex",
		alignItems: "baseline",
		flexWrap: "wrap",
		gap: space.md,
		paddingBlock: space.md,
		paddingInline: space.xl,
		borderBottomWidth: 1,
		borderBottomStyle: "solid",
		borderBottomColor: color.line,
	},
	name: { margin: 0, fontSize: font.lg, fontWeight: 600, letterSpacing: "-0.01em" },
	topic: { color: color.muted, fontSize: font.sm, minWidth: 0 },
	// the channel and its thread pane share a row: the pane measures it to choose a panel or a sheet
	row: { display: "flex", minWidth: 0, height: { default: 600, [stacked]: 560 } },
	timeline: { display: "grid", gridTemplateRows: "minmax(0, 1fr) auto", flexGrow: 1, minWidth: 0 },
	composer: { padding: `${space.sm} ${space.lg} ${space.lg}` },
	settings: { display: "grid", gap: space.xl, maxWidth: 640, padding: space.xl },
	card: { display: "grid", gap: space.lg, padding: space.xl, borderRadius: radius.lg, borderWidth: 1, borderStyle: "solid", borderColor: color.line, backgroundColor: color.panel },
	identity: { display: "flex", alignItems: "center", gap: space.lg },
	mark: { display: "grid", placeItems: "center", width: 44, height: 44, borderRadius: 13, backgroundColor: color.raised, boxShadow: `inset 0 0 0 1px ${color.lineStrong}`, color: color.fg },
	cardTitle: { margin: 0, fontSize: font.base, fontWeight: 600 },
	switches: { display: "grid", gap: space.md },
	note: { margin: 0, color: color.muted, fontSize: font.sm, lineHeight: 1.55 },
})

const pending: typeof ApprovalState.Type = { _tag: "Pending" }

export const TeamAssistantApp = Html.component({
	name: "TeamAssistant",
	model: Schema.Struct({
		now: Schema.String,
		view: Schema.String,
		channels: Schema.Array(ChannelData),
		threads: Schema.Record(Schema.String, Schema.Array(ChannelMessage)),
		thread: Schema.NullOr(Schema.String),
		move: ApprovalState,
		turn: Schema.Number,
		/** the message Scout is writing, while it works */
		working: Schema.NullOr(Schema.Struct({ turn: Schema.Number, channel: Schema.String, message: Schema.String })),
		settings: AssistantSettings,
	}),
	message: Message,
	restore: false,
}).make({
	init: () => ({ now: sampleNow, view: "triage", channels, threads, thread: null, move: pending, turn: 0, working: null, settings }),
	subscriptions: () => [starterClock((now) => Message.Ticked({ now }))],
	update: ($, message) => {
		const { model } = $
		const inChannel = (id: string, f: (messages: ReadonlyArray<ChannelMessage>) => ReadonlyArray<ChannelMessage>) =>
			model.channels.map((c) => c.id === id ? { ...c, messages: f(c.messages) } : c)
		switch (message._tag) {
			case "Ticked": return $.evolve({ now: message.now })
			case "OpenedChannel": return $.evolve({ view: message.channel, thread: null })
			case "OpenedSettings": return $.evolve({ view: "settings", thread: null })
			case "SentMessage": {
				const text = message.text.trim()
				const channel = model.channels.find((c) => c.id === model.view)
				if (text === "" || channel === undefined) return model
				const turn = model.turn + 1
				const mine: ChannelMessage = { id: `m${turn}`, actor: me, at: model.now, body: text }
				const asksScout = message.mentions.some((a) => a.id === scout.id) || !model.settings.mentionsOnly
				if (!asksScout || model.working !== null) return $.evolve({ turn, channels: inChannel(channel.id, (all) => [...all, mine]) })
				// Scout's message appears at once with its run status, then fills in when the reply arrives
				const reply: ChannelMessage = {
					id: `s${turn}`, actor: scout, onBehalfOf: me, at: model.now, body: "",
					status: { status: "running", label: `Reading #${channel.name}`, detail: "since yesterday" },
				}
				return $.evolve({ turn, working: { turn, channel: channel.id, message: reply.id }, channels: inChannel(channel.id, (all) => [...all, mine, reply]) })
					.run(ReplyFromScout.make({ turn, text, channel: channel.name }))
			}
			case "RepliedScout": {
				const working = model.working
				if (working === null || working.turn !== message.turn) return model
				return $.evolve({
					working: null,
					channels: inChannel(working.channel, (all) => all.map((m) => m.id !== working.message ? m : {
						...m, body: message.body, status: { status: "succeeded", label: `Read #${model.channels.find((c) => c.id === working.channel)?.name ?? ""}` },
					})),
				})
			}
			case "StoppedScout": {
				const working = model.working
				if (working === null) return model
				return $.evolve({
					working: null,
					channels: inChannel(working.channel, (all) => all.map((m) => m.id !== working.message ? m : {
						...m, body: "_Stopped by Maya._", status: { status: "stopped", label: "Stopped" },
					})),
				})
			}
			case "SentReply": {
				const text = message.text.trim()
				const parent = model.thread
				if (text === "" || parent === null) return model
				const turn = model.turn + 1
				const reply: ChannelMessage = { id: `r${turn}`, actor: me, at: model.now, body: text }
				return $.evolve({
					turn,
					threads: (all) => ({ ...all, [parent]: [...(all[parent] ?? []), reply] }),
					channels: model.channels.map((c) => ({ ...c, messages: c.messages.map((m) => m.id !== parent ? m : {
						...m,
						replies: {
							count: (m.replies?.count ?? 0) + 1,
							participants: [...(m.replies?.participants ?? []).filter((a) => a.id !== me.id), me],
							lastAt: model.now,
						},
					}) })),
				})
			}
			case "ReactedChannel": {
				const toggle = (m: ChannelMessage) => m.id === message.message ? { ...m, reactions: toggleReaction(m.reactions ?? [], message.emoji, message.on, me.name) } : m
				return $.evolve({
					channels: model.channels.map((c) => ({ ...c, messages: c.messages.map(toggle) })),
					threads: (all) => Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v.map(toggle)])),
				})
			}
			case "OpenedThread": return $.evolve({ thread: message.message })
			case "ClosedThread": return $.evolve({ thread: null })
			case "DismissedMessage": return $.evolve({ channels: model.channels.map((c) => ({ ...c, messages: c.messages.filter((m) => m.id !== message.message) })) })
			case "ChoseMove": {
				if (model.move._tag !== "Pending") return model
				const approved = message.choice === "approve"
				const turn = model.turn + 1
				const follow: ChannelMessage = approved
					? { id: `s${turn}`, actor: scout, onBehalfOf: me, at: model.now, status: { status: "succeeded", label: "Moved 3 issues to Payments" },
						body: "PAY-412 is **Urgent** and assigned to Ben; PAY-415 and PAY-418 are **High** in the Payments backlog. I posted a summary in #payments." }
					: { id: `s${turn}`, actor: scout, at: model.now, ephemeral: true, body: "Okay, I left the three issues in Triage." }
				return $.evolve({
					turn,
					move: { _tag: "Answered", choice: message.choice, actor: me, at: model.now },
					channels: inChannel("triage", (all) => [...all, follow]),
				})
			}
			case "ChangedSetting": return $.evolve({ settings: (s) => ({ ...s, [message.field]: message.on }) })
			case "EditedInstructions": return $.evolve({ settings: (s) => ({ ...s, instructions: message.text }) })
			case "EditedName": return $.evolve({ settings: (s) => ({ ...s, name: message.text }) })
		}
	},
	view: (h, model) => {
		const channel = model.channels.find((c) => c.id === model.view)
		const parent = model.thread === null ? undefined : model.channels.flatMap((c) => c.messages).find((m) => m.id === model.thread)
		const typing = model.working !== null && model.working.channel === channel?.id ? [scout] : []
		const channelEvents = {
			RequestedReaction: ({ message, emoji, on }: { readonly message: string; readonly emoji: string; readonly on: boolean }) => Message.ReactedChannel({ message, emoji, on }),
			RequestedOpenThread: ({ message }: { readonly message: string }) => Message.OpenedThread({ message }),
			RequestedDismiss: ({ message }: { readonly message: string }) => Message.DismissedMessage({ message }),
			RequestedAction: () => undefined,
		}
		const settingSwitch = (field: "mentionsOnly" | "askBeforeChanges" | "privateReplies", label: string) =>
			Switch(h, { key: field, checked: model.settings[field], label, onToggle: (on) => Message.ChangedSetting({ field, on }) })
		return StarterShell(h, {
			name: "Commons", breadcrumb: "Team", current: channel === undefined ? "Assistant settings" : `#${channel.name}`, tone: "ink", navLabel: "Channels",
			nav: [
				...model.channels.map((c) => StarterLink(h, { id: c.id, label: `# ${c.name}`, icon: "chat", active: model.view === c.id, select: Message.OpenedChannel({ channel: c.id }) })),
				StarterLink(h, { id: "settings", label: `${model.settings.name} settings`, icon: "pulse", active: model.view === "settings", select: Message.OpenedSettings() }),
			],
			children: [
				channel !== undefined &&
					h.header.key(`head:${channel.id}`).attrs(sx(styles.head)).children(
						h.h2.attrs(sx(styles.name)).children(`#${channel.name}`),
						h.span.attrs(sx(styles.topic)).children(channel.topic),
					),
				channel !== undefined && h.div.key("row").attrs(sx(styles.row)).children(
						h.div.attrs(sx(styles.timeline)).children(
							Channel(h, {
								key: channel.id,
								props: { label: `#${channel.name}`, messages: channel.messages, me: me.id, now: model.now, typing },
								onEmit: channelEvents,
								// Scout's approval sits in the timeline, in the message that asks for it
								renderBody: (m) => m.id !== moveApproval.message ? undefined : Approval(h, {
									key: moveApproval.id,
									props: { ...moveApproval, actor: scout, can: ["answer"], state: model.move,
										expires: model.move._tag === "Pending" ? "Expires in 30 min" : undefined },
									onEmit: { Chose: ({ choice }) => Message.ChoseMove({ choice }) },
								}),
							}),
							h.div.attrs(sx(styles.composer)).children(Composer(h, {
								key: `composer:${channel.id}`,
								props: {
									label: `Message #${channel.name}`,
									placeholder: `Message #${channel.name}… @${model.settings.name} to ask the agent`,
									mentionables: members,
									attachments: true,
									running: model.working?.channel === channel.id,
								},
								onEmit: {
									Sent: ({ text, mentions }) => Message.SentMessage({ text, mentions: mentions ?? [] }),
									Attached: () => undefined,
									RequestedStop: () => Message.StoppedScout(),
								},
							})),
						),
						ThreadPane(h, {
							props: { open: parent !== undefined, title: "Thread", subtitle: `#${channel.name}` },
							onEmit: { RequestedClose: () => Message.ClosedThread() },
							slots: {
								content: parent === undefined ? null : Channel(h, {
									key: `thread:${parent.id}`,
									props: { label: "Thread", messages: [parent, ...(model.threads[parent.id] ?? [])], me: me.id, now: model.now, thread: true },
									onEmit: channelEvents,
								}),
								composer: Composer(h, {
									key: "reply",
									props: { label: "Reply in thread", placeholder: "Reply…", mentionables: members, hints: false },
									onEmit: { Sent: ({ text }) => Message.SentReply({ text }), Attached: () => undefined, RequestedStop: () => undefined },
								}),
							},
						}),
					),
				model.view === "settings" && h.div.key("settings").attrs(sx(styles.settings)).children(
					h.section.attrs({ "aria-label": "Identity", ...sx(styles.card) }).children(
						h.div.attrs(sx(styles.identity)).children(
							h.span.attrs({ "aria-hidden": "true", ...sx(styles.mark) }).children(AgentMark(h, 26)),
							h.div.children(
								h.h3.attrs(sx(styles.cardTitle)).children(model.settings.name),
								h.p.attrs(sx(styles.note)).children("Answers when mentioned in a channel. Members can mention it with @."),
							),
						),
						FormField(h, { id: "assistant-name", label: "Name" }, (attrs) =>
							Input(h).attrs(attrs).value(model.settings.name).on("input", ({ value }) => Message.EditedName({ text: value }))),
						FormField(h, { id: "assistant-instructions", label: "Instructions", description: "What it does for this team, in plain words." }, (attrs) =>
							Textarea(h).attrs({ ...attrs, rows: "4" }).value(model.settings.instructions).on("input", ({ value }) => Message.EditedInstructions({ text: value }))),
					),
					h.section.attrs({ "aria-label": "Behavior", ...sx(styles.card) }).children(
						h.h3.attrs(sx(styles.cardTitle)).children("Behavior"),
						h.div.attrs(sx(styles.switches)).children(
							settingSwitch("mentionsOnly", "Only answer when mentioned"),
							settingSwitch("askBeforeChanges", "Ask before changing issues"),
							settingSwitch("privateReplies", "Reply privately when only one person needs to know"),
						),
						h.p.attrs(sx(styles.note)).children(
							StarterIcon(h, "check", 13), " Changes to issues always show an approval card in the channel while “Ask before changing issues” is on.",
						),
					),
				),
				model.view !== "settings" && channel === undefined && h.p.attrs(sx(starter.hint)).children("Pick a channel."),
			],
		})
	},
})

export const TeamAssistant = TeamAssistantApp.pipe(Component.provide(ReplyFromScout.sample))
