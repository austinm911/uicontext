import { Component, UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { starters, starterSource } from "../../scripts/starters.ts"
import { BlockSource } from "./BlockSource.ts"
import { BlockBack, BlockDetailHeader, FullBlockPreview, blockHref } from "./Blocks.ts"
import { Icon } from "./icons.ts"

const StarterSlug = Schema.Literals(Object.keys(starters) as Array<keyof typeof starters>)
type StarterSlug = typeof StarterSlug.Type
export const starterOf = (slug: string) => Schema.is(StarterSlug)(slug) ? { slug, ...starters[slug] } : undefined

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
		result._tag === "Failure" ? "Couldn’t load this preview. Reload to retry." : "Loading preview…",
	) })
}

const Mode = Schema.Literals(["Preview", "Code"])
const Message = UiSchema.TaggedEnum({ ChangedMode: { mode: Mode }, SelectedFile: { file: Schema.String },
	Resized: { compact: Schema.Boolean }, Reset: {} })

export const StarterDetail = Html.component({
	name: "StarterDetail",
	props: Schema.Struct({ slug: StarterSlug }),
	model: Schema.Struct({ mode: Mode, file: Schema.String, compact: Schema.Boolean, reset: Schema.Number }),
	message: Message,
	restore: false,
}).make({
	init: ({ props }) => ({ mode: "Preview", file: starters[props.slug].entry, compact: false, reset: 0 }),
	update: {
		ChangedMode: ($, { mode }) => $.evolve({ mode }),
		SelectedFile: ($, { file }) => $.evolve({ file }),
		Resized: ($, { compact }) => $.evolve({ compact }),
		Reset: ($) => $.evolve({ reset: (reset) => reset + 1 }),
	},
	view: (h, { mode, file, compact, reset }) => {
		const { slug } = h.props
		const { title, description, entry } = starters[slug]
		const files = [entry, `${entry}.data`, "StarterShell"]
		const tool = (name: string, icon: "desktop" | "mobile" | "refresh", message: typeof Message.Type, pressed?: boolean) =>
			h.button.attrs({ type: "button", "aria-label": name, title: name, "aria-pressed": pressed === undefined ? undefined : String(pressed) })
				.on("click", message).children(Icon(h, icon, 16))
		return h.div.attr("class", "blocks-shell block-detail").children(
			BlockDetailHeader(h, { slug, title, description }),
			h.div.attr("class", "block-example").children(
				h.div.attr("class", "block-toolbar").children(
					h.div.attrs({ role: "group", "aria-label": "Block view", class: "block-buttons block-modes" }).children(Mode.literals.map((value) =>
						h.button.key(value).attrs({ type: "button", "aria-pressed": String(value === mode) }).on("click", Message.ChangedMode({ mode: value })).children(value),
					)),
					h.div.attr("class", "block-actions").children(
						mode === "Preview" && h.div.attrs({ class: "block-buttons starter-devices", role: "group", "aria-label": "Preview controls" }).children(
							tool("Desktop preview", "desktop", Message.Resized({ compact: false }), !compact),
							tool("Phone preview", "mobile", Message.Resized({ compact: true }), compact),
							tool("Reset preview", "refresh", Message.Reset()),
						),
						FullBlockPreview(h, slug),
					),
				),
				h.div.key("preview").attrs({
					class: "starter-preview",
					"data-width": compact ? "phone" : "full",
					hidden: mode === "Code" ? "" : undefined,
				}).children(h.div.attr("class", "starter-viewport").children(Demo(h, slug, `${slug}:${reset}`))),
				mode === "Code" && h.div.key("code").attr("class", "block-code-pane").children(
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

export const StandaloneStarter = <M>(h: Html.H<M>, slug: StarterSlug): View.Content<M> =>
	h.div.attr("class", "blocks-shell block-standalone").children(
		BlockBack(h, blockHref(slug), `Back to ${starters[slug].title}`),
		h.div.attr("class", "starter-viewport").children(Demo(h, slug, slug)),
	)
