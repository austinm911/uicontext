import { Component, UiSchema } from "@effect/ui"
import type { View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Button as RegistryButton } from "../../registry/button.ts"
import { Button, Toggle } from "../../src/Button.ts"
import { Dialog, DialogFooter, DialogHeader } from "../../src/Dialog.ts"
import { sx } from "../../src/Sx.ts"
import { insetFreeClass } from "./PreviewAttrs.ts"
import { isSectionSlug, preloadSection, renderPreview } from "./sections/index.ts"
import { Directed, DirectionToggle, PreviewDirection, PreviewTheme, previewThemes, themeLabels } from "./Themes.ts"

const Message = UiSchema.TaggedEnum({ ChoseTheme: { theme: PreviewTheme }, ChoseDirection: { direction: PreviewDirection }, Toggled: {}, DialogChanged: { open: Schema.Boolean } })
const ControlPreview = Component.lazy("ControlPreview", () =>
	import("./ControlPreview.ts").then(({ ControlPreview }) => ControlPreview),
)
const ProsePreview = Component.lazy("ProsePreview", async () => {
	const { Prose } = await import("../../src/kit/Prose.ts")
	return Html.component({ name: "ProsePreview", model: Schema.Struct({}), message: Schema.Never }).make({
		init: () => ({}),
		update: ($) => $.model,
		view: (h) => h.div.attr("class", "preview-wide").children(
			Prose(
				h,
				"## Release notes\n\nThe dashboard now keeps your **saved filters** and remembers the last view.\n\n- Pick a different workspace.\n- Press `Enter` to open an item.\n\n> Changes apply to your account.",
			),
		),
	})
})

/** Loads the code-split module the preview of `slug` renders, if it has one. */
export const preloadPreview = (slug: string): Promise<void> => {
	if (isSectionSlug(slug)) return preloadSection(slug)
	switch (slug) {
		case "button":
		case "button-family":
		case "dialog": return Promise.resolve()
		case "prose": return ProsePreview.preload()
		default: return ControlPreview.preload()
	}
}

export const Preview = Html.component({
	name: "ComponentPreview",
	props: Schema.Struct({ slug: Schema.String, item: Schema.String }),
	model: Schema.Struct({ theme: PreviewTheme, direction: PreviewDirection, toggled: Schema.Boolean, dialog: Schema.Boolean }),
	message: Message,
	restore: false,
}).make({
	init: () => ({ theme: "default", direction: "ltr", toggled: false, dialog: false }),
	update: {
		ChoseTheme: ($, { theme }) => $.evolve({ theme }),
		ChoseDirection: ($, { direction }) => $.evolve({ direction }),
		Toggled: ($) => $.evolve({ toggled: !$.model.toggled }),
		DialogChanged: ($, { open }) => $.evolve({ dialog: open }),
	},
	view: (h, { theme, direction, toggled, dialog }): View.Content<typeof Message.Type> => {
		const { slug, item } = h.props
		const row = (children: View.Children<typeof Message.Type, never>) =>
			h.div.attr("class", "preview-row").children(children)
		const fallback = (result: { readonly _tag: string }) => h.p.attrs({ role: "status", class: "preview-wait" }).children(
			result._tag === "Failure" ? "Couldn’t load this preview. Reload to retry." : "Loading preview…",
		)
		const example = (): View.Content<typeof Message.Type> => {
			if (isSectionSlug(slug)) return renderPreview(h, slug, item)
			switch (slug) {
				case "button":
					return row([
						RegistryButton(h).children("Save changes"),
						RegistryButton(h, { variant: "outline" }).children("Cancel"),
						RegistryButton(h).disabled(true).children("Unavailable"),
					])
				case "button-family":
					return h.div.attr("class", "preview-stack").children(
						row([
							Button(h, { tone: "primary" }).children("Save changes"),
							Button(h).children("Cancel"),
							Button(h, { emphasis: "ghost" }).children("Details"),
							Toggle(h, { pressed: !toggled }).on("click", Message.Toggled()).children("Pin"),
						]),
						row([
							Button(h, { tone: "success", emphasis: "soft" }).children("Approve"),
							Button(h, { tone: "warning", emphasis: "soft" }).children("Snooze"),
							Button(h, { tone: "info", emphasis: "outline" }).children("Learn more"),
							Button(h, { tone: "danger" }).children("Delete"),
						]),
						row([
							Button(h, { size: "sm" }).children("Small"),
							Button(h, { size: "md" }).children("Medium"),
							Button(h, { size: "lg" }).children("Large"),
						]),
					)
				case "dialog":
					return row([
						Button(h).on("click", Message.DialogChanged({ open: true })).children("Open dialog"),
						Dialog(h, {
							open: dialog,
							onClose: Message.DialogChanged({ open: false }),
							labelledBy: "preview-dialog-title",
							describedBy: "preview-dialog-description",
							size: "sm",
							children: [
								h.div.attr("class", "preview-dialog").children(
									DialogHeader(h, {
										title: "Archive this project?",
										titleId: "preview-dialog-title",
										description: "Its workflow history will remain available.",
										descriptionId: "preview-dialog-description",
									}),
									DialogFooter(h, [
										Button(h, { emphasis: "outline" })
											.on("click", Message.DialogChanged({ open: false })).children("Cancel"),
										Button(h, { tone: "danger" })
											.on("click", Message.DialogChanged({ open: false })).children("Archive"),
									]),
								),
							],
						}),
					])
				case "prose":
					return ProsePreview(h, { fallback })
				default:
					return ControlPreview(h, { key: slug, props: { slug }, fallback })
			}
		}
		// The preview follows the page's color-scheme, which `<html data-appearance>` sets.
		const themed = sx(...previewThemes[theme])
		const section = isSectionSlug(slug)
		return h.div.attr("class", "example").children(
			h.div.attr("class", "example-bar").children(
				h.div.attrs({ class: "line-tabs", "data-indicator": "ready", "data-copy-skip": "" }).children(
					h.span.attrs({ class: "line-tab", "aria-current": "true" }).children("Preview"),
				),
				h.div.attr("class", "example-tools").children(
					DirectionToggle(h, direction, (direction) => Message.ChoseDirection({ direction })),
					h.div.attrs({ class: "theme-dots", role: "group", "aria-label": "Preview theme", "data-copy-skip": "" }).children(
						PreviewTheme.literals.map((option) =>
							h.button.key(option).attrs({
								type: "button",
								class: `theme-dot theme-dot--${option}`,
								"aria-pressed": String(option === theme),
								"aria-label": themeLabels[option],
								title: themeLabels[option],
							}).on("click", Message.ChoseTheme({ theme: option })),
						),
					),
				),
			),
			h.div.attr("class", "example-panel").children(
				h.div
					.attrs({
						...themed,
						id: "active-preview",
						"data-preview": slug,
						"data-preview-item": item,
						"data-copy-skip": "",
						// an app frame drawn in the page, away from the screen's edges, leaves no room for a notch
						class: slug === "app-shell" ? insetFreeClass(`example-stage${section ? " example-stage--section" : ""} ${themed.class ?? ""}`) : `example-stage${section ? " example-stage--section" : ""} ${themed.class ?? ""}`,
						dir: direction,
					})
					.children(Directed(h, direction, () => h.div.attr("class", "example-stage-inner").children(example()))),
			),
		)
	},
})
