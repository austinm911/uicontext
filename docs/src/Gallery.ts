import { Command, Component, Subscription, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Queue, Schema, Stream } from "effect"
import { Button as RegistryButton, ButtonLink } from "../../registry/button.ts"
import { Button, Toggle, buttonStyle } from "../../src/Button.ts"
import { Dialog, DialogFooter, DialogHeader } from "../../src/Dialog.ts"
import { Picker } from "../../src/Picker.ts"
import { Popover, PopoverTrigger } from "../../src/Popover.ts"
import { sx } from "../../src/Sx.ts"
import {
	builderColor,
	builderScheme,
	scheme,
	trackerColor,
	trackerScheme,
	workspaceColor,
	workspaceFont,
	workspaceScheme,
} from "../../src/themes.stylex.ts"
import { color, font, radius, space } from "../../src/tokens.stylex.ts"
import { Emphasis, Size, Tone } from "../../src/variants.ts"
import { Catalog } from "./Catalog.ts"
import { isSectionSlug, renderPreview, sectionSlugs } from "./sections/index.ts"

// Every component, in every theme, light and dark, with a live switcher.

const Theme = Schema.Literals(["neutral", "tracker", "workspace", "builder"])
const Scheme = Schema.Literals(["system", "light", "dark"])

const GalleryMessage = UiSchema.TaggedEnum({
	ChoseTheme: { theme: Theme },
	ChoseScheme: { scheme: Scheme },
	ToggledBold: {},
	ClickedOpenDialog: {},
	ClosedDialog: {},
	ToggledPopover: { open: Schema.Boolean },
	PickedStatus: { value: Schema.String },
	ChangedPreview: { slug: Schema.String },
	ChangedHash: { slug: Schema.String },
})

const PreviewHashChanged = Subscription.make(
	"Gallery.PreviewHashChanged",
	Stream.callback<typeof GalleryMessage.Type>((queue) =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const notify = () => Queue.offerUnsafe(queue, GalleryMessage.ChangedHash({ slug: location.hash.slice(1) }))
				window.addEventListener("hashchange", notify)
				return () => window.removeEventListener("hashchange", notify)
			}),
			(cleanup) => Effect.sync(cleanup),
		)),
)

const SetPreviewHash = Command.make("Gallery.SetPreviewHash", { args: { slug: Schema.String } }, ({ slug }) =>
	Effect.sync(() => {
		const url = new URL(location.href)
		url.hash = slug
		history.replaceState(history.state, "", url)
		return Component.noop
	}),
)

const styles = stylex.create({
	page: { minHeight: "100dvh", backgroundColor: color.app, color: color.fg, fontFamily: font.sans, fontSize: font.base },
	bar: {
		position: "sticky",
		top: 0,
		zIndex: 1,
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		flexWrap: "wrap",
		columnGap: space.xxl,
		rowGap: space.md,
		paddingInline: "clamp(1rem, 5vw, 3rem)",
		paddingBlock: space.md,
		borderBottomWidth: 1,
		borderBottomStyle: "solid",
		borderBottomColor: color.line,
		backgroundColor: color.panel,
	},
	brand: {
		fontWeight: 650,
		letterSpacing: "-0.04em",
		fontSize: "1.125rem",
		color: color.fg,
		textDecoration: "none",
	},
	nav: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: space.lg },
	themeControls: { display: "flex", flexWrap: "wrap", gap: space.lg },
	option: { display: "inline-flex", alignItems: "center", gap: space.xs, fontSize: font.sm },
	link: {
		color: color.muted,
		textDecoration: "none",
		outline: { default: null, ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: 3,
		":hover": { color: color.fg, textDecoration: "underline" },
	},
	skip: {
		position: "absolute",
		insetBlockStart: space.md,
		insetInlineStart: space.xl,
		zIndex: 2,
		padding: space.md,
		backgroundColor: color.panel,
		color: color.fg,
		transform: { default: "translateY(-200%)", ":focus": "translateY(0)" },
	},
	main: {
		display: "flex",
		flexDirection: "column",
		gap: "clamp(1.5rem, 4vw, 3.25rem)",
		paddingBlock: "clamp(1.5rem, 5vw, 4rem)",
		paddingInline: "clamp(1rem, 5vw, 3rem)",
		maxInlineSize: "80rem",
		marginInline: "auto",
		boxSizing: "border-box",
		scrollMarginBlockStart: "7rem",
	},
	intro: { display: "grid", gap: space.lg, paddingBlock: space.xxl },
	title: {
		margin: 0,
		maxInlineSize: "15ch",
		fontSize: "clamp(2.5rem, 7vw, 5rem)",
		lineHeight: 0.98,
		fontWeight: 650,
		letterSpacing: "-0.075em",
		textWrap: "balance",
	},
	subtitle: { margin: 0, maxInlineSize: "52ch", color: color.muted, fontSize: "1rem", lineHeight: 1.55 },
	previewHeading: {
		margin: 0,
		fontSize: "1.375rem",
		fontWeight: 650,
		letterSpacing: "-0.02em",
		scrollMarginBlockStart: "7rem",
	},
	previewSelector: { display: "grid", gap: space.lg, minInlineSize: 0 },
	previewAnchor: { scrollMarginBlockStart: "7rem" },
	previewCanvas: { minInlineSize: 0 },
	section: {
		display: "flex",
		flexDirection: "column",
		gap: space.lg,
		padding: space.xl,
		borderRadius: radius.xl,
		backgroundColor: color.panel,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		scrollMarginBlockStart: "7rem",
		minInlineSize: 0,
	},
	h2: { margin: 0, fontSize: font.base, fontWeight: 600 },
	note: { margin: 0, color: color.muted },
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.md },
	label: { width: 72, color: color.faint, fontSize: font.sm },
	select: {
		minBlockSize: 32,
		paddingInline: space.sm,
		borderRadius: radius.md,
		backgroundColor: color.raised,
		color: color.fg,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.lineStrong,
		fontFamily: "inherit",
		fontSize: { default: font.sm, "@media (pointer: coarse)": "1rem" },
		outline: { default: null, ":focus-visible": `2px solid ${color.focusRing}` },
		outlineOffset: 2,
	},
	popoverBody: { display: "flex", flexDirection: "column", gap: space.sm, padding: space.md },
})

const themes = {
	neutral: [scheme.system],
	tracker: [trackerColor, trackerScheme],
	workspace: [workspaceColor, workspaceFont, workspaceScheme],
	builder: [builderColor, builderScheme],
} as const

const statuses = [
	{ value: "todo", label: "Todo", glyph: { _tag: "Ring" as const, color: color.muted, progress: 0, label: "Todo" } },
	{
		value: "doing",
		label: "In Progress",
		glyph: { _tag: "Ring" as const, color: color.caution, progress: 0.5, label: "In Progress" },
	},
	{
		value: "done",
		label: "Done",
		glyph: { _tag: "Ring" as const, color: color.done, progress: 1, mark: "check" as const, label: "Done" },
	},
]

export const Gallery = Html.component({
	name: "Gallery",
	props: Schema.Struct({ initialHash: Schema.String }),
	model: Schema.Struct({
		theme: Theme,
		scheme: Scheme,
		bold: Schema.Boolean,
		dialog: Schema.Boolean,
		popover: Schema.Boolean,
		status: Schema.String,
		preview: Schema.String,
	}),
	message: GalleryMessage,
}).make({
	init: ({ props }) => ({
		theme: "neutral",
		scheme: "system",
		bold: false,
		dialog: false,
		popover: false,
		status: "doing",
		preview: isSectionSlug(props.initialHash) ? props.initialHash : "native-controls",
	}),
	subscriptions: () => [PreviewHashChanged],
	update: {
		ChoseTheme: ($, { theme }) => $.evolve({ theme }),
		ChoseScheme: ($, { scheme }) => $.evolve({ scheme }),
		ToggledBold: ($) => $.evolve({ bold: (b) => !b }),
		ClickedOpenDialog: ($) => $.evolve({ dialog: true }),
		ClosedDialog: ($) => $.evolve({ dialog: false }),
		ToggledPopover: ($, { open }) => $.evolve({ popover: open }),
		PickedStatus: ($, { value }) => $.evolve({ status: value }),
		ChangedPreview: ($, { slug }) =>
			isSectionSlug(slug) ? $.evolve({ preview: slug }).run(SetPreviewHash.make({ slug })) : $.model,
		ChangedHash: ($, { slug }) => isSectionSlug(slug) ? $.evolve({ preview: slug }) : $.model,
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.page, ...themes[model.theme], model.scheme !== "system" && scheme[model.scheme])).children(
			h.a.attrs({ href: "#main", ...sx(styles.skip) }).children("Skip to content"),
			h.header.attrs(sx(styles.bar)).children(
				h.a.attrs({ href: "#main", ...sx(styles.brand) }).children("UI Context"),
				h.nav.attrs({ "aria-label": "Site", ...sx(styles.nav) }).children(
					h.a.attrs({ href: "#catalog", ...sx(styles.link) }).children("Catalog"),
					h.a.attrs({ href: "#previews", ...sx(styles.link) }).children("Previews"),
					h.a.attrs({ href: "https://github.com/checkfu/uicontext", ...sx(styles.link) }).children("GitHub"),
				),
				h.div.attrs(sx(styles.themeControls)).children(
					h.label.attrs(sx(styles.option)).children(
						"Theme",
						h.select.attrs({ name: "theme", ...sx(styles.select) })
							.value(model.theme)
							.on("change", ({ value }) => Schema.is(Theme)(value) ? GalleryMessage.ChoseTheme({ theme: value }) : undefined)
							.children(Theme.literals.map((t) => h.option.key(t).attr("value", t).children(t[0]?.toUpperCase() + t.slice(1)))),
					),
					h.label.attrs(sx(styles.option)).children(
						"Appearance",
						h.select.attrs({ name: "appearance", ...sx(styles.select) })
							.value(model.scheme)
							.on("change", ({ value }) => Schema.is(Scheme)(value) ? GalleryMessage.ChoseScheme({ scheme: value }) : undefined)
							.children(Scheme.literals.map((s) => h.option.key(s).attr("value", s).children(s[0]?.toUpperCase() + s.slice(1)))),
					),
				),
			),
			h.main.attrs({ id: "main", tabindex: "-1", ...sx(styles.main) }).children(
				h.div.attrs(sx(styles.intro)).children(
					h.h1.attrs(sx(styles.title)).children("Components for Effect UI"),
					h.p.attrs(sx(styles.subtitle)).children(
						"Native controls, application layouts, and agent interfaces styled with StyleX. Install the source into your app with shadcn.",
					),
				),
				Catalog(h, {}),
				h.h2.attrs({ id: "previews", ...sx(styles.previewHeading) }).children("Interactive previews"),
				h.section.attrs({ id: "button", ...sx(styles.section) }).children(
					h.h2.attrs(sx(styles.h2)).children("Button"),
					h.div.attrs(sx(styles.row)).children(
						RegistryButton(h).children("Save"),
						RegistryButton(h, { variant: "outline" }).children("Cancel"),
						RegistryButton(h, { variant: "destructive" }).disabled(true).children("Delete"),
						ButtonLink(h, "#catalog", { variant: "ghost" }).children("Browse Catalog"),
					),
				),
				h.section
					.attrs({ id: "button-family", ...sx(styles.section) })
					.children(
						h.h2.attrs(sx(styles.h2)).children("Button and toggle variants"),
						...Emphasis.literals.map((emphasis) =>
							h.div
								.attrs(sx(styles.row))
								.children(
									h.span.attrs(sx(styles.label)).children(emphasis),
									...Tone.literals.map((tone) => Button(h, { tone, emphasis }).children(tone)),
									Button(h, { tone: "accent", emphasis }).disabled(true).children("disabled"),
								),
						),
						h.div
							.attrs(sx(styles.row))
							.children(
								h.span.attrs(sx(styles.label)).children("size"),
								...Size.literals.map((size) => Button(h, { size, tone: "accent" }).children(`Size ${size}`)),
							),
					),
				h.section
					.attrs(sx(styles.section))
					.children(
						h.h2.attrs(sx(styles.h2)).children("Toggle"),
						h.div
							.attrs(sx(styles.row))
							.children(
								Toggle(h, { pressed: model.bold, iconOnly: true })
									.attrs({ "aria-label": "Bold" })
									.on("click", GalleryMessage.ToggledBold())
									.children("B"),
								h.span.attrs(sx(styles.note)).children(model.bold ? "pressed" : "not pressed"),
							),
					),
				h.section.attrs({ id: "dialog", ...sx(styles.section) }).children(
					h.h2.attrs(sx(styles.h2)).children("Dialog"),
					h.p
						.attrs(sx(styles.note))
						.children("The native <dialog>, modal: Escape or a click on the backdrop asks to close."),
					h.div
						.attrs(sx(styles.row))
						.children(
							Button(h, { tone: "danger", emphasis: "soft" })
								.on("click", GalleryMessage.ClickedOpenDialog())
								.children("Delete issue…"),
						),
					Dialog(h, {
						open: model.dialog,
						onClose: GalleryMessage.ClosedDialog(),
						labelledBy: "gallery-dialog-title",
						describedBy: "gallery-dialog-description",
						size: "sm",
						children: [
							DialogHeader(h, {
								title: "Delete this issue?",
								titleId: "gallery-dialog-title",
								description: "It moves to the trash. You can restore it for 30 days.",
								descriptionId: "gallery-dialog-description",
							}),
							DialogFooter(h, [
								Button(h, {}).on("click", GalleryMessage.ClosedDialog()).children("Cancel"),
								Button(h, { tone: "danger" }).on("click", GalleryMessage.ClosedDialog()).children("Delete"),
							]),
						],
					}),
				),
				h.section.attrs({ id: "popover", ...sx(styles.section) }).children(
					h.h2.attrs(sx(styles.h2)).children("Popover"),
					h.p.attrs(sx(styles.note)).children("popover=auto, placed with CSS anchor positioning."),
					h.div.attrs(sx(styles.row)).children(
						PopoverTrigger(h, { target: "gallery-share", style: buttonStyle({})[0] })
							.attrs(sx(...buttonStyle({})))
							.children("Share…"),
						Popover(h, {
							id: "gallery-share",
							open: model.popover,
							label: "Share",
							onToggle: (open) => GalleryMessage.ToggledPopover({ open }),
							children: [
								h.div
									.attrs(sx(styles.popoverBody))
									.children(
										h.strong.children("Share this issue"),
										h.span.attrs(sx(styles.note)).children("Anyone in the workspace can view it."),
									),
							],
						}),
						h.span.attrs(sx(styles.note)).children(model.popover ? "open" : "closed"),
					),
				),
				h.section.attrs({ id: "picker", ...sx(styles.section) }).children(
					h.h2.attrs(sx(styles.h2)).children("Picker"),
					h.div.attrs(sx(styles.row)).children(
						Picker(h, {
							key: "status",
							props: {
								agentId: "gallery-status",
								name: "Status",
								options: statuses,
								selected: model.status,
								empty: statuses[0]!,
								compact: false,
							},
							onEmit: { Picked: ({ value }) => GalleryMessage.PickedStatus({ value }) },
						}),
					),
				),
				h.section.attrs(sx(styles.previewSelector)).children(
					sectionSlugs.map((slug) => h.div.key(slug).attrs({ id: slug, ...sx(styles.previewAnchor) })),
					h.label.attrs(sx(styles.option)).children(
						"Preview component",
						h.select.attrs({ name: "preview", "aria-controls": "active-preview", ...sx(styles.select) })
							.value(model.preview)
							.on("change", ({ value }) => GalleryMessage.ChangedPreview({ slug: value }))
							.children(sectionSlugs.map((slug) => h.option.key(slug).attr("value", slug).children(
								slug.replace(/(^|-)([a-z])/gu, (_match, separator: string, character: string) =>
									(separator ? " " : "") + character.toUpperCase()),
							))),
					),
					h.div.attrs({ id: "active-preview", "data-preview": model.preview, ...sx(styles.previewCanvas) })
						.children(isSectionSlug(model.preview) ? renderPreview(h, model.preview) : null),
				),
			),
		),
})
