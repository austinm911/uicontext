import { Component, Mount, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Effect, Schema } from "effect"
import { starters, starterSource } from "../../scripts/starters.ts"
import { BlockSource } from "./BlockSource.ts"
import { blocksHref } from "./Blocks.ts"
import { installCommand } from "./components.ts"
import { CommandBlock } from "./Docs.ts"
import { Icon } from "./icons.ts"

const StarterSlug = Schema.Literals(Object.keys(starters) as Array<keyof typeof starters>)
type StarterSlug = typeof StarterSlug.Type
export const starterOf = (slug: string) => Schema.is(StarterSlug)(slug) ? { slug, ...starters[slug] } : undefined
const href = (slug: StarterSlug) => `${blocksHref}/${slug}`

const demos = {
	"issue-tracker": Component.lazy("IssueTracker", () => import("../../src/blocks/starters/IssueTracker.ts").then((m) => m.IssueTracker)),
	"automation-builder": Component.lazy("AutomationBuilder", () => import("../../src/blocks/starters/AutomationBuilder.ts").then((m) => m.AutomationBuilder)),
	"tables": Component.lazy("TablesStarter", () => import("../../src/blocks/starters/Tables.ts").then((m) => m.Tables)),
	"coding-agent-workspace": Component.lazy("CodingWorkspace", () => import("../../src/blocks/starters/CodingWorkspace.ts").then((m) => m.CodingWorkspace)),
	"personal-assistant": Component.lazy("PersonalAssistant", () => import("../../src/blocks/starters/PersonalAssistant.ts").then((m) => m.PersonalAssistant)),
} as const

const Demo = <M>(h: Html.H<M>, slug: StarterSlug, key: string): View.Content<M> => {
	const Preview = demos[slug]
	return Preview(h, { key, fallback: (result) => h.p.attrs({ role: "status", class: "preview-wait" }).children(
		result._tag === "Failure" ? "Couldn’t load the preview. Use Reset preview to retry." : "Loading preview…",
	) })
}

const Mode = Schema.Literals(["Preview", "Code"])
const Message = UiSchema.TaggedEnum({ Seen: {}, ChangedMode: { mode: Mode }, SelectedFile: { file: Schema.String },
	Resized: { compact: Schema.Boolean }, Reset: {} })
const RevealPreview = Mount.make("uicontext/RevealStarterPreview", {}, (element: HTMLElement) =>
	Effect.callback<typeof Message.Type>((resume) => {
		if (typeof IntersectionObserver === "undefined") {
			resume(Effect.succeed(Message.Seen()))
			return
		}
		const observer = new IntersectionObserver((entries) => {
			if (!entries.some(({ isIntersecting }) => isIntersecting)) return
			observer.disconnect()
			resume(Effect.succeed(Message.Seen()))
		}, { rootMargin: "220px" })
		observer.observe(element)
		return Effect.sync(() => observer.disconnect())
	}),
)

const Card = Html.component({
	name: "StarterCard",
	props: Schema.Struct({ slug: StarterSlug, eager: Schema.Boolean }),
	model: Schema.Struct({ ready: Schema.Boolean, mode: Mode, file: Schema.String, compact: Schema.Boolean, reset: Schema.Number }),
	message: Message,
	restore: false,
}).make({
	init: ({ props }) => ({ ready: props.eager, mode: "Preview", file: starters[props.slug].entry, compact: false, reset: 0 }),
	update: {
		Seen: ($) => $.evolve({ ready: true }),
		ChangedMode: ($, { mode }) => $.evolve({ mode }),
		SelectedFile: ($, { file }) => $.evolve({ file }),
		Resized: ($, { compact }) => $.evolve({ compact }),
		Reset: ($) => $.evolve({ reset: (reset) => reset + 1, ready: true }),
	},
	view: (h, { ready, mode, file, compact, reset }) => {
		const { slug } = h.props
		const { title, description, entry } = starters[slug]
		const files = [entry, `${entry}.data`, "StarterShell"]
		const tool = (name: string, icon: "desktop" | "mobile" | "refresh", message: typeof Message.Type, pressed?: boolean) =>
			h.button.attrs({ type: "button", "aria-label": name, title: name, "aria-pressed": pressed === undefined ? undefined : String(pressed) })
				.on("click", message).children(Icon(h, icon, 16))
		const preview = h.div.key("preview").attrs({ class: "starter-preview", "data-width": compact ? "phone" : "full", hidden: mode === "Code" ? "" : undefined })
		return h.article.attrs({ class: "starter-card", "aria-labelledby": `${slug}-title` }).children(
			h.header.attr("class", "starter-card-head").children(
				h.div.children(h.h2.attr("id", `${slug}-title`).children(title), h.p.children(description)),
				CommandBlock(h, installCommand(slug), `Copy install command for ${title}`),
			),
			h.div.attr("class", "starter-card-body").children(
				h.div.attr("class", "starter-toolbar").children(
					h.div.attrs({ role: "group", "aria-label": "Starter view", class: "starter-modes" }).children(Mode.literals.map((value) =>
						h.button.key(value).attrs({ type: "button", "aria-pressed": String(value === mode) }).on("click", Message.ChangedMode({ mode: value })).children(value),
					)),
					h.div.attr("class", "starter-actions").children(
						mode === "Preview" && h.div.attrs({ class: "starter-devices", role: "group", "aria-label": "Preview controls" }).children(
							tool("Desktop preview", "desktop", Message.Resized({ compact: false }), !compact),
							tool("Phone preview", "mobile", Message.Resized({ compact: true }), compact),
							tool("Reset preview", "refresh", Message.Reset()),
						),
						h.a.attrs({ href: `${href(slug)}/preview`, target: "_blank", rel: "noopener" }).children("Open preview", Icon(h, "diagonal", 14)),
					),
				),
				(ready ? preview : preview.onMount(RevealPreview())).children(h.div.attr("class", "starter-viewport").children(
					ready ? Demo(h, slug, `${slug}:${reset}`) : h.div.attr("class", "starter-preview-space"),
				)),
				mode === "Code" && h.div.key("code").attr("class", "starter-code").children(
					h.div.attrs({ role: "group", "aria-label": "Source files", class: "block-buttons block-files" }).children(files.map((name) =>
						h.button.key(name).attrs({ type: "button", "aria-pressed": String(name === file) })
							.on("click", Message.SelectedFile({ file: name })).children(`${name}.ts`),
					)),
					h.p.attr("class", "starter-mount").children("Mount ", h.code.children(`${entry}(h, {})`), " in an Effect UI route. Edit the data file to use your own records."),
					BlockSource(h, { key: file, props: { path: starterSource(file) } }),
				),
			),
		)
	},
})

export const StarterGallery = <M>(h: Html.H<M>, selected?: StarterSlug): View.Content<M> =>
	h.div.attr("class", "starters-page").children(
		h.header.attr("class", "starters-hero").children(
			h.h1.children("Start with a working app."),
			h.p.children("Install a workspace for issues, automations, data, or agents. Each starter includes working screens and editable sample data."),
			h.div.attr("class", "inline-links").children(
				h.a.attrs({ href: "#starters", class: "site-action site-action--primary" }).children("Browse starters", Icon(h, "arrow", 15)),
				h.a.attrs({ href: "/docs/installation", class: "site-action site-action--secondary" }).children("Setup guide"),
			),
		),
		h.nav.attrs({ id: "starters", class: "starter-catalog-nav", "aria-label": "Browse starters" }).children(
			h.a.attrs({ href: blocksHref, "aria-current": selected === undefined ? "page" : undefined }).children("All starters"),
			StarterSlug.literals.map((slug) => h.a.key(slug).attrs({ href: href(slug), "aria-current": selected === slug ? "page" : undefined }).children(starters[slug].title)),
		),
		h.div.attr("class", "starter-gallery").children((selected === undefined ? StarterSlug.literals : [selected]).map((slug, index) =>
			Card(h, { key: slug, props: { slug, eager: index === 0 } }),
		)),
		h.nav.attrs({ class: "starter-parts", "aria-label": "Smaller blocks" }).children(
			h.span.children("Smaller blocks"), h.a.attr("href", "/blocks/issue-workspace").children("Issue workspace"),
			h.a.attr("href", "/blocks/automation-runs").children("Automation runs"), h.a.attr("href", "/blocks/agent-workspace").children("Agent workspace"),
		),
	)

export const StandaloneStarter = <M>(h: Html.H<M>, slug: StarterSlug): View.Content<M> =>
	h.div.attr("class", "starter-standalone").children(h.a.attr("href", href(slug)).children("Back to blocks"),
		h.div.attr("class", "starter-viewport").children(Demo(h, slug, slug)))
