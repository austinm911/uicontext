import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { makeTabs } from "@effect/ui-kit"
import { Schema } from "effect"
import { blockHref, blocksHref, type BlockEntry } from "./BlockCatalog.ts"
import { installCommand } from "./components.ts"
import { CommandBlock } from "./Docs.ts"
import { Icon } from "./icons.ts"

export const BlockMode = Schema.Literals(["Preview", "Code"])
type BlockMode = typeof BlockMode.Type
const Tabs = makeTabs({ value: BlockMode })

export const BlockTabs = <M>(
	h: Html.H<M>,
	options: {
		readonly mode: BlockMode
		readonly select: (mode: BlockMode) => M
		readonly actions: View.Content<M>
		readonly preview: View.Content<M>
		readonly source: () => View.Content<M>
	},
) =>
	Tabs(h, {
		props: {
			value: options.mode,
			tabs: [{ value: "Preview", keepMounted: true }, { value: "Code" }],
		},
		onEmit: { Selected: ({ value }) => options.select(value) },
		view: (tabs) => tabs.root(h.div.attr("class", "block-example")).children(
			h.div.attr("class", "block-toolbar").children(
				tabs.list(h.div.attrs({ "aria-label": "Block view", class: "block-buttons block-modes" })).children(
					BlockMode.literals.map((value) => tabs.tab({ element: h.button, value }).children(value)),
				),
				options.actions,
			),
			tabs.panel({ element: h.div, value: "Preview" })?.children(options.preview),
			tabs.panel({ element: h.div, value: "Code" })?.children(options.source()),
		),
	})

export const BlockBack = <M>(h: Html.H<M>, href: string, label: string) =>
	h.a.attrs({ href, class: "block-back" }).children(Icon(h, "arrow", 16), label)

export const BlockDetailHeader = <M>(h: Html.H<M>, { slug, title, description }: BlockEntry & { readonly slug: string }) =>
	h.header.attr("class", "block-detail-header").children(
		BlockBack(h, blocksHref, "All blocks"),
		h.div.attr("class", "block-detail-heading").children(
			h.div.attr("class", "doc-heading").children(h.h1.children(title), h.p.children(description)),
			CommandBlock(h, installCommand(slug), `Copy install command for ${title}`),
		),
	)

export const FullBlockPreview = <M>(h: Html.H<M>, slug: string) =>
	h.a.attrs({ href: `${blockHref(slug)}/preview`, target: "_blank", rel: "noopener" })
		.children("Full preview", Icon(h, "diagonal", 14))
