import { Command, Component, Mount, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema, Stream } from "effect"
import { Can } from "../domain/Permission.ts"
import { Popover } from "../Popover.ts"
import { type Style, sx } from "../Sx.ts"
import { color, font, motion, radius, shadow, space } from "../tokens.stylex.ts"
import { Item, Property, readValue, ValueView } from "./Property.ts"

// PageTitle: the top of a document. A large title the person types into, with "Untitled" until
// they do; an icon (an emoji) and a cover that "Add icon" and "Add cover" put there, showing as
// the header is hovered or focused; and, for a page that is a record in a database, its
// properties, read-only. Enter or Down at the end of the title goes on into the page's body.
//
//   PageTitle(h, {
//     props: { id: "spec", title: page.title, icon: page.icon, cover: page.cover, body: "spec-body" },
//     onEmit: { RequestedTitle: ({ title }) => ..., RequestedIcon: ({ icon }) => ..., RequestedCover: ({ cover }) => ... },
//   })
//
// The cover spans the header's width; the rest sits in a column `width` wide, the same column the
// body uses. A cover is an image address, or one of the built-in gradients ("gradient:dusk").

export const coverGradients = ["dusk", "meadow", "sand", "tide", "ember", "graphite"] as const
export type CoverGradient = (typeof coverGradients)[number]

/** The icons offered when the app passes none: calm, common page marks. */
export const pageIcons: ReadonlyArray<string> = [
	"📄", "📝", "📘", "📗", "📕", "📒", "🗂️", "📁", "📌", "📍", "🧭", "🗺️",
	"🚀", "🎯", "✅", "🧪", "🛠️", "⚙️", "🔒", "🔑", "💡", "🧠", "📊", "📈",
	"🗓️", "⏱️", "🌱", "🌊", "🔥", "⭐", "🎨", "🧩", "🏷️", "📣", "🤝", "👋",
]

export const PageTitleProps = Schema.Struct({
	/** unique on the page */
	id: Schema.String,
	/** the page's title; edits come back as `RequestedTitle` */
	title: Schema.String,
	/** an emoji, or null for none */
	icon: Schema.optional(Schema.NullOr(Schema.String)),
	/** an image address, or "gradient:<name>" for a built-in gradient; null for none */
	cover: Schema.optional(Schema.NullOr(Schema.String)),
	/** what an empty title shows; "Untitled" by default */
	placeholder: Schema.optional(Schema.String),
	/** the page's body: the `id` of the Editor that Enter at the end of the title goes on to */
	body: Schema.optional(Schema.String),
	/** a page that is a record: its fields and values, shown read-only under the title */
	record: Schema.optional(Schema.Struct({ fields: Schema.Array(Property), item: Item })),
	/** the icons to offer */
	icons: Schema.optional(Schema.Array(Schema.String)),
	/** the covers to offer: image addresses or gradients; the built-in gradients by default */
	covers: Schema.optional(Schema.Array(Schema.String)),
	/** "edit" by default: without it the title, icon and cover can't change */
	can: Schema.optional(Can(["edit"])),
	/** the column's width in pixels (720) */
	width: Schema.optional(Schema.Number),
	/** the locale numbers and dates are formatted in; the browser's by default */
	locale: Schema.optional(Schema.String),
})
export type PageTitleProps = typeof PageTitleProps.Type

const Picker = Schema.Literals(["icon", "cover"])
const PageTitleModel = Schema.Struct({ picker: Schema.NullOr(Picker) })

const PageTitleMessage = UiSchema.TaggedEnum({
	UpdatedTitle: { value: Schema.String },
	PressedTitleKey: { key: Schema.String, atEnd: Schema.Boolean },
	ClickedAddIcon: {},
	ClickedAddCover: {},
	ToggledPicker: { picker: Picker, open: Schema.Boolean },
	PickedIcon: { icon: Schema.NullOr(Schema.String) },
	PickedCover: { cover: Schema.NullOr(Schema.String) },
})

export const PageTitleEvents = UiSchema.TaggedEnum({
	/** the person changed the title */
	RequestedTitle: { id: Schema.String, title: Schema.String },
	/** the person picked an icon, or removed it (null) */
	RequestedIcon: { id: Schema.String, icon: Schema.NullOr(Schema.String) },
	/** the person picked a cover, or removed it (null) */
	RequestedCover: { id: Schema.String, cover: Schema.NullOr(Schema.String) },
})

const may = (props: PageTitleProps) => props.can === undefined || props.can.includes("edit")

/** Puts the caret at the start of an editor's first line. */
const FocusBody = Command.make("PageTitle.FocusBody", { args: { editor: Schema.String } }, ({ editor }) =>
	Effect.sync(() => {
		const root = document.querySelector<HTMLElement>(`[data-editor="${CSS.escape(editor)}"]`)
		if (root === null) return Component.noop
		root.focus()
		const first = root.querySelector("[data-text]")
		if (first !== null) {
			const range = document.createRange()
			range.setStart(first, 0)
			range.collapse(true)
			document.getSelection()?.removeAllRanges()
			document.getSelection()?.addRange(range)
		}
		return Component.noop
	}),
)

/** Keeps the field showing the title, also when the page was drawn on the server first. */
const ShowTitle = Mount.make("PageTitle.ShowTitle", { args: { value: Schema.String } }, (node: HTMLTextAreaElement, { value }, changes) => {
	const show = (next: string) => {
		if (node.value !== next) node.value = next
	}
	return Effect.sync(() => show(value)).pipe(
		Effect.andThen(Stream.runForEach(changes, (next) => Effect.sync(() => show(next.value)))),
		Effect.as(Component.noop),
	)
})

/** A cover's look: an image, or a gradient by name. */
export const coverOf = (cover: string): { readonly gradient: CoverGradient } | { readonly src: string } | null => {
	if (cover.startsWith("gradient:")) {
		const name = cover.slice("gradient:".length)
		return (coverGradients as ReadonlyArray<string>).includes(name) ? { gradient: name as CoverGradient } : null
	}
	return /^(https?:\/\/|\/|data:image\/)/u.test(cover) ? { src: cover } : null
}

const gradients = stylex.create({
	dusk: { backgroundImage: "linear-gradient(120deg, #f6d5c4 0%, #e8c3d8 45%, #b9c3ec 100%)" },
	meadow: { backgroundImage: "linear-gradient(120deg, #d7ecd2 0%, #b9dcc9 50%, #a7c9d9 100%)" },
	sand: { backgroundImage: "linear-gradient(120deg, #f3e7d2 0%, #ead5b5 55%, #d9c1a0 100%)" },
	tide: { backgroundImage: "linear-gradient(120deg, #cfe3f2 0%, #a9c8e8 50%, #8fa8d8 100%)" },
	ember: { backgroundImage: "linear-gradient(120deg, #f8d9b8 0%, #f0b49a 50%, #d98f8f 100%)" },
	graphite: { backgroundImage: "linear-gradient(120deg, #3a3f4b 0%, #262a33 60%, #1b1e25 100%)" },
})

const styles = stylex.create({
	header: { position: "relative", display: "flex", flexDirection: "column", minWidth: 0 },
	cover: {
		position: "relative",
		height: { default: 200, "@media (max-width: 640px)": 132 },
		overflow: "hidden",
		backgroundColor: color.raised,
	},
	// gradients sit a little quieter in the dark
	coverTint: { opacity: { default: 1, "@media (prefers-color-scheme: dark)": 0.78 } },
	coverFill: { position: "absolute", inset: 0 },
	coverImage: { display: "block", width: "100%", height: "100%", objectFit: "cover" },
	coverActions: {
		position: "absolute",
		insetInlineEnd: space.lg,
		bottom: space.md,
		display: "flex",
		gap: space.xs,
		opacity: { default: 0, ":focus-within": 1 },
		transitionProperty: "opacity",
		transitionDuration: motion.base,
		transitionTimingFunction: motion.ease,
	},
	coverActionsShown: { opacity: { default: 0, ":focus-within": 1, [stylex.when.ancestor(":hover")]: 1 } },
	column: {
		boxSizing: "border-box",
		width: "100%",
		marginInline: "auto",
		paddingInline: { default: 56, "@media (max-width: 640px)": space.xl },
	},
	iconRow: { position: "relative", height: 0 },
	icon: {
		display: "inline-flex",
		alignItems: "center",
		justifyContent: "center",
		width: 78,
		height: 78,
		padding: 0,
		borderWidth: 0,
		borderRadius: radius.md,
		backgroundColor: { default: "transparent", ":hover": color.hover },
		fontSize: 62,
		lineHeight: 1,
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	iconOnCover: { position: "absolute", top: -42, insetInlineStart: -6 },
	iconAlone: { marginTop: space.xxl, marginInlineStart: -6 },
	iconSpacer: { height: 40 },
	titleGap: { height: space.md },
	tools: {
		display: "flex",
		flexWrap: "wrap",
		gap: space.xxs,
		minHeight: 28,
		marginTop: space.lg,
		marginBottom: space.xxs,
		marginInlineStart: -6,
		opacity: { default: 0, ":focus-within": 1 },
		transitionProperty: "opacity",
		transitionDuration: motion.base,
		transitionTimingFunction: motion.ease,
	},
	toolsShown: { opacity: { default: 0, ":focus-within": 1, [stylex.when.ancestor(":hover")]: 1 } },
	tool: {
		display: "inline-flex",
		alignItems: "center",
		gap: space.sm,
		height: 28,
		paddingInline: space.sm,
		borderWidth: 0,
		borderRadius: radius.sm,
		backgroundColor: { default: "transparent", ":hover": color.hover },
		color: { default: color.faint, ":hover": color.muted },
		fontFamily: "inherit",
		fontSize: font.sm,
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	onCover: {
		backgroundColor: { default: `color-mix(in srgb, ${color.panel} 88%, transparent)`, ":hover": color.panel },
		color: { default: color.muted, ":hover": color.fg },
		boxShadow: shadow.sm,
		backdropFilter: "blur(6px)",
	},
	toolIcon: { width: 15, height: 15 },
	title: {
		boxSizing: "border-box",
		display: "block",
		width: "100%",
		margin: 0,
		padding: 0,
		borderWidth: 0,
		backgroundColor: "transparent",
		color: color.fg,
		fontFamily: "inherit",
		fontSize: { default: 40, "@media (max-width: 640px)": 32 },
		fontWeight: 650,
		lineHeight: 1.2,
		letterSpacing: "-0.025em",
		resize: "none",
		overflow: "hidden",
		fieldSizing: "content",
		outline: { default: "none", ":focus": "2px solid transparent" },
		"::placeholder": { color: `color-mix(in srgb, ${color.faint} 55%, transparent)` },
	},
	titleRead: { overflowWrap: "anywhere" },
	properties: {
		display: "grid",
		gridTemplateColumns: { default: "minmax(110px, 160px) minmax(0, 1fr)", "@media (max-width: 640px)": "minmax(88px, 112px) minmax(0, 1fr)" },
		alignItems: "center",
		columnGap: space.lg,
		rowGap: space.xxs,
		marginTop: space.xl,
		paddingBottom: space.lg,
		borderBottomWidth: 1,
		borderBottomStyle: "solid",
		borderBottomColor: color.line,
		fontSize: font.base,
	},
	propertyName: { minHeight: 30, display: "flex", alignItems: "center", color: color.faint, fontSize: font.sm },
	propertyValue: { minHeight: 30, display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.xs, minWidth: 0, margin: 0, color: color.fg },
	picker: { width: 300, padding: space.md },
	pickerHead: { display: "flex", alignItems: "center", justifyContent: "space-between", paddingBottom: space.sm, color: color.muted, fontSize: font.xs, fontWeight: 500 },
	icons: { display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: space.xxs },
	emoji: {
		height: 32,
		borderWidth: 0,
		borderRadius: radius.sm,
		backgroundColor: { default: "transparent", ":hover": color.hover },
		fontSize: 20,
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
	},
	covers: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: space.sm },
	swatch: {
		height: 44,
		padding: 0,
		borderWidth: 0,
		borderRadius: radius.sm,
		backgroundSize: "cover",
		backgroundPosition: "center",
		boxShadow: `inset 0 0 0 1px ${color.line}`,
		cursor: "pointer",
		overflow: "hidden",
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: 2,
	},
	swatchImage: { display: "block", width: "100%", height: "100%", objectFit: "cover" },
	remove: {
		height: 24,
		paddingInline: space.sm,
		borderWidth: 0,
		borderRadius: radius.sm,
		backgroundColor: { default: "transparent", ":hover": color.hover },
		color: color.muted,
		fontFamily: "inherit",
		fontSize: font.xs,
		cursor: "pointer",
	},
})

const Glyph = <M>(h: Html.H<M>, d: string) =>
	h.svg
		.attrs({ viewBox: "0 0 16 16", "aria-hidden": "true", fill: "none", stroke: "currentColor", "stroke-width": "1.35", "stroke-linecap": "round", "stroke-linejoin": "round", ...sx(styles.toolIcon) })
		.children(h.path.attr("d", d))

const SMILE = "M8 14.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM5.75 9.5s.75 1.25 2.25 1.25 2.25-1.25 2.25-1.25M6 6.25h.01M10 6.25h.01"
const IMAGE = "M2.5 3.5h11v9h-11zM2.5 10.5l3-3 3 3 2-2 3 3M10.25 6.25h.01"

const CoverView = <M>(h: Html.H<M>, cover: string) => {
	const look = coverOf(cover)
	if (look === null) return h.div.attrs(sx(styles.coverFill))
	return "gradient" in look
		? h.div.attrs(sx(styles.coverFill, gradients[look.gradient], styles.coverTint))
		: h.div.attrs(sx(styles.coverFill)).children(h.img.attrs({ src: look.src, alt: "", ...sx(styles.coverImage) }))
}

export const PageTitle = Html.component({
	name: "PageTitle",
	props: PageTitleProps,
	model: PageTitleModel,
	message: PageTitleMessage,
	events: PageTitleEvents,
}).make({
	init: () => ({ picker: null }),
	update: {
		UpdatedTitle: ($, { value }) =>
			may($.props) ? $.emit(PageTitleEvents.RequestedTitle({ id: $.props.id, title: value.replaceAll(/\n/gu, " ") })) : $.model,
		PressedTitleKey: ($, { key, atEnd }) => {
			const body = $.props.body
			if (body === undefined) return $.model
			if (key === "Enter" || (key === "ArrowDown" && atEnd)) return $.run(FocusBody.make({ editor: body }))
			return $.model
		},
		ClickedAddIcon: ($) => {
			if (!may($.props)) return $.model
			const icons = $.props.icons ?? pageIcons
			// a first icon at once, picked from the title so it stays the same for the same page
			const at = [...$.props.title].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % icons.length
			return $.emit(PageTitleEvents.RequestedIcon({ id: $.props.id, icon: icons[at] ?? "📄" }))
		},
		ClickedAddCover: ($) => {
			if (!may($.props)) return $.model
			const covers = $.props.covers ?? coverGradients.map((g) => `gradient:${g}`)
			const at = [...$.props.title].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % covers.length
			return $.emit(PageTitleEvents.RequestedCover({ id: $.props.id, cover: covers[at] ?? null }))
		},
		ToggledPicker: ($, { picker, open }) =>
			open ? $.evolve({ picker }) : $.model.picker === picker ? $.evolve({ picker: null }) : $.model,
		PickedIcon: ($, { icon }) => $.evolve({ picker: null }).emit(PageTitleEvents.RequestedIcon({ id: $.props.id, icon })),
		PickedCover: ($, { cover }) => $.evolve({ picker: null }).emit(PageTitleEvents.RequestedCover({ id: $.props.id, cover })),
	},
	view: (h, model) => {
		const p = h.props
		const edit = may(p)
		const icon = p.icon ?? null
		const cover = p.cover ?? null
		const iconPicker = h.id("icons")
		const coverPicker = h.id("covers")
		const width = { maxWidth: `${(p.width ?? 720) + 112}px` }
		const icons = p.icons ?? pageIcons
		const covers = p.covers ?? coverGradients.map((g) => `gradient:${g}`)
		return h.header.attrs({ ...sx(styles.header, stylex.defaultMarker()) }).children(
			cover !== null &&
				h.div.attrs(sx(styles.cover)).children(
					CoverView(h, cover),
					edit &&
						h.div.attrs(sx(styles.coverActions, styles.coverActionsShown)).children(
							h.button
								.attrs({ type: "button", popovertarget: coverPicker, ...sx(styles.tool, styles.onCover) })
								.children("Change cover"),
							h.button
								.attrs({ type: "button", ...sx(styles.tool, styles.onCover) })
								.on("click", PageTitleMessage.PickedCover({ cover: null }))
								.children("Remove"),
						),
				),
			h.div.attrs(sx(styles.column)).style(width).children(
				icon !== null &&
					(cover !== null
						? h.div.attrs(sx(styles.iconRow)).children(IconButton(h, icon, edit, iconPicker, styles.iconOnCover))
						: IconButton(h, icon, edit, iconPicker, styles.iconAlone)),
				icon !== null && cover !== null && h.div.attrs(sx(styles.iconSpacer)),
				edit && (icon === null || cover === null)
					? h.div.attrs(sx(styles.tools, styles.toolsShown)).children(
							icon === null &&
								h.button
									.attrs({ type: "button", ...sx(styles.tool) })
									.on("click", PageTitleMessage.ClickedAddIcon())
									.children(Glyph(h, SMILE), "Add icon"),
							cover === null &&
								h.button
									.attrs({ type: "button", ...sx(styles.tool) })
									.on("click", PageTitleMessage.ClickedAddCover())
									.children(Glyph(h, IMAGE), "Add cover"),
						)
					: h.div.attrs(sx(icon === null && cover === null ? styles.iconSpacer : styles.titleGap)),
				edit
					? h.textarea
							.attrs({
								rows: "1",
								"aria-label": "Page title",
								placeholder: p.placeholder ?? "Untitled",
								spellcheck: "true",
								...sx(styles.title),
							})
							.value(p.title)
							.onMount(ShowTitle({ value: p.title }))
							.on("input", ({ value }) => PageTitleMessage.UpdatedTitle({ value }))
							.on(
								"keydown",
								({ key, shift, ctrl, meta, alt, selectionStart }) => {
									if (shift || ctrl || meta || alt || p.body === undefined) return undefined
									if (key === "Enter") return PageTitleMessage.PressedTitleKey({ key, atEnd: true })
									const atEnd = (selectionStart ?? 0) >= p.title.length
									return key === "ArrowDown" && atEnd ? PageTitleMessage.PressedTitleKey({ key, atEnd }) : undefined
								},
								{ preventDefault: true },
							)
					: h.h1.attrs(sx(styles.title, styles.titleRead)).children(p.title === "" ? (p.placeholder ?? "Untitled") : p.title),
				p.record !== undefined &&
					h.dl.attrs({ "aria-label": "Properties", ...sx(styles.properties) }).children(
						...p.record.fields.flatMap((field) => [
							h.dt.key(`n:${field.key}`).attrs(sx(styles.propertyName)).children(field.label),
							h.dd
								.key(`v:${field.key}`)
								.attrs(sx(styles.propertyValue))
								.children(
									ValueView(h, {
										property: field,
										value: readValue(p.record!.item, field.key),
										labelEmpty: true,
										locale: p.locale,
									}),
								),
						]),
					),
			),
			edit &&
				Popover(h, {
					id: iconPicker,
					open: model.picker === "icon",
					onToggle: (open) => PageTitleMessage.ToggledPicker({ picker: "icon", open }),
					label: "Choose an icon",
					style: styles.picker,
					children: [
						h.div.attrs(sx(styles.pickerHead)).children(
							"Icon",
							icon !== null &&
								h.button
									.attrs({ type: "button", ...sx(styles.remove) })
									.on("click", PageTitleMessage.PickedIcon({ icon: null }))
									.children("Remove"),
						),
						h.div.attrs(sx(styles.icons)).children(
							...icons.map((emoji) =>
								h.button
									.key(emoji)
									.attrs({ type: "button", "aria-label": emoji, "aria-pressed": emoji === icon ? "true" : "false", ...sx(styles.emoji) })
									.on("click", PageTitleMessage.PickedIcon({ icon: emoji }))
									.children(emoji),
							),
						),
					],
				}),
			edit &&
				Popover(h, {
					id: coverPicker,
					open: model.picker === "cover",
					onToggle: (open) => PageTitleMessage.ToggledPicker({ picker: "cover", open }),
					label: "Choose a cover",
					placement: "bottom-end",
					style: styles.picker,
					children: [
						h.div.attrs(sx(styles.pickerHead)).children("Cover"),
						h.div.attrs(sx(styles.covers)).children(
							...covers.map((c) => {
								const look = coverOf(c)
								return h.button
									.key(c)
									.attrs({
										type: "button",
										"aria-label": look !== null && "gradient" in look ? `${look.gradient} gradient` : "Image",
										"aria-pressed": c === cover ? "true" : "false",
										...sx(styles.swatch, look !== null && "gradient" in look && gradients[look.gradient]),
									})
									.on("click", PageTitleMessage.PickedCover({ cover: c }))
									.children(look !== null && "src" in look && h.img.attrs({ src: look.src, alt: "", ...sx(styles.swatchImage) }))
							}),
						),
					],
				}),
		)
	},
})

const IconButton = <M>(h: Html.H<M>, icon: string, edit: boolean, picker: string, place: Style) =>
	edit
		? h.button
				.attrs({ type: "button", popovertarget: picker, "aria-label": `Page icon ${icon}, change it`, ...sx(styles.icon, place) })
				.children(icon)
		: h.span.attrs({ role: "img", "aria-label": "Page icon", ...sx(styles.icon, place) }).children(icon)
