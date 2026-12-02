import { Component, Mount, Subscription, UiSchema } from "@effect/ui"
import { Html, HtmlCommand } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema, Stream } from "effect"
import * as Agent from "../agent/Agent.ts"
import { Actor } from "../domain/Actor.ts"
import { Outcome, refusalOf } from "../domain/Outcome.ts"
import { buttonStyle } from "../Button.ts"
import { Avatar } from "../Glyph.ts"
import { Kbd } from "../Kbd.ts"
import { sx } from "../Sx.ts"
import { color, font, motion, radius, shadow, space } from "../tokens.stylex.ts"
import { insertMention, mentionMatches, mentionQuery, mentionSegments, mentionsIn } from "./Mention.ts"
import { makeRequestNonce } from "./RequestNonce.ts"

// K-COMPOSER: where a person writes to an agent or a channel. Enter sends, Shift+Enter starts a new
// line. Typing "@" offers the people and agents in `mentionables`; the picked name shows as a chip in
// the text, and `Sent` lists who the message mentions. Attached files show as previews (a thumbnail
// for an image) until the message is sent. While the agent runs (`running`), the send button turns
// into Stop until the person writes again; while it's busy, a message is queued instead (where the
// product queues). When the person can't send (a usage limit, no access), the composer says why
// instead of failing on send.

/** A file the person attached: plain facts about it, and a preview URL for an image. */
export const ComposerFile = Schema.Struct({
	name: Schema.String,
	size: Schema.Number,
	type: Schema.String,
	/** an object URL for an image's thumbnail, or null */
	preview: Schema.NullOr(Schema.String),
})
export type ComposerFile = typeof ComposerFile.Type

const ComposerMessage = UiSchema.TaggedEnum({
	ChangedDraft: { text: Schema.String, caret: Schema.optional(Schema.NullOr(Schema.Number)) },
	MovedCaret: { caret: Schema.NullOr(Schema.Number) },
	ChangedMode: { mode: Schema.String },
	SubmittedDraft: {},
	SettledSubmission: { outcome: Outcome },
	PickedFiles: { files: Schema.Array(ComposerFile) },
	ClickedRemoveFile: { index: Schema.Number },
	PressedMentionKey: { key: Schema.String },
	PickedMention: { actor: Schema.String },
	ClickedStop: {},
})

/** What the composer asks of the app. */
export const ComposerEvents = UiSchema.TaggedEnum({
	/** the person sent what they wrote, with the chosen mode; `queued` while the agent is busy */
	Sent: {
		text: Schema.String,
		mode: Schema.NullOr(Schema.String),
		queued: Schema.Boolean,
		request: Schema.optional(Schema.String),
		/** who the message mentions by "@Name", from `mentionables` */
		mentions: Schema.optional(Schema.Array(Actor)),
	},
	/** the person chose files to attach */
	Attached: { names: Schema.Array(Schema.String) },
	/** the person pressed Stop while the agent was running */
	RequestedStop: {},
})

const narrow = "@container composer (max-width: 420px)"
const mirrorText = {
	boxSizing: "border-box",
	width: "100%",
	paddingBlock: space.xs,
	paddingInline: space.sm,
	borderWidth: 0,
	fontFamily: "inherit",
	// 16px on touch screens, so a phone doesn't zoom into the field when it takes focus
	fontSize: { default: font.base, "@media (pointer: coarse)": "1rem" },
	lineHeight: 1.5,
	letterSpacing: "normal",
	whiteSpace: "pre-wrap",
	overflowWrap: "break-word",
} as const

const styles = stylex.create({
	// one white surface with a hairline and a soft drop; focus darkens the hairline and adds a halo
	composer: {
		position: "relative",
		containerName: "composer",
		containerType: "inline-size",
		display: "flex",
		flexDirection: "column",
		gap: space.xs,
		padding: space.md,
		borderRadius: radius.xl,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: { default: color.lineStrong, ":focus-within": color.controlLine },
		backgroundColor: color.panel,
		boxShadow: {
			default: shadow.sm,
			":focus-within": `0 0 0 3px color-mix(in srgb, ${color.fg} 6%, transparent)`,
		},
		transitionProperty: "border-color, box-shadow",
		transitionDuration: motion.base,
	},
	field: { position: "relative", display: "grid", minWidth: 0 },
	textarea: {
		...mirrorText,
		gridRow: "1", gridColumn: "1",
		minHeight: 44,
		maxHeight: 240,
		margin: 0,
		resize: "none",
		fieldSizing: "content",
		backgroundColor: "transparent",
		color: color.fg,
		caretColor: color.fg,
		outline: { default: "none", ":focus": "2px solid transparent" },
		"::placeholder": { color: color.faint },
	},
	// the same text under the field, invisible but for each mention's chip behind its name
	mirror: { ...mirrorText, gridRow: "1", gridColumn: "1", color: "transparent", pointerEvents: "none", userSelect: "none", overflow: "hidden" },
	chip: {
		borderRadius: radius.sm,
		backgroundColor: `color-mix(in srgb, ${color.info} 13%, transparent)`,
		boxShadow: `0 0 0 2px color-mix(in srgb, ${color.info} 13%, transparent)`,
	},
	agentChip: {
		backgroundColor: `color-mix(in srgb, ${color.agent} 14%, transparent)`,
		boxShadow: `0 0 0 2px color-mix(in srgb, ${color.agent} 14%, transparent)`,
	},
	// the typeahead opens above the field, so it never covers what the person is writing
	// in the top layer, anchored above the field, so no scrolling or clipping parent cuts it off
	mentions: {
		position: "fixed",
		inset: "auto",
		bottom: "anchor(top)",
		left: "anchor(left)",
		margin: 0,
		marginBottom: space.sm,
		positionTryFallbacks: "flip-block",
		boxSizing: "border-box",
		width: "min(20rem, calc(100vw - 32px))",
		color: color.fg,
		padding: space.xs,
		borderRadius: radius.lg,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.overlay,
		boxShadow: shadow.lg,
	},
	mentionHead: { paddingInline: space.sm, paddingBlock: space.xs, color: color.faint, fontSize: font.xs, fontWeight: 500 },
	option: {
		display: "flex",
		alignItems: "center",
		gap: space.md,
		width: "100%",
		minHeight: 34,
		paddingInline: space.sm,
		borderWidth: 0,
		borderRadius: radius.md,
		backgroundColor: { default: "transparent", ":hover": color.hover },
		color: color.fg,
		fontFamily: "inherit",
		fontSize: font.sm,
		textAlign: "start",
		cursor: "pointer",
	},
	optionActive: { backgroundColor: { default: color.selected, ":hover": color.selected } },
	optionName: { flexGrow: 1, minWidth: 0, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	optionKind: { color: color.faint, fontSize: font.xs },
	mentionFoot: {
		display: "flex",
		alignItems: "center",
		gap: space.md,
		marginBlockStart: space.xs,
		paddingInline: space.sm,
		paddingBlock: space.xs,
		borderTopWidth: 1,
		borderTopStyle: "solid",
		borderTopColor: color.line,
		color: color.faint,
		fontSize: font.xs,
	},
	hint: { display: "inline-flex", alignItems: "center", gap: space.xs },
	row: { display: "flex", alignItems: "center", gap: space.sm, minHeight: 32, minWidth: 0 },
	spacer: { flexGrow: 1 },
	hints: {
		display: { default: "inline-flex", [narrow]: "none", "@media (hover: none)": "none" },
		alignItems: "center",
		gap: space.md,
		color: color.faint,
		fontSize: font.xs,
		whiteSpace: "nowrap",
	},
	reason: { fontSize: font.sm, color: color.warning },
	progress: { fontSize: font.sm, color: color.muted },
	refusal: { margin: 0, fontSize: font.sm, color: color.danger },
	select: {
		appearance: "none",
		height: 28,
		paddingInlineStart: space.sm,
		paddingInlineEnd: 24,
		backgroundImage: `linear-gradient(45deg, transparent calc(50% - .75px), ${color.muted} calc(50% - .75px), ${color.muted} calc(50% + .75px), transparent calc(50% + .75px)), linear-gradient(-45deg, transparent calc(50% - .75px), ${color.muted} calc(50% - .75px), ${color.muted} calc(50% + .75px), transparent calc(50% + .75px))`,
		backgroundRepeat: "no-repeat",
		backgroundPosition: "right 12px center, right 8px center",
		backgroundSize: "4px 4px",
		borderRadius: radius.full,
		borderWidth: 0,
		backgroundColor: { default: "transparent", ":hover": color.hover },
		color: color.muted,
		fontFamily: "inherit",
		fontSize: font.sm,
		cursor: "pointer",
	},
	// the native picker stays in the page for keyboards and assistive tech; a round icon button shows it
	attach: {
		position: "relative",
		display: "inline-grid",
		placeItems: "center",
		flexShrink: 0,
		width: 28,
		height: 28,
		borderRadius: radius.full,
		color: { default: color.muted, ":hover": color.fg },
		backgroundColor: { default: "transparent", ":hover": color.hover },
		cursor: "pointer",
		outline: { default: "none", ":focus-within": `2px solid ${color.focusRing}` },
		outlineOffset: 2,
	},
	attachDisabled: { opacity: 0.5, cursor: "not-allowed", pointerEvents: "none" },
	file: { position: "absolute", width: 1, height: 1, opacity: 0, overflow: "hidden", clipPath: "inset(50%)" },
	icon16: { display: "block", width: 16, height: 16 },
	// attachments sit above the text as small cards: a thumbnail for an image, a tile for the rest
	files: { display: "flex", flexWrap: "wrap", gap: space.sm, margin: 0, padding: `${space.xs} ${space.xs} 0`, listStyle: "none" },
	fileCard: {
		position: "relative",
		display: "flex",
		alignItems: "center",
		gap: space.sm,
		maxWidth: 220,
		height: 48,
		paddingInlineStart: 4,
		paddingInlineEnd: space.md,
		borderRadius: radius.lg,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.raised,
	},
	thumb: { display: "block", flexShrink: 0, width: 40, height: 40, borderRadius: radius.md, objectFit: "cover", backgroundColor: color.hover },
	fileTile: { display: "grid", placeItems: "center", flexShrink: 0, width: 40, height: 40, borderRadius: radius.md, backgroundColor: color.panel,
		boxShadow: `inset 0 0 0 1px ${color.line}`, color: color.muted, fontSize: 10, fontWeight: 600, letterSpacing: "0.02em" },
	fileText: { display: "flex", flexDirection: "column", minWidth: 0, lineHeight: 1.3 },
	fileName: { fontSize: font.xs, fontWeight: 500, color: color.fg, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	fileMeta: { fontSize: font.xs, color: color.faint },
	remove: {
		position: "absolute",
		insetBlockStart: -6,
		insetInlineEnd: -6,
		display: "grid",
		placeItems: "center",
		width: 20,
		height: 20,
		padding: 0,
		borderWidth: 0,
		borderRadius: radius.full,
		backgroundColor: color.fg,
		color: color.panel,
		cursor: "pointer",
		opacity: { default: 0, [stylex.when.ancestor(":hover")]: 1, ":focus-visible": 1, "@media (hover: none)": 1 },
		transitionProperty: "opacity",
		transitionDuration: motion.fast,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: 1,
	},
	// a round ink button with an arrow, the shape people know from chat apps; Stop takes its place
	send: {
		width: 32,
		height: 32,
		paddingInline: 0,
		borderRadius: radius.full,
		// unavailable reads as the same button, faded: never a dead gray
		opacity: { default: 1, ":disabled": 0.3 },
	},
	stopIcon: { display: "block", width: 10, height: 10, borderRadius: 2, backgroundColor: "currentColor" },
})

type ComposerProps = {
	readonly agentId?: string | undefined
	readonly label: string
	readonly placeholder?: string | undefined
	readonly busy?: boolean | undefined
	readonly running?: boolean | undefined
	readonly disabledReason?: string | null | undefined
	readonly mentionables?: ReadonlyArray<Actor> | undefined
}

const ComposerModel = Schema.Struct({
	draft: Schema.String,
	caret: Schema.optional(Schema.NullOr(Schema.Number)),
	mode: Schema.NullOr(Schema.String),
	files: Schema.Array(ComposerFile),
	/** the highlighted typeahead choice; null when the person dismissed it for this query */
	mention: Schema.optional(Schema.NullOr(Schema.Number)),
	submission: Schema.optional(Schema.Struct({
		nonce: Schema.String,
		sequence: Schema.Number,
		request: Schema.NullOr(Schema.String),
		refusal: Schema.NullOr(Schema.String),
		accepted: Schema.NullOr(Schema.String),
	})),
})
type ComposerModel = typeof ComposerModel.Type

const Draft = Html.ref("Composer.draft", "textarea")

/** Anchors the typeahead to the field through the CSSOM (anchor names are per instance). */
const AnchorTo = Mount.makeStream("Composer.AnchorTo", { args: { anchor: Schema.String } }, (node: HTMLElement, args) =>
	Stream.callback<never>(() =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const anchor = document.getElementById(args.anchor)
				if (anchor === null) return () => {}
				if (CSS.supports("anchor-name: --a")) {
					const name = `--${args.anchor.replaceAll(/[^a-zA-Z0-9_-]/gu, "-")}`
					anchor.style.setProperty("anchor-name", name)
					node.style.setProperty("position-anchor", name)
					return () => anchor.style.removeProperty("anchor-name")
				}
				const rect = anchor.getBoundingClientRect()
				node.style.setProperty("left", `${rect.left}px`)
				node.style.setProperty("bottom", `${window.innerHeight - rect.top + 6}px`)
				return () => {}
			}),
			(cleanup) => Effect.sync(cleanup),
		),
	),
)
const silent = () => Component.noop

const initializeSubmission = () => ({ nonce: makeRequestNonce(), sequence: 0, request: null, refusal: null, accepted: null })
const isSending = (model: ComposerModel) => model.submission?.request != null
const canSubmit = (model: ComposerModel, props: ComposerProps) =>
	(props.disabledReason ?? null) === null && !isSending(model) && model.draft.trim() !== ""
/** Stop shows in the send button's place while the agent runs and there's nothing to send. */
const showsStop = (model: ComposerModel, props: ComposerProps) =>
	props.running === true && model.draft.trim() === "" && !isSending(model)

/** The typeahead's choices at the caret, or none when it's closed or dismissed. */
const mentionChoices = (model: ComposerModel, props: ComposerProps) => {
	if (model.mention === null || (props.mentionables ?? []).length === 0) return []
	const query = mentionQuery(model.draft, model.caret)
	return query === null ? [] : mentionMatches(props.mentionables ?? [], query)
}

const fileSize = (bytes: number) =>
	bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`
const extensionOf = (name: string) => {
	const dot = name.lastIndexOf(".")
	return dot <= 0 ? "FILE" : name.slice(dot + 1, dot + 5).toUpperCase()
}
/** A thumbnail for an image the browser can show; nothing for other files (or off the browser). */
const previewOf = (file: File) =>
	file.type.startsWith("image/") && typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
		? URL.createObjectURL(file)
		: null

const ComposerSnapshot = Schema.Struct({
	draft: Schema.String,
	busy: Schema.Boolean,
	disabledReason: Schema.NullOr(Schema.String),
	sending: Schema.optional(Schema.Boolean),
	refusal: Schema.optional(Schema.String),
	mentionable: Schema.optional(Schema.Array(Schema.String)),
})

/** Agents write a message and send it, as a person would. */
const ComposerAgent = Agent.contract<ComposerModel, ComposerProps, typeof ComposerMessage.Type, typeof ComposerSnapshot.Type>({
	component: "Composer",
	message: ComposerMessage,
	id: (props) => props.agentId ?? `composer:${props.label}`,
	label: (_model, props) => props.label,
	snapshot: {
		schema: ComposerSnapshot,
		from: (model, props) => ({
			draft: model.draft,
			busy: props.busy === true,
			disabledReason: props.disabledReason ?? null,
			sending: model.submission === undefined ? undefined : isSending(model),
			refusal: model.submission?.refusal ?? undefined,
			mentionable: props.mentionables === undefined ? undefined : props.mentionables.map((a) => a.name),
		}),
	},
	actions: {
		ChangedDraft: {
			description: 'Write the message (replaces the draft). Mention someone with "@Name" (see mentionable)',
			enabled: (model, props) => (props.disabledReason ?? null) === null && !isSending(model),
		},
		SubmittedDraft: {
			description: "Send the draft",
			enabled: canSubmit,
			settled: (model) => !isSending(model),
		},
	},
})

export const Composer = Html.component({
	name: "Composer",
	props: Schema.Struct({
		/** the id agents see this composer by; derived from `label` when left out */
		agentId: Schema.optional(Schema.String),
		/** the field's accessible name: "Message the agent" */
		label: Schema.String,
		/** hint text in the empty field; "Write a message…" when left out */
		placeholder: Schema.optional(Schema.String),
		/** the agent is working: sending queues the message */
		busy: Schema.optional(Schema.Boolean),
		/** the agent is running a reply: with nothing written, the send button is Stop */
		running: Schema.optional(Schema.Boolean),
		/** why the person can't send right now ("You've used this week's limit"), or null */
		disabledReason: Schema.optional(Schema.NullOr(Schema.String)),
		/** modes or models to pick from ("Agent", "Ask"); the first is the default */
		modes: Schema.optional(Schema.Array(Schema.Struct({ id: Schema.String, label: Schema.String }))),
		/** let the person attach files */
		attachments: Schema.optional(Schema.Boolean),
		/** who "@" offers: the channel's members and agents */
		mentionables: Schema.optional(Schema.Array(Actor)),
		/** show the keyboard hints beside the send button (on by default where there's room) */
		hints: Schema.optional(Schema.Boolean),
		/**
		 * The app's answer to the latest send (`Sent.request`). Pass null on the first mount to keep the
		 * draft until the app accepts it; a refusal keeps the draft and shows the reason.
		 */
		outcome: Schema.optional(Schema.NullOr(Outcome)),
	}),
	model: ComposerModel,
	message: ComposerMessage,
	events: ComposerEvents,
	restore: (model, props) => ({
		...model,
		// object URLs don't outlive the page
		files: model.files.map((file) => ({ ...file, preview: null })),
		submission: props.outcome === undefined ? undefined : initializeSubmission(),
	}),
}).make({
	init: ($) => ({
		draft: "",
		caret: null,
		mode: $.props.modes?.[0]?.id ?? null,
		files: [],
		mention: 0,
		submission: $.props.outcome === undefined ? undefined : initializeSubmission(),
	}),
	subscriptions: ($) => {
		const outcome = $.props.outcome
		return [
			ComposerAgent($),
			outcome != null && outcome._tag !== "Pending" && outcome.request === $.model.submission?.request &&
				Subscription.make("composer-submission", outcome.request, () =>
					Stream.make(ComposerMessage.SettledSubmission({ outcome })),
				),
		]
	},
	update: {
		ChangedDraft: ($, { text, caret }) => isSending($.model) ? $.model : $.evolve({ draft: text, caret: caret ?? null, mention: 0 }),
		MovedCaret: ($, { caret }) => $.model.caret === caret ? $.model : $.evolve({ caret }),
		ChangedMode: ($, { mode }) => isSending($.model) ? $.model : $.evolve({ mode }),
		PickedFiles: ($, { files }) => isSending($.model)
			? $.model
			: $.evolve({ files }).emit(ComposerEvents.Attached({ names: files.map((f) => f.name) })),
		ClickedRemoveFile: ($, { index }) => {
			if (isSending($.model) || index < 0 || index >= $.model.files.length) return $.model
			const files = $.model.files.filter((_, i) => i !== index)
			return $.evolve({ files }).emit(ComposerEvents.Attached({ names: files.map((f) => f.name) }))
		},
		PressedMentionKey: ($, { key }) => {
			const choices = mentionChoices($.model, $.props)
			if (choices.length === 0) return $.model
			const index = Math.min($.model.mention ?? 0, choices.length - 1)
			if (key === "ArrowDown" || key === "ArrowUp") {
				return $.evolve({ mention: (index + (key === "ArrowDown" ? 1 : -1) + choices.length) % choices.length })
			}
			if (key === "Escape") return $.evolve({ mention: null })
			const next = insertMention($.model.draft, $.model.caret, choices[index]!)
			return $.evolve({ draft: next.text, caret: next.caret, mention: 0 })
				.run(HtmlCommand.select(Draft, silent, { start: next.caret }))
		},
		PickedMention: ($, { actor }) => {
			const who = ($.props.mentionables ?? []).find((a) => a.id === actor)
			if (who === undefined || isSending($.model)) return $.model
			const next = insertMention($.model.draft, $.model.caret, who)
			return $.evolve({ draft: next.text, caret: next.caret, mention: 0 })
				.run(HtmlCommand.focus(Draft, silent))
				.run(HtmlCommand.select(Draft, silent, { start: next.caret }))
		},
		ClickedStop: ($) => $.props.running === true ? $.emit(ComposerEvents.RequestedStop()) : $.model,
		SubmittedDraft: ($) => {
			if (!canSubmit($.model, $.props)) return $.model
			const { draft, mode, submission } = $.model
			const text = draft.trim()
			const mentions = $.props.mentionables === undefined ? undefined : [...mentionsIn(text, $.props.mentionables)]
			const sent = { text, mode, queued: $.props.busy === true, ...(mentions === undefined ? {} : { mentions }) }
			if (submission === undefined) {
				return $.evolve({ draft: "", caret: null, files: [] }).emit(ComposerEvents.Sent(sent))
			}
			const request = `${submission.nonce}.${submission.sequence}`
			return $.evolve({
				submission: { ...submission, sequence: submission.sequence + 1, request, refusal: null },
			}).emit(ComposerEvents.Sent({ ...sent, request }))
		},
		SettledSubmission: ($, { outcome }) => {
			const { submission } = $.model
			if (outcome._tag === "Pending" || submission?.request !== outcome.request) return $.model
			const settled = { ...submission, request: null, refusal: refusalOf(outcome) }
			return outcome._tag === "Accepted"
				? $.evolve({ draft: "", caret: null, files: [], submission: { ...settled, accepted: outcome.request } })
				: $.evolve({ submission: settled })
		},
	},
	view: (h, model) => {
		const blocked = (h.props.disabledReason ?? null) !== null
		const sending = isSending(model)
		const refusal = model.submission?.refusal
		const mentionables = h.props.mentionables ?? []
		const choices = mentionChoices(model, h.props)
		const active = Math.min(model.mention ?? 0, Math.max(0, choices.length - 1))
		const listId = h.id("mentions")
		const fieldId = h.id("field")
		const stop = showsStop(model, h.props)
		const segments = mentionables.length === 0 ? [] : mentionSegments(model.draft, mentionables)
		const hasChips = segments.some((s) => s._tag === "Mention")
		return h.form
			.attrs({ "aria-label": h.props.label, ...sx(styles.composer) })
			.on("submit", ComposerMessage.SubmittedDraft())
			.children(
				choices.length > 0 &&
					h.div.key("mentions").attrs(sx(styles.mentions)).popover("manual", true).onMount(AnchorTo({ anchor: fieldId })).children(
						h.div.attrs({ "aria-hidden": "true", ...sx(styles.mentionHead) }).children("Mention"),
						h.div.attrs({ id: listId, role: "listbox", "aria-label": "People and agents" }).children(
							...choices.map((a, i) =>
								h.button.key(a.id)
									.attrs({
										type: "button",
										id: `${listId}-${i}`,
										role: "option",
										tabindex: "-1",
										"aria-selected": String(i === active),
										...sx(styles.option, i === active && styles.optionActive),
									})
									.on("mousedown", ComposerMessage.PickedMention({ actor: a.id }), { preventDefault: true })
									.children(
										Avatar(h, { id: a.id, name: a.name, agent: a.kind !== "person" }, 22),
										h.span.attrs(sx(styles.optionName)).children(a.name),
										h.span.attrs(sx(styles.optionKind)).children(a.kind === "person" ? "" : "Agent"),
									),
							),
						),
						h.div.attrs({ "aria-hidden": "true", ...sx(styles.mentionFoot) }).children(
							h.span.attrs(sx(styles.hint)).children(Kbd(h, ["up"], { size: "sm" }), Kbd(h, ["down"], { size: "sm" }), "to choose"),
							h.span.attrs(sx(styles.hint)).children(Kbd(h, "enter", { size: "sm" }), "to pick"),
							h.span.attrs(sx(styles.hint)).children(Kbd(h, "esc", { size: "sm" }), "to dismiss"),
						),
					),
				model.files.length > 0 &&
					h.ul.key("files").attrs({ "aria-label": "Attached files", ...sx(styles.files) }).children(
						...model.files.map((file, i) =>
							h.li.key(`${i}:${file.name}`).attrs({ title: file.name, ...sx(styles.fileCard, stylex.defaultMarker()) }).children(
								file.preview !== null
									? h.img.attrs({ src: file.preview, alt: "", width: "40", height: "40", ...sx(styles.thumb) })
									: h.span.attrs({ "aria-hidden": "true", ...sx(styles.fileTile) }).children(extensionOf(file.name)),
								h.span.attrs(sx(styles.fileText)).children(
									h.span.attrs(sx(styles.fileName)).children(file.name),
									h.span.attrs(sx(styles.fileMeta)).children(fileSize(file.size)),
								),
								!sending && h.button
									.attrs({ type: "button", "aria-label": `Remove ${file.name}`, title: "Remove", ...sx(styles.remove) })
									.on("click", ComposerMessage.ClickedRemoveFile({ index: i }))
									.children(h.svg.attrs({ viewBox: "0 0 10 10", width: "10", height: "10", "aria-hidden": "true" }).children(
										h.path.attrs({ d: "M2.5 2.5l5 5M7.5 2.5l-5 5", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round" }),
									)),
							),
						),
					),
				h.div.key("field").attrs({ id: fieldId, ...sx(styles.field) }).children(
					hasChips && h.div.key("mirror").attrs({ "aria-hidden": "true", ...sx(styles.mirror) }).children(
						...segments.map((s, i) => s._tag === "Text"
							? s.text
							: h.span.key(`m${i}`).attrs(sx(styles.chip, s.actor.kind !== "person" && styles.agentChip)).children(s.text)),
						// a trailing line break needs something after it to take up its line
						"​",
					),
					h.textarea.key("draft")
						.ref(Draft)
						.attrs({
							"aria-label": h.props.label,
							placeholder: h.props.placeholder ?? (mentionables.length > 0 ? "Write a message… @ to mention" : "Write a message…"),
							rows: "2",
							readonly: sending ? "" : undefined,
							"aria-controls": choices.length > 0 ? listId : undefined,
							"aria-expanded": mentionables.length > 0 ? String(choices.length > 0) : undefined,
							"aria-autocomplete": mentionables.length > 0 ? "list" : undefined,
							"aria-activedescendant": choices.length > 0 ? `${listId}-${active}` : undefined,
							...sx(styles.textarea),
						})
						.disabled(blocked)
						.value(model.draft)
						.on("input", ({ value, selectionStart }) => ComposerMessage.ChangedDraft({ text: value, caret: selectionStart }))
						.on("selectionchange", ({ selectionStart }) => ComposerMessage.MovedCaret({ caret: selectionStart }))
						.on(
							"keydown",
							({ key, shift, composing }) => composing
								? undefined
								: choices.length > 0 && ["ArrowDown", "ArrowUp", "Enter", "Tab", "Escape"].includes(key)
									? ComposerMessage.PressedMentionKey({ key })
									: key === "Enter" && !shift
										? ComposerMessage.SubmittedDraft()
										: undefined,
							{ preventDefault: true },
						),
				),
				refusal != null && h.p.key("refusal").attrs({ role: "alert", ...sx(styles.refusal) }).children(refusal),
				h.div.key("actions").attrs(sx(styles.row)).children(
					(h.props.modes?.length ?? 0) > 1 &&
						h.select
							.attrs({ "aria-label": "Mode", ...sx(styles.select) })
							.disabled(sending)
							.value(model.mode ?? "")
							.on("change", ({ value }) => ComposerMessage.ChangedMode({ mode: value }))
							.children(...(h.props.modes ?? []).map((m) => h.option.attrs({ value: m.id }).children(m.label))),
					h.props.attachments === true &&
						h.label.key("attach").attrs({ title: "Attach files", ...sx(styles.attach, sending && styles.attachDisabled) }).children(
							h.svg
								.attrs({ viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true", ...sx(styles.icon16) })
								.children(
									h.path.attrs({
										d: "m13.5 7.5-5.3 5.3a3.2 3.2 0 0 1-4.5-4.5l5.6-5.6a2.1 2.1 0 0 1 3 3L6.7 11.3a1 1 0 0 1-1.5-1.5l5-5",
										stroke: "currentColor",
										"stroke-width": "1.5",
										"stroke-linecap": "round",
										"stroke-linejoin": "round",
									}),
								),
							h.input.key(model.submission?.accepted ?? "attachments")
								.attrs({ type: "file", multiple: "", "aria-label": "Attach files", ...sx(styles.file) })
								.disabled(sending)
								.on("change", ({ files }) => ComposerMessage.PickedFiles({
									files: files.map((f) => ({ name: f.name, size: f.size, type: f.type, preview: previewOf(f) })),
								})),
						),
					blocked && h.span.attrs({ role: "status", ...sx(styles.reason) }).children(h.props.disabledReason ?? ""),
					sending && h.span.key("progress").attrs({ role: "status", ...sx(styles.progress) })
						.children(h.props.busy === true ? "Queuing…" : "Sending…"),
					h.span.attrs(sx(styles.spacer)),
					h.props.hints !== false && !blocked && !sending &&
						h.span.key("hints").attrs({ "aria-hidden": "true", ...sx(styles.hints) }).children(
							!stop && h.span.attrs(sx(styles.hint)).children(Kbd(h, "enter", { size: "sm" }), h.props.busy === true ? "to queue" : "to send"),
							h.span.attrs(sx(styles.hint)).children(Kbd(h, "shift+enter", { size: "sm" }), "new line"),
						),
					// one slot: Send, or Stop while the agent runs and nothing is written
					stop
						? h.button.key("send")
							.attrs({ type: "button", "aria-label": "Stop", title: "Stop", ...sx(...buttonStyle({ tone: "primary", style: styles.send })) })
							.on("click", ComposerMessage.ClickedStop())
							.children(h.span.attrs({ "aria-hidden": "true", ...sx(styles.stopIcon) }))
						: h.button.key("send")
							.attrs({
								type: "submit",
								"aria-label": h.props.busy === true ? "Queue" : "Send",
								title: h.props.busy === true ? "Queue" : "Send",
								"aria-disabled": sending ? "true" : undefined,
								...sx(...buttonStyle({ tone: "primary", style: styles.send })),
							})
							.disabled(blocked || model.draft.trim() === "")
							.children(
								h.svg
									.attrs({ viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true", ...sx(styles.icon16) })
									.children(
										h.path.attrs({
											d: "M8 13V3M3.5 7.5 8 3l4.5 4.5",
											stroke: "currentColor",
											"stroke-width": "1.75",
											"stroke-linecap": "round",
											"stroke-linejoin": "round",
										}),
									),
							),
				),
			)
	},
})
