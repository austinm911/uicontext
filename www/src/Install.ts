import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { CodeLines } from "./Code.ts"
import { CopyIcon } from "./Copy.ts"
import { highlightShell } from "./Highlight.ts"
import { Icon } from "./icons.ts"
import { TrackIndicator } from "./Motion.ts"

// The install command for a registry item, for the reader's package manager, or the files to copy by
// hand. One header row of tabs and a copy button over the command.

const Manager = Schema.Literals(["npm", "pnpm", "yarn", "bun", "manual"])
type Manager = typeof Manager.Type
const Message = UiSchema.TaggedEnum({ ClickedManager: { manager: Manager } })

const runners: Readonly<Record<Exclude<Manager, "manual">, string>> = {
	npm: "npx shadcn@latest add",
	pnpm: "pnpm dlx shadcn@latest add",
	yarn: "yarn dlx shadcn@latest add",
	bun: "bunx --bun shadcn@latest add",
}

export const installCommandFor = (manager: Exclude<Manager, "manual">, item: string) => `${runners[manager]} checkfu/uicontext/${item}`

const repository = "https://github.com/checkfu/uicontext/blob/main/"
/** Where an installed file comes from in this repository. */
const sourceOf = (target: string) =>
	target.startsWith("src/ui/uicontext/components/") ? `src/${target.slice("src/ui/uicontext/components/".length)}`
		: target.startsWith("src/ui/uicontext/") ? `registry/${target.slice("src/ui/uicontext/".length)}`
		// the app setup files that install at the app's root, such as vite.config.ts
		: `registry/app-setup/${target.slice(target.lastIndexOf("/") + 1)}`

export const InstallBlock = Html.component({
	name: "InstallBlock",
	props: Schema.Struct({
		item: Schema.String,
		/** the files the item installs, for the Manual tab; none hides it */
		files: Schema.optional(Schema.Array(Schema.String)),
		dependencies: Schema.optional(Schema.Array(Schema.String)),
	}),
	model: Schema.Struct({ manager: Manager }),
	message: Message,
	restore: false,
}).make({
	init: () => ({ manager: "npm" }),
	update: { ClickedManager: ($, { manager }) => $.evolve({ manager }) },
	view: (h, { manager }) => {
		const { item, files = [], dependencies = [] } = h.props
		const managers: ReadonlyArray<Manager> = files.length === 0 ? ["npm", "pnpm", "yarn", "bun"] : ["npm", "pnpm", "yarn", "bun", "manual"]
		const shown = managers.includes(manager) ? manager : "npm"
		const packages = `npm install ${dependencies.join(" ")}`
		const command = shown === "manual" ? packages : installCommandFor(shown, item)
		const tab = (id: string) => h.id("tab", id)
		const panel = h.id("panel")
		return h.div.attr("class", "install").children(
			h.div.attr("class", "install-head").children(
				h.div.attrs({ class: "seg-tabs seg-tabs--plain", role: "tablist", "aria-label": "Package manager" })
					.onMount(TrackIndicator({}))
					.children(managers.map((option) =>
						h.button.key(option).attrs({
							type: "button",
							role: "tab",
							id: tab(option),
							"aria-selected": String(option === shown),
							"aria-controls": panel,
							tabindex: option === shown ? "0" : "-1",
						}).on("click", Message.ClickedManager({ manager: option })).children(option === "manual" ? "Manual" : option),
					)),
				CopyIcon(h, { key: command, props: { value: command, label: shown === "manual" ? "Copy the package install command" : "Copy the install command" } }),
			),
			h.div.attrs({ id: panel, role: "tabpanel", "aria-labelledby": tab(shown), class: "install-body" }).children(
				shown === "manual"
					? h.div.attr("class", "install-manual").children(
						h.p.children("Install the packages it uses:"),
						CodeLines(h, { lines: highlightShell(packages), lang: "sh", numbers: false }),
						h.p.children("Then copy these files into your project. Pin ", h.code.children("@effect/ui"), " to the version on the ", h.a.attr("href", "/docs/installation").children("Installation"), " page."),
						h.ul.attr("class", "install-files").children(files.map((file) =>
							h.li.key(file).children(
								h.a.attrs({ href: repository + sourceOf(file) }).children(Icon(h, "file", 14), h.span.children(file)),
							),
						)),
					)
					: CodeLines(h, { lines: highlightShell(command), lang: "sh", numbers: false, label: "Install command" }),
			),
		)
	},
})
