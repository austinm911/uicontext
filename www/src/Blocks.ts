import { Component, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { blocks } from "../../scripts/blocks.ts"
import { starters } from "../../scripts/starters.ts"
import { BlockSource } from "./BlockSource.ts"
import { CommandBlock } from "./Docs.ts"
import { componentHref, componentOf, installCommand } from "./components.ts"
import { Icon } from "./icons.ts"

const BlockSlug = Schema.Literals(Object.keys(blocks) as Array<keyof typeof blocks>)
type BlockSlug = typeof BlockSlug.Type
export const blocksHref = "/blocks"
export const blockHref = (slug: string) => `${blocksHref}/${slug}`
export const blockOf = (slug: string) => Schema.is(BlockSlug)(slug) ? { slug, ...blocks[slug] } : undefined

type BlockEntry = { readonly title: string; readonly description: string }

export const BlocksCatalog = <M>(h: Html.H<M>, appearance: "light" | "dark") => {
	const group = (id: string, title: string, entries: Record<string, BlockEntry>, priority = false) =>
		h.section.attrs({ class: "blocks-group", "aria-labelledby": id }).children(
			h.h2.attr("id", id).children(title),
			h.ul.attr("class", "blocks-grid").children(Object.entries(entries).map(([slug, entry], index) =>
				h.li.key(slug).children(
					h.a.attrs({
						class: "blocks-card",
						href: blockHref(slug),
						"aria-labelledby": `${slug}-title`,
						"aria-describedby": `${slug}-description`,
					}).children(
						h.div.attr("class", "blocks-card-image").children(h.img.attrs({
							src: `/previews/${slug}-${appearance}.webp`,
							alt: "", width: "864", height: "486", decoding: "async",
							loading: priority && index === 0 ? "eager" : "lazy",
						})),
						h.div.attr("class", "blocks-card-body").children(
							h.h3.attr("id", `${slug}-title`).children(entry.title),
							Icon(h, "arrow", 16),
							h.p.attr("id", `${slug}-description`).children(entry.description),
						),
					),
				),
			)),
		)
	return h.div.attr("class", "blocks-shell blocks-catalog").children(
		h.header.attr("class", "blocks-intro").children(
			h.div.attr("class", "doc-heading").children(
				h.h1.children("Blocks"),
				h.p.children("Explore working app starters and individual screens built with Effect UI."),
			),
			h.div.attr("class", "inline-links").children(
				h.a.attrs({ class: "site-action site-action--secondary", href: "/docs/installation" }).children("Setup guide", Icon(h, "arrow", 15)),
				h.a.attrs({ class: "site-action blocks-screen-jump", href: "#individual-screens" }).children("Individual screens", Icon(h, "arrow", 15)),
			),
		),
		group("starters", "App starters", starters, true),
		group("individual-screens", "Individual screens", blocks),
	)
}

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

const previews = {
	"issue-workspace": Component.lazy("IssueWorkspacePreview", () => import("./block-previews/IssueWorkspace.ts").then((m) => m.IssueWorkspacePreview)),
	"automation-runs": Component.lazy("AutomationRunsPreview", () => import("./block-previews/AutomationRuns.ts").then((m) => m.AutomationRunsPreview)),
	"agent-workspace": Component.lazy("AgentWorkspacePreview", () => import("./block-previews/AgentWorkspace.ts").then((m) => m.AgentWorkspacePreview)),
} as const

const BlockDemo = <M>(h: Html.H<M>, slug: BlockSlug): View.Content<M> => {
	const Preview = previews[slug]
	return Preview(h, {
		key: slug,
		fallback: (result) => h.p.attrs({ role: "status", class: "preview-wait" }).children(
			result._tag === "Failure" ? "Couldn’t load this preview. Reload to retry." : "Loading preview…",
		),
	})
}

const File = Schema.Literals(["block", "layout"])
const Mode = Schema.Literals(["Preview", "Code"])
const Message = UiSchema.TaggedEnum({ ChangedMode: { mode: Mode }, ChoseFile: { file: File } })
const slugFile = (source: string) => source.slice(source.lastIndexOf("/") + 1)

export const Blocks = Html.component({
	name: "Blocks",
	props: Schema.Struct({ slug: BlockSlug }),
	model: Schema.Struct({ mode: Mode, file: File }),
	message: Message,
	restore: false,
}).make({
	init: () => ({ mode: "Preview", file: "block" }),
	update: {
		ChangedMode: ($, { mode }) => $.evolve({ mode }),
		ChoseFile: ($, { file }) => $.evolve({ file }),
	},
	view: (h, { mode, file }) => {
		const { slug } = h.props
		const { title, description, source, uses } = blocks[slug]
		const files = { block: source, layout: "src/blocks/WorkspaceFrame.ts" }
		return h.div.attr("class", "blocks-shell block-detail").children(
			BlockDetailHeader(h, { slug, title, description }),
			h.div.attr("class", "block-example").children(
				h.div.attr("class", "block-toolbar").children(
					h.div.attrs({ role: "group", "aria-label": "Block view", class: "block-buttons block-modes" }).children(
						Mode.literals.map((option) => h.button.key(option)
							.attrs({ type: "button", "aria-pressed": String(mode === option) })
							.on("click", Message.ChangedMode({ mode: option })).children(option)),
					),
					FullBlockPreview(h, slug),
				),
				h.div.key("preview").attrs({ class: "block-demo", hidden: mode === "Code" ? "" : undefined }).children(BlockDemo(h, slug)),
				mode === "Code" && h.div.key("code").attr("class", "block-code-pane").children(
					h.div.attrs({ role: "group", "aria-label": "Source files", class: "block-buttons block-files" }).children(
						File.literals.map((option) => h.button.key(option)
							.attrs({ type: "button", "aria-pressed": String(file === option) })
							.on("click", Message.ChoseFile({ file: option })).children(slugFile(files[option]))),
					),
					BlockSource(h, { key: files[file], props: { path: files[file] } }),
				),
			),
			h.div.attr("class", "block-components").children(
				h.span.children("Components used"),
				uses.map((component) => h.a.key(component).attr("href", componentHref(component)).children(componentOf(component)?.title ?? component)),
			),
		)
	},
})

export const StandaloneBlock = <M>(h: Html.H<M>, slug: BlockSlug): View.Content<M> =>
	h.div.attr("class", "blocks-shell block-standalone").children(
		BlockBack(h, blockHref(slug), `Back to ${blocks[slug].title}`),
		h.div.attrs({ class: "block-example block-demo", "aria-label": `${blocks[slug].title} preview` }).children(BlockDemo(h, slug)),
	)
