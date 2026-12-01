import { Component, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { blocks } from "../../scripts/blocks.ts"
import { BlockSource } from "./BlockSource.ts"
import { CommandBlock } from "./Docs.ts"
import { componentHref, componentOf, installCommand } from "./components.ts"
import { Icon } from "./icons.ts"

const BlockSlug = Schema.Literals(Object.keys(blocks) as Array<keyof typeof blocks>)
type BlockSlug = typeof BlockSlug.Type
export const defaultBlock: BlockSlug = "issue-workspace"
export const blocksHref = "/blocks"
const blockHref = (slug: BlockSlug) => `${blocksHref}/${slug}`
export const blockOf = (slug: string) => Schema.is(BlockSlug)(slug) ? { slug, ...blocks[slug] } : undefined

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
		return h.div.attr("class", "blocks-page").children(
			h.header.attr("class", "doc-heading blocks-heading").children(
				h.h1.children("Blocks"),
				h.p.children("Install complete Effect UI screens and connect them to your app.")
			),
			h.nav.attrs({ class: "block-nav", "aria-label": "Browse blocks" }).children(
				BlockSlug.literals.map((item) => h.a.key(item).attrs({
					href: blockHref(item), "aria-current": item === slug ? "page" : undefined,
				}).children(blocks[item].title)),
			),
			h.article.attrs({ "aria-labelledby": "block-title", class: "block-article" }).children(
				h.header.attr("class", "block-heading").children(
					h.div.children(h.h2.attr("id", "block-title").children(title), h.p.children(description)),
					CommandBlock(h, installCommand(slug), `Copy install command for ${title}`),
				),
				h.div.attr("class", "block-example").children(
					h.div.attr("class", "block-toolbar").children(
						h.div.attrs({ role: "group", "aria-label": "Block view", class: "block-buttons" }).children(
							Mode.literals.map((option) => h.button.key(option)
								.attrs({ type: "button", "aria-pressed": String(mode === option) })
								.on("click", Message.ChangedMode({ mode: option })).children(option)),
						),
						h.a.attrs({ href: `${blockHref(slug)}/preview`, target: "_blank", rel: "noopener" })
							.children("Open preview", Icon(h, "diagonal", 14)),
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
			),
		)
	},
})

export const StandaloneBlock = <M>(h: Html.H<M>, slug: BlockSlug): View.Content<M> =>
	h.div.attr("class", "block-standalone").children(
		h.a.attr("href", blockHref(slug)).children("Back to blocks"),
		h.div.attrs({ class: "block-example block-demo", "aria-label": `${blocks[slug].title} preview` }).children(BlockDemo(h, slug)),
	)
