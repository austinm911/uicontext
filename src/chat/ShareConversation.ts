import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../Button.ts"
import { CopyButton } from "../CopyButton.ts"
import { Dialog, DialogBody, DialogFooter, DialogHeader } from "../Dialog.ts"
import { formatCount } from "../domain/Format.ts"
import { relativeTime } from "../domain/Time.ts"
import { Switch } from "../Switch.ts"
import { sx } from "../Sx.ts"
import { color, corner, font, space, stroke, density } from "../tokens.stylex.ts"

// Share Conversation: a read-only link to a chat as it is now. The link is a snapshot: messages sent
// after it stay private until the person updates it, and the dialog says how many that is. Copy the
// link, update it, or delete it so it stops working. The app makes and stores the snapshot; every
// change arrives as a request, and the link comes back through `link`.
//
//   ShareConversation(h, { props: { open: model.sharing, title: chat.title, messages: chat.messages.length, link: chat.link, now },
//     onEmit: { RequestedClose: () => Msg.ClosedShare(), RequestedLink: ({ showName }) => Msg.CreatedLink({ showName }), ... } })

export const SharedLink = Schema.Struct({
	url: Schema.String,
	/** when the snapshot was taken, ISO */
	createdAt: Schema.String,
	/** how many messages the snapshot holds */
	messages: Schema.Number,
	/** the snapshot shows who wrote it */
	showName: Schema.Boolean,
})
export type SharedLink = typeof SharedLink.Type

export const ShareConversationEvents = UiSchema.TaggedEnum({
	RequestedClose: {},
	/** make a link to the chat as it is now */
	RequestedLink: { showName: Schema.Boolean },
	/** take the snapshot again, with the messages sent since */
	RequestedUpdate: { showName: Schema.Boolean },
	/** the link stops working */
	RequestedDelete: {},
})

const ShareConversationMessage = UiSchema.TaggedEnum({
	ClickedClose: {},
	ToggledShowName: { checked: Schema.Boolean },
	ClickedCreate: {},
	ClickedUpdate: {},
	ClickedDelete: {},
})

const styles = stylex.create({
	body: { display: "grid", gap: space.lg },
	preview: {
		display: "grid",
		gap: 2,
		padding: space.lg,
		borderRadius: corner.card,
		backgroundColor: color.raised,
		boxShadow: `inset 0 0 0 ${stroke.hairline} ${color.line}`,
	},
	previewTitle: { margin: 0, fontSize: font.base, fontWeight: 600, overflowWrap: "anywhere" },
	previewMeta: { margin: 0, color: color.muted, fontSize: font.sm, fontVariantNumeric: "tabular-nums" },
	linkRow: { display: "flex", alignItems: "center", gap: space.sm, minWidth: 0 },
	url: {
		boxSizing: "border-box",
		flexGrow: 1,
		minWidth: 0,
		height: { default: 32, "@media (pointer: coarse)": density.control },
		paddingInline: space.md,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.lineStrong,
		borderRadius: corner.control,
		backgroundColor: color.panel,
		color: color.fg,
		fontFamily: font.mono,
		fontSize: { default: font.sm, "@media (pointer: coarse)": "1rem" },
		textOverflow: "ellipsis",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	stale: {
		display: "flex",
		flexWrap: "wrap",
		alignItems: "center",
		justifyContent: "space-between",
		gap: space.md,
		margin: 0,
		paddingBlock: space.md,
		paddingInline: space.lg,
		borderRadius: corner.control,
		backgroundColor: `color-mix(in srgb, ${color.caution} 10%, ${color.panel})`,
		color: color.fg,
		fontSize: font.sm,
	},
	note: { margin: 0, color: color.muted, fontSize: font.sm, lineHeight: 1.5 },
	spacer: { flexGrow: 1 },
	busy: { color: color.muted, fontSize: font.sm },
})

export const ShareConversation = Html.component({
	name: "ShareConversation",
	props: Schema.Struct({
		open: Schema.Boolean,
		/** the chat's title, for the preview */
		title: Schema.String,
		/** how many messages the chat has now */
		messages: Schema.Number,
		/** the live link, or null before there is one */
		link: Schema.NullOr(SharedLink),
		/** the present, ISO, for "created 2 hours ago" */
		now: Schema.String,
		/** a request is on its way: the buttons wait */
		busy: Schema.optional(Schema.Boolean),
	}),
	model: Schema.Struct({ showName: Schema.Boolean }),
	message: ShareConversationMessage,
	events: ShareConversationEvents,
}).make({
	init: () => ({ showName: false }),
	update: {
		ClickedClose: ($) => $.emit(ShareConversationEvents.RequestedClose()),
		ToggledShowName: ($, { checked }) => $.evolve({ showName: checked }),
		ClickedCreate: ($) => ($.props.busy === true ? $.model : $.emit(ShareConversationEvents.RequestedLink({ showName: $.model.showName }))),
		ClickedUpdate: ($) => ($.props.busy === true ? $.model : $.emit(ShareConversationEvents.RequestedUpdate({ showName: $.props.link?.showName ?? $.model.showName }))),
		ClickedDelete: ($) => ($.props.busy === true ? $.model : $.emit(ShareConversationEvents.RequestedDelete())),
	},
	view: (h, model) => {
		const { open, title, messages, link, now } = h.props
		const busy = h.props.busy === true
		const since = link === null ? 0 : Math.max(0, messages - link.messages)
		const titleId = h.id("title")
		const descriptionId = h.id("description")
		return Dialog(h, {
			open,
			onClose: ShareConversationMessage.ClickedClose(),
			labelledBy: titleId,
			describedBy: descriptionId,
			size: "sm",
			children: [
				DialogHeader(h, {
					title: "Share chat",
					titleId,
					description: "Anyone with the link can read this chat as it is now. Messages you send later stay private.",
					descriptionId,
				}),
				DialogBody(h, [h.div.attrs(sx(styles.body)).children(
					h.div.attrs(sx(styles.preview)).children(
						h.p.attrs(sx(styles.previewTitle)).children(title),
						h.p.attrs(sx(styles.previewMeta)).children(
							link === null
								? formatCount(messages, "message")
								: `Shared ${formatCount(link.messages, "message")} · ${relativeTime(link.createdAt, now)}`,
						),
					),
					link === null
						? Switch(h, { checked: model.showName, label: "Show my name on the shared chat", onToggle: (checked) => ShareConversationMessage.ToggledShowName({ checked }) })
						: [
							h.div.key("link").attrs(sx(styles.linkRow)).children(
								h.input.attrs({ type: "text", readonly: "", value: link.url, "aria-label": "Link to the chat", ...sx(styles.url) }),
								CopyButton(h, { key: link.url, props: { value: link.url, label: "Copy link" } }),
							),
							since > 0 && h.p.key("stale").attrs({ role: "status", ...sx(styles.stale) }).children(
								`${formatCount(since, "message")} since you shared it ${since === 1 ? "isn't" : "aren't"} in the link.`,
								Button(h, { size: "sm" }).disabled(busy).on("click", ShareConversationMessage.ClickedUpdate()).children("Update link"),
							),
							h.p.key("note").attrs(sx(styles.note)).children(link.showName ? "The shared chat shows your name." : "The shared chat doesn't show your name."),
						],
				)]),
				DialogFooter(h, [
					link !== null && Button(h, { emphasis: "ghost", tone: "danger" }).disabled(busy).on("click", ShareConversationMessage.ClickedDelete()).children("Delete link"),
					h.span.attrs(sx(styles.spacer)),
					busy && h.span.attrs({ role: "status", ...sx(styles.busy) }).children("Saving…"),
					link === null
						? Button(h, { tone: "primary" }).disabled(busy).on("click", ShareConversationMessage.ClickedCreate()).children("Create link")
						: Button(h, {}).on("click", ShareConversationMessage.ClickedClose()).children("Done"),
				]),
			],
		})
	},
})
