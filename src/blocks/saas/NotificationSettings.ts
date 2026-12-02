import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Checkbox } from "../../Checkbox.ts"
import { FormField, Select } from "../../FormControls.ts"
import { SettingsBody, SettingsSection } from "../../kit/Settings.ts"
import { sx } from "../../Sx.ts"
import { color, font, space } from "../../tokens.stylex.ts"
import { FormAlert } from "./AuthFrame.ts"

// Notification preferences as a matrix: what happens down the side, where it reaches you across the
// top (in the app, by email, on your phone). Each box applies at once. A column's head box turns the
// whole channel on or off, and shows mixed when only some are on. A box the app requires (billing
// emails to owners) shows its value, stays put, and says why. Below, how often email arrives.

export const NotificationChannel = Schema.Struct({ id: Schema.String, label: Schema.String })
export const NotificationEvent = Schema.Struct({
	id: Schema.String,
	label: Schema.String,
	description: Schema.optional(Schema.String),
	/** channels the person can't change here, with the reason shown under the row */
	locked: Schema.optional(Schema.Struct({ channels: Schema.Array(Schema.String), reason: Schema.String })),
})
export const NotificationGroup = Schema.Struct({ title: Schema.String, events: Schema.Array(NotificationEvent) })

export const NotificationSettingsProps = Schema.Struct({
	channels: Schema.Array(NotificationChannel),
	groups: Schema.Array(NotificationGroup),
	/** which channels are on, as `event:channel` keys */
	on: Schema.Array(Schema.String),
	digest: Schema.String,
	digestOptions: Schema.Array(Schema.Struct({ value: Schema.String, label: Schema.String })),
	/** why the last change didn't apply */
	error: Schema.optional(Schema.NullOr(Schema.String)),
})
export type NotificationSettingsProps = typeof NotificationSettingsProps.Type

export const NotificationSettingsMessage = UiSchema.TaggedEnum({
	ToggledCell: { event: Schema.String, channel: Schema.String, on: Schema.Boolean },
	ToggledColumn: { channel: Schema.String, on: Schema.Boolean },
	ChoseDigest: { digest: Schema.String },
})

export const NotificationSettingsEvents = UiSchema.TaggedEnum({
	/** turn these `event:channel` pairs on or off */
	RequestedChange: { keys: Schema.Array(Schema.String), on: Schema.Boolean },
	RequestedDigest: { digest: Schema.String },
})

const cellKey = (event: string, channel: string) => `${event}:${channel}`
const lockedOf = (event: typeof NotificationEvent.Type, channel: string) => event.locked?.channels.includes(channel) === true

const styles = stylex.create({
	table: { inlineSize: "100%", borderCollapse: "collapse", fontSize: font.sm },
	head: {
		paddingBlock: space.md,
		paddingInline: { default: space.xs, "@container (min-width: 560px)": space.md },
		textAlign: "center",
		fontWeight: 500,
		color: color.muted,
		width: { default: 56, "@container (min-width: 560px)": 96 },
		verticalAlign: "bottom",
	},
	headInner: { display: "grid", justifyItems: "center", gap: space.sm },
	group: {
		paddingTop: space.xl,
		paddingBottom: space.sm,
		textAlign: "start",
		fontSize: font.xs,
		fontWeight: 600,
		letterSpacing: "0.04em",
		textTransform: "uppercase",
		color: color.muted,
	},
	rowHead: { textAlign: "start", fontWeight: 400, paddingBlock: space.md, paddingInlineEnd: space.md, borderTopWidth: 1, borderTopStyle: "solid", borderTopColor: color.line },
	label: { display: "block", fontWeight: 500, color: color.fg, fontSize: font.base },
	description: { display: "block", color: color.muted, marginTop: 2, lineHeight: 1.45 },
	reason: { display: "block", color: color.muted, marginTop: space.xs, fontStyle: "italic" },
	cell: { textAlign: "center", borderTopWidth: 1, borderTopStyle: "solid", borderTopColor: color.line, verticalAlign: "middle" },
	digest: { paddingBlock: space.xl, maxWidth: 360 },
	// the box is 16px; a finger gets the cell around it
	hit: { position: "relative", "::after": { content: '""', position: "absolute", inset: { default: -4, "@media (pointer: coarse)": -12 } } },
})

export const NotificationSettings = Html.component({
	name: "NotificationSettings",
	props: NotificationSettingsProps,
	model: Schema.Null,
	message: NotificationSettingsMessage,
	events: NotificationSettingsEvents,
}).make({
	init: () => null,
	update: {
		ToggledCell: ($, { event, channel, on }) => $.emit(NotificationSettingsEvents.RequestedChange({ keys: [cellKey(event, channel)], on })),
		ToggledColumn: ($, { channel, on }) => {
			const keys = $.props.groups.flatMap((g) => g.events.filter((e) => !lockedOf(e, channel)).map((e) => cellKey(e.id, channel)))
			return $.emit(NotificationSettingsEvents.RequestedChange({ keys, on }))
		},
		ChoseDigest: ($, { digest }) => $.emit(NotificationSettingsEvents.RequestedDigest({ digest })),
	},
	view: (h) => {
		const props = h.props
		const on = new Set(props.on)
		const events = props.groups.flatMap((g) => g.events)
		const emailOn = events.some((e) => on.has(cellKey(e.id, "email")))
		return SettingsBody(h, {
			title: "Notifications",
			lead: "Choose what reaches you, and where.",
			children: [
				props.error != null && FormAlert(h, { tone: "danger", text: props.error }),
				SettingsSection(h, {
					title: "What you hear about",
					card: "plain",
					children: h.table.attrs(sx(styles.table)).children(
						h.thead.children(
							h.tr.children(
								h.th.attrs({ scope: "col", ...sx(styles.group) }).children("Activity"),
								props.channels.map((channel) => {
									const changeable = events.filter((e) => !lockedOf(e, channel.id))
									const count = changeable.filter((e) => on.has(cellKey(e.id, channel.id))).length
									const all = changeable.length > 0 && count === changeable.length
									return h.th.key(channel.id).attrs({ scope: "col", ...sx(styles.head) }).children(
										h.div.attrs(sx(styles.headInner)).children(
											h.span.attrs({ id: `notify-col-${channel.id}` }).children(channel.label),
											Checkbox(h, {
												key: `col-${channel.id}`,
												checked: all,
												indeterminate: count > 0 && !all,
												ariaLabel: `All ${channel.label.toLowerCase()} notifications`,
												style: styles.hit,
												onToggle: (checked) => NotificationSettingsMessage.ToggledColumn({ channel: channel.id, on: checked }),
											}),
										),
									)
								}),
							),
						),
						props.groups.map((group) =>
							h.tbody.key(group.title).children(
								h.tr.children(h.th.attrs({ scope: "colgroup", colspan: String(props.channels.length + 1), ...sx(styles.group) }).children(group.title)),
								group.events.map((event) =>
									h.tr.key(event.id).children(
										h.th.attrs({ scope: "row", ...sx(styles.rowHead) }).children(
											h.span.attrs({ id: `notify-${event.id}`, ...sx(styles.label) }).children(event.label),
											event.description !== undefined && h.span.attrs(sx(styles.description)).children(event.description),
											event.locked !== undefined && h.span.attrs(sx(styles.reason)).children(event.locked.reason),
										),
										props.channels.map((channel) => {
											const key = cellKey(event.id, channel.id)
											return h.td.key(channel.id).attrs(sx(styles.cell)).children(
												Checkbox(h, {
													key,
													checked: on.has(key),
													readOnly: lockedOf(event, channel.id),
													ariaLabel: `${event.label}: ${channel.label}`,
													style: styles.hit,
													onToggle: (checked) => NotificationSettingsMessage.ToggledCell({ event: event.id, channel: channel.id, on: checked }),
												}),
											)
										}),
									),
								),
							),
						),
					),
				}),
				SettingsSection(h, {
					title: "Email digest",
					description: emailOn ? "Activity you missed, gathered in one email." : "Turn on an email notification above to get a digest.",
					children: h.div.attrs(sx(styles.digest)).children(
						FormField(h, { id: "notify-digest", label: "Send a digest" }, (attrs) =>
							Select(h)
								.attrs({ ...attrs, name: "digest" })
								.disabled(!emailOn)
								.on("change", ({ value }) => NotificationSettingsMessage.ChoseDigest({ digest: value }))
								.children(props.digestOptions.map((o) => h.option.key(o.value).attrs({ value: o.value, selected: o.value === props.digest ? "" : undefined }).children(o.label))),
						),
					),
				}),
			],
		})
	},
})
