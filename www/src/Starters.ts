import { Component, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { starters, templateSource } from "../../scripts/starters.ts"
import { BlockSource, templateFiles } from "./BlockSource.ts"
import { Fixture, StarterSlug, blockHref, blocksHref } from "./BlockCatalog.ts"
import { BlockBack, BlockMode, BlockTabs, FullBlockPreview } from "./BlockTabs.ts"
import { installCommand } from "./components.ts"
import { CommandBlock } from "./Docs.ts"
import { Icon } from "./icons.ts"
import { prerenderedPreviewAttrs } from "./PreviewAttrs.ts"
import { Directed, DirectionToggle, PreviewDirection } from "./Themes.ts"
import type { WorkflowRoute } from "../../src/templates/automation-builder/routes.ts"

// Each template's root with its own in-memory router, loaded when its page opens.
const templates = {
	"ai-chat": Component.lazy("AiChat", () => import("../../src/templates/ai-chat/App.ts").then((m) => m.AiChat)),
	"issue-tracker": Component.lazy("IssueTracker", () => import("../../src/templates/issue-tracker/App.ts").then((m) => m.IssueTracker)),
	"doc-workspace": Component.lazy("DocWorkspace", () => import("../../src/templates/doc-workspace/App.ts").then((m) => m.DocWorkspace)),
	"automation-builder": Component.lazy("AutomationBuilder", () => import("../../src/templates/automation-builder/App.ts").then((m) => m.AutomationBuilder)),
	"tables": Component.lazy("Tables", () => import("../../src/templates/tables/App.ts").then((m) => m.Tables)),
	crm: Component.lazy("CrmTemplate", () => import("../../src/templates/crm/App.ts").then((m) => m.CrmTemplate)),
	analytics: Component.lazy("AnalyticsTemplate", () => import("../../src/templates/analytics/App.ts").then((m) => m.AnalyticsTemplate)),
	storefront: Component.lazy("StorefrontTemplate", () => import("../../src/templates/storefront/App.ts").then((m) => m.StorefrontTemplate)),
	"coding-agent-workspace": Component.lazy("CodingAgent", () => import("../../src/templates/coding-agent/App.ts").then((m) => m.CodingAgent)),
	"personal-assistant": Component.lazy("PersonalAssistant", () => import("../../src/templates/personal-assistant/App.ts").then((m) => m.PersonalAssistant)),
	"team-assistant": Component.lazy("TeamAssistant", () => import("../../src/templates/team-assistant/App.ts").then((m) => m.TeamAssistant)),
	"team-chat": Component.lazy("TeamChat", () => import("../../src/templates/team-chat/App.ts").then((m) => m.TeamChat)),
	"bot-console": Component.lazy("BotConsole", () => import("../../src/templates/bot-console/App.ts").then((m) => m.BotConsole)),
	"design-tool": Component.lazy("DesignTool", () => import("../../src/templates/design-tool/App.ts").then((m) => m.DesignTool)),
	whiteboard: Component.lazy("Whiteboard", () => import("../../src/templates/whiteboard/App.ts").then((m) => m.Whiteboard)),
} as const satisfies Record<StarterSlug, unknown>

export const preloadDemo = (slug: StarterSlug): Promise<void> => templates[slug].preload()

/** Where a preview starts, when not on the template's first screen: the workflow builder opens a workflow. */
const leadIntake: WorkflowRoute = { _tag: "Workflow", params: { id: "lead-intake" }, search: {} }

const Demo = <M>(h: Html.H<M>, slug: StarterSlug, key: string, fixture?: Fixture): View.Content<M> => {
	const fallback = (result: { readonly _tag: string }) => h.p.attrs({ role: "status", class: "preview-wait" }).children(
		result._tag === "Failure" ? "Couldn’t load this preview. Reload to retry." : "Loading preview…",
	)
	if (slug === "automation-builder") return templates[slug](h, { key, props: { route: leadIntake }, fallback })
	// the templates with a stress case and an empty workspace start from the one asked for
	if (fixture !== undefined && slug === "crm") return templates[slug](h, { key, props: { fixture }, fallback })
	if (fixture !== undefined && slug === "analytics") return templates[slug](h, { key, props: { fixture }, fallback })
	if (fixture !== undefined && slug === "storefront") return templates[slug](h, { key, props: { fixture }, fallback })
	return templates[slug](h, { key, props: {}, fallback })
}

const Message = UiSchema.TaggedEnum({ ChangedMode: { mode: BlockMode }, SelectedFile: { file: Schema.String },
	Resized: { compact: Schema.Boolean }, Reset: {}, ChoseDirection: { direction: PreviewDirection } })

/** A template's files and the shared ones it installs: its root files first, then its folders, then the shared folder. */
const treeOf = (dir: string) => {
	// files at the top of the folder first, then each folder with its subfolders before its files
	const order = (a: string, b: string) => {
		const x = a.split("/")
		const y = b.split("/")
		for (let i = 0; i < Math.min(x.length, y.length); i++) {
			if (x[i] === y[i]) continue
			const xFile = i === x.length - 1
			const yFile = i === y.length - 1
			if (xFile !== yFile) return i === 0 ? (xFile ? -1 : 1) : xFile ? 1 : -1
			return x[i]!.localeCompare(y[i]!)
		}
		return x.length - y.length
	}
	return [...templateFiles(dir).sort(order), ...templateFiles("shared").sort(order).map((file) => `../shared/${file}`)]
}

/** The path under `src/templates` a tree entry names: "issue-tracker/App.ts", "shared/Frame.ts". */
const sourceOf = (dir: string, file: string) => (file.startsWith("../") ? `src/templates/${file.slice(3)}` : templateSource(dir, file))

const FileTree = <M>(h: Html.H<M>, options: { readonly dir: string; readonly files: ReadonlyArray<string>; readonly current: string; readonly select: (file: string) => M }) => {
	const shown = new Set<string>()
	const rows: Array<View.Content<M>> = []
	for (const file of options.files) {
		const outside = file.startsWith("../")
		const parts = file.split("/").filter((part) => part !== "..")
		// each folder on the way that hasn't had its row yet
		for (let depth = 1; depth < parts.length; depth++) {
			const folder = `${outside ? "../" : ""}${parts.slice(0, depth).join("/")}`
			if (shown.has(folder)) continue
			shown.add(folder)
			rows.push(h.li.key(`dir:${folder}`).attrs({ class: "template-tree-folder", style: `--depth:${depth - 1}` })
				.children(`${depth === 1 && outside ? "../" : ""}${parts[depth - 1]}/`))
		}
		rows.push(h.li.key(file).attrs({ style: `--depth:${parts.length - 1}` }).children(
			h.button.attrs({ type: "button", class: "template-tree-file", "aria-current": file === options.current ? "true" : undefined })
				.on("click", options.select(file)).children(parts.at(-1) ?? file),
		))
	}
	return h.nav.attrs({ class: "template-tree", "aria-label": "Template files" }).children(
		h.p.attr("class", "template-tree-root").children(`${options.dir}/`),
		h.ul.attr("role", "list").children(rows),
	)
}

export const StarterDetail = Html.component({
	name: "StarterDetail",
	props: Schema.Struct({ slug: StarterSlug }),
	model: Schema.Struct({ mode: BlockMode, file: Schema.String, compact: Schema.Boolean, reset: Schema.Number, direction: PreviewDirection }),
	message: Message,
	restore: false,
}).make({
	init: () => ({ mode: "Preview", file: "App.ts", compact: false, reset: 0, direction: "ltr" }),
	update: {
		ChangedMode: ($, { mode }) => $.evolve({ mode }),
		SelectedFile: ($, { file }) => $.evolve({ file, mode: "Code" }),
		Resized: ($, { compact }) => $.evolve({ compact }),
		Reset: ($) => $.evolve({ reset: (reset) => reset + 1 }),
		ChoseDirection: ($, { direction }) => $.evolve({ direction }),
	},
	view: (h, { mode, file, compact, reset, direction }) => {
		const { slug } = h.props
		const { title, description, dir, entry, screens, backend, remove } = starters[slug]
		const tool = (name: string, icon: "desktop" | "mobile" | "refresh", message: typeof Message.Type, pressed?: boolean) =>
			h.button.attrs({ type: "button", "aria-label": name, title: name, "aria-pressed": pressed === undefined ? undefined : String(pressed) })
				.on("click", message).children(Icon(h, icon, 16))
		const files = treeOf(dir)
		const open = (path: string) => Message.SelectedFile({ file: path })
		const fileLink = (path: string) => h.button.attrs({ type: "button", class: "template-file-link" }).on("click", open(path)).children(h.code.children(path))
		return h.div.attr("class", "blocks-shell block-detail template-detail").children(
			h.header.attr("class", "block-detail-header").children(
				BlockBack(h, blocksHref, "All blocks"),
				h.div.attr("class", "block-detail-heading").children(
					h.div.attr("class", "doc-heading").children(
						h.p.attr("class", "template-kicker").children("App template"),
						h.h1.children(title),
						h.p.children(description),
					),
				),
			),
			BlockTabs(h, {
				mode,
				select: (mode) => Message.ChangedMode({ mode }),
				actions: h.div.attr("class", "block-actions").children(
					mode === "Preview" && DirectionToggle(h, direction, (direction) => Message.ChoseDirection({ direction })),
					mode === "Preview" && h.div.attrs({ class: "block-buttons starter-devices", role: "group", "aria-label": "Preview controls" }).children(
						tool("Desktop preview", "desktop", Message.Resized({ compact: false }), !compact),
						tool("Phone preview", "mobile", Message.Resized({ compact: true }), compact),
						tool("Reset preview", "refresh", Message.Reset()),
					),
					FullBlockPreview(h, slug),
				),
				preview: h.div.attrs({
					class: "starter-preview",
					"data-width": compact ? "phone" : "full",
				}).children(h.div.attrs({ class: "starter-viewport", dir: direction }).children(Directed(h, direction, () => Demo(h, slug, `${slug}:${reset}`)))),
				source: () => h.div.attr("class", "block-code-pane template-code").children(
					FileTree(h, { dir, files, current: file, select: open }),
					h.div.attr("class", "template-code-file").children(BlockSource(h, { key: file, props: { path: sourceOf(dir, file) } })),
				),
			}),
			h.section.attrs({ class: "template-use", "aria-labelledby": "use-template" }).children(
				h.div.attr("class", "template-use-intro").children(
					h.h2.attr("id", "use-template").children("Use this template"),
					h.p.children("Installs the whole app into your project: its pages, routes, services with sample data, agent tools and the browser entry. Every file is yours to edit."),
					CommandBlock(h, installCommand(slug), `Copy install command for ${title}`),
				),
				h.ol.attr("class", "template-steps").children(
					h.li.children(h.strong.children("Run it"), h.span.children("Load ", fileLink("main.ts"), " from your page’s script. It builds the app with ", h.code.children("createApp"), ": the browser’s router, the agent tools, an offline notice, and sign-in when you turn it on. Inside an app that already routes, render ", h.code.children(entry), ", which brings its own in-memory router.")),
					h.li.children(h.strong.children("Connect your backend"), h.span.children("Every read and write goes through ", h.code.children(backend.service), " in ", fileLink(backend.file), ". Implement it over your API and point ", h.code.children(`${backend.service}Live`), " at your Layer.")),
					h.li.children(h.strong.children("Make it yours"), h.span.children("Pages are one file per route. Delete the ones you don’t need, and the sample data in ", fileLink(backend.sample), ".")),
				),
			),
			h.section.attrs({ class: "template-section", "aria-labelledby": "template-screens" }).children(
				h.h2.attr("id", "template-screens").children("Screens"),
				h.ul.attrs({ class: "template-screens", role: "list" }).children(screens.map((screen) => h.li.key(screen.path).children(
					h.h3.children(screen.title),
					h.code.children(screen.path),
					h.p.children(screen.description),
				))),
			),
			h.div.attr("class", "template-columns").children(
				h.section.attrs({ class: "template-section", "aria-labelledby": "template-backend" }).children(
					h.h2.attr("id", "template-backend").children("Where your backend plugs in"),
					h.p.children("Pages never call a backend. They read through the queries in ", h.code.children("queries/"), " and write through Commands kept beside the component that runs them; both capture the ", h.code.children(backend.service), " service. Implement its interface in ", fileLink(backend.file), " over HTTP, a sync engine or a database client, then change one line:"),
					h.pre.attr("class", "block-code template-snippet").children(h.code.children(`export const ${backend.service}Live = ${backend.service}.sample\n// becomes your Layer, such as\nexport const ${backend.service}Live = Layer.effect(${backend.service}, makeHttp${backend.service})`)),
					h.p.children("The root provides it once, so every page shares one instance. Sign-in is one line: delete ", h.code.children("auth: false"), " in ", fileLink("main.ts"), " once your backend serves the session routes, and the sidebar shows who signed in."),
				),
				h.section.attrs({ class: "template-section", "aria-labelledby": "template-remove" }).children(
					h.h2.attr("id", "template-remove").children("What to delete"),
					h.ul.attr("class", "template-remove").children(remove.map((item) => h.li.key(item).children(item))),
					h.p.children("To drop a screen, delete its file in ", h.code.children("pages/"), " and its route in ", fileLink("routes.ts"), "; TypeScript points at every link that still prints it. The agent tools are in ", fileLink("agent.ts"), "."),
				),
			),
		)
	},
})

// A full preview can start a template from its stress case or an empty workspace, in development:
// `/blocks/crm/preview?fixture=worst`. The server renders it too, so hydration keeps it.

export const StandaloneStarter = Html.component({
	name: "StandaloneStarter",
	props: Schema.Struct({ slug: StarterSlug, fixture: Schema.optional(Fixture) }),
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ({ model }) => model,
	view: (h) => {
		const { slug, fixture } = h.props
		return h.div.attr("class", "blocks-shell block-standalone").children(
			BlockBack(h, blockHref(slug), `Back to ${starters[slug].title}`),
			h.div.attrs({ class: "starter-viewport", ...prerenderedPreviewAttrs }).children(Demo(h, slug, fixture === undefined ? slug : `${slug}:${fixture}`, fixture)),
		)
	},
})
